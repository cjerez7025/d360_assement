/* Encuesta de satisfacción del proceso D360° Inicia (kick-off, talleres de assessment y entrega de resultados).
   · Anónima: no pide nombre, correo ni cargo. Cada respuesta es un documento suelto, sin identificar a quien la envía.
   · Se asocia solo a la empresa de la sesión (el consultor la crea desde la sesión de, por ejemplo, Contabilízate).
   · El cliente la responde desde un enlace propio (?e=<token>) o desde el aviso que ve en sus resultados.
   · El consultor ve el resumen (satisfacción, NPS, promedio por etapa y comentarios) y descarga las respuestas en CSV.
   La primera parte (definición, validación y resumen) no toca la página: la usan la pantalla y las pruebas (npm run verificar).
   Usa las variables de app.js (esc, fchd, ss, modo, lucide). */

// ── Definición del cuestionario (versión 1) ──
const ENC_V = 1;
const ENC_ESC = ['Totalmente en desacuerdo', 'En desacuerdo', 'Ni de acuerdo ni en desacuerdo', 'De acuerdo', 'Totalmente de acuerdo'];
const ENC_SAT = ['Muy insatisfecho', 'Insatisfecho', 'Neutral', 'Satisfecho', 'Muy satisfecho'];
// Las etapas siguen las del informe ejecutivo: Kick-off, Talleres de assessment y Entregables/Presentación.
const ENC_SEC = [
  { id: 'kickoff', t: 'Kick-off', s: 'La reunión de inicio del proyecto', q: [
    ['q1', 'Quedó claro qué haríamos juntos, en qué plazos y qué necesitaba de nuestro equipo.'],
    ['q2', 'La reunión fue un buen uso de nuestro tiempo.']] },
  { id: 'talleres', t: 'Talleres de assessment', s: 'Las sesiones en que se respondió el diagnóstico', q: [
    ['q3', 'Las preguntas y los ejemplos fueron fáciles de entender.'],
    ['q4', 'El consultor explicó con claridad y resolvió nuestras dudas.'],
    ['q5', 'La duración y el ritmo de las sesiones fueron adecuados.']] },
  { id: 'entrega', t: 'Entrega de resultados', s: 'El informe, el acta y la presentación a la gerencia', q: [
    ['q6', 'Los resultados reflejan bien la situación real de nuestra empresa.'],
    ['q7', 'El informe y el acta son claros y útiles.'],
    ['q8', 'La hoja de ruta deja claro qué hacer primero.'],
    ['q9', 'La presentación a la gerencia fue clara y respondió nuestras preguntas.']] }
];
const ENC_Q = ENC_SEC.flatMap((s) => s.q.map(([id, t]) => ({ id, t, sec: s.id })));
const ENC_MAX = 600; // largo máximo de cada comentario

const encEntero = (v, a, b) => (typeof v === 'number' && Number.isInteger(v) && v >= a && v <= b ? v : null);
/** Deja una respuesta con la forma que aceptan las reglas: satisfacción (1-5) y NPS (0-10) obligatorios; preguntas (1-5) y comentarios opcionales. null = no sirve. */
function encLimpia(r) {
  if (!r || typeof r !== 'object') return null;
  const sat = encEntero(r.sat, 1, 5), nps = encEntero(r.nps, 0, 10);
  if (sat === null || nps === null) return null;
  const o = { v: ENC_V, sat, nps };
  for (const q of ENC_Q) { const n = encEntero(r[q.id], 1, 5); if (n !== null) o[q.id] = n; }
  for (const k of ['c1', 'c2']) { const t = typeof r[k] === 'string' ? r[k].replace(/\s+$/g, '').trim().slice(0, ENC_MAX) : ''; if (t) o[k] = t; }
  return o;
}
const encProm = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const encR1 = (x) => (x === null ? null : Math.round(x * 10) / 10);
const encNum = (x, d = 1) => (x === null || x === undefined ? '—' : x.toFixed(d).replace('.', ','));
/** Resume una lista de respuestas: satisfacción, NPS, promedio por pregunta y por etapa, y comentarios (los más nuevos primero). */
function encResumen(lista) {
  const L = (lista || []).filter((r) => r && encEntero(r.sat, 1, 5) !== null && encEntero(r.nps, 0, 10) !== null), n = L.length;
  const sat = L.map((r) => r.sat), nps = L.map((r) => r.nps);
  const prom = nps.filter((x) => x >= 9).length, det = nps.filter((x) => x <= 6).length, pas = n - prom - det;
  const preguntas = ENC_Q.map((q) => {
    const v = L.map((r) => encEntero(r[q.id], 1, 5)).filter((x) => x !== null);
    return { id: q.id, t: q.t, sec: q.sec, n: v.length, prom: encR1(encProm(v)), dist: [1, 2, 3, 4, 5].map((k) => v.filter((x) => x === k).length) };
  });
  const etapas = ENC_SEC.map((s) => {
    const v = L.flatMap((r) => s.q.map(([id]) => encEntero(r[id], 1, 5)).filter((x) => x !== null));
    return { id: s.id, t: s.t, n: v.length, prom: encR1(encProm(v)) };
  });
  const comentarios = L.filter((r) => r.c1 || r.c2).map((r) => ({ t: +r.t || 0, c1: r.c1 || '', c2: r.c2 || '' })).sort((a, b) => b.t - a.t);
  return {
    n,
    sat: { prom: encR1(encProm(sat)), satisfechos: n ? Math.round(sat.filter((x) => x >= 4).length / n * 100) : null },
    nps: { valor: n ? Math.round((prom - det) / n * 100) : null, promotores: prom, pasivos: pas, detractores: det },
    preguntas, etapas, comentarios
  };
}
/** CSV de las respuestas (separador «;» y BOM para que Excel en español lo abra bien). Sin identificadores: solo la fecha y la empresa de la sesión. */
function encCsv(lista, empresa) {
  const cel = (v) => { const t = v === undefined || v === null ? '' : String(v); return /[";\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const f = (t) => (t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '');
  const cab = ['Fecha', 'Empresa', 'Satisfacción general (1-5)', 'Recomendación (0-10)', ...ENC_Q.map((q) => q.id.toUpperCase() + ' · ' + q.t), 'Lo más valioso', 'Qué mejorar'];
  const filas = [...(lista || [])].sort((a, b) => (+a.t || 0) - (+b.t || 0)).map((r) => [f(r.t), empresa || '', r.sat, r.nps, ...ENC_Q.map((q) => r[q.id]), r.c1 || '', r.c2 || '']);
  return '﻿' + [cab, ...filas].map((x) => x.map(cel).join(';')).join('\r\n');
}

// ── Pantallas ──
(function () {
  const $ = (id) => document.getElementById(id);
  const TK = /^[A-Za-z0-9_-]{32}$/;
  const guardado = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: solo se pierde el aviso de «ya respondió» */ } };
  const radios = (name, desde, hasta, etiquetas) => Array.from({ length: hasta - desde + 1 }, (_, i) => {
    const v = desde + i, et = etiquetas && etiquetas[etiquetas.length === hasta - desde + 1 ? i : v - 1];
    return `<label class="en-o"><input type="radio" name="${name}" value="${v}" aria-label="${v}${et ? ': ' + esc(et) : ''}"><span>${v}</span></label>`;
  }).join('');

  // ── cliente: formulario anónimo (?e=<token>) ──
  window.encuestaCliente = async function (N, tk) {
    modo = 'cliente'; document.body.classList.add('cliente', 'encuesta');
    const c = $('en-c');
    const aviso = (icono, titulo, texto) => { c.innerHTML = `<div class="ob-card en-fin" role="status"><i data-lucide="${icono}"></i><h2>${esc(titulo)}</h2><p class="desc">${esc(texto)}</p></div>`; ss('sen'); if (window.lucide) lucide.createIcons(); };
    if (!TK.test(tk)) return aviso('link-2-off', 'Enlace no disponible', 'Este enlace no es válido. Pida a su consultor de AlignData que le envíe uno nuevo.');
    N.iniciar({ persistente: false });
    aviso('loader', 'Cargando…', '');
    let d = null;
    try { d = await N.encuestaLeer(tk); } catch (e) { d = null; }
    if (!d) return aviso('link-2-off', 'Enlace no disponible', 'Este enlace no existe o fue desactivado. Pida a su consultor de AlignData que le envíe uno nuevo.');
    if (!d.abierta) return aviso('lock', 'La encuesta está cerrada', 'Ya no recibe respuestas. Gracias por su interés.');
    if (guardado('d360enc_' + tk) === '1') return aviso('circle-check', 'Ya recibimos sus respuestas', 'Gracias por contarnos cómo fue el proceso. Si otra persona de su equipo participó, también puede responder desde su propio dispositivo.');

    const sec = ENC_SEC.map((s) => `<section class="en-sec" id="en-sec-${s.id}" aria-labelledby="en-h-${s.id}">
<div class="en-sh"><div><h3 id="en-h-${s.id}">${esc(s.t)}</h3><p>${esc(s.s)}</p></div><label class="en-na"><input type="checkbox" id="en-na-${s.id}" onchange="encNoParticipe('${s.id}')"> No participé en esta etapa</label></div>
${s.q.map(([id, t]) => `<div class="en-q" role="radiogroup" aria-labelledby="enq-${id}"><p class="en-qt" id="enq-${id}">${esc(t)}</p><div class="en-esc">${radios(id, 1, 5, ENC_ESC)}</div><div class="en-ext" aria-hidden="true"><span>Totalmente en desacuerdo</span><span>Totalmente de acuerdo</span></div></div>`).join('')}
</section>`).join('');
    c.innerHTML = `<form class="qc en-card" id="en-f" novalidate onsubmit="encEnviar(event)">
<div class="en-top"><div class="qdt"><i data-lucide="message-square-heart"></i> Encuesta de satisfacción · D360° Inicia</div><h2 class="qt">Cuéntenos cómo fue el proceso${d.empresa ? ' con <span class="en-emp">' + esc(d.empresa) + '</span>' : ''}</h2>
<p class="qs">Toma unos 2 minutos. Es <strong>anónima</strong>: no le pedimos su nombre ni su correo, y las respuestas llegan a AlignData asociadas solo al nombre de la empresa. Si no participó en alguna etapa, márquela y pase a la siguiente.</p>
<p class="en-esc-l">Escala: <strong>1</strong> = totalmente en desacuerdo · <strong>5</strong> = totalmente de acuerdo</p></div>
${sec}
<section class="en-sec" id="en-sec-global" aria-labelledby="en-h-global"><div class="en-sh"><div><h3 id="en-h-global">En general</h3><p>Su valoración de todo el proceso</p></div></div>
<div class="en-q" role="radiogroup" aria-labelledby="enq-sat"><p class="en-qt" id="enq-sat">¿Qué tan satisfecho está con el D360° Inicia? <span class="en-req">Obligatoria</span></p><div class="en-esc">${radios('sat', 1, 5, ENC_SAT)}</div><div class="en-ext" aria-hidden="true"><span>Muy insatisfecho</span><span>Muy satisfecho</span></div></div>
<div class="en-q" role="radiogroup" aria-labelledby="enq-nps"><p class="en-qt" id="enq-nps">¿Qué tan probable es que recomiende AlignData a un colega o a otra empresa? <span class="en-req">Obligatoria</span></p><div class="en-esc en-nps">${radios('nps', 0, 10)}</div><div class="en-ext" aria-hidden="true"><span>Nada probable</span><span>Muy probable</span></div></div>
<div class="fg"><label for="en-c1">¿Qué fue lo más valioso del proceso? <small>(opcional)</small></label><textarea id="en-c1" maxlength="${ENC_MAX}" rows="3"></textarea></div>
<div class="fg"><label for="en-c2">¿Qué deberíamos mejorar? <small>(opcional)</small></label><textarea id="en-c2" maxlength="${ENC_MAX}" rows="3"></textarea></div>
<p class="en-priv"><i data-lucide="shield-check"></i> Por favor no escriba nombres ni datos personales de otras personas en los comentarios. Guardamos solo sus respuestas y la fecha, para mejorar el servicio.</p></section>
<div id="en-err" class="dlg-warn" role="alert" hidden></div>
<button type="submit" class="btn-go" id="en-go"><i data-lucide="send"></i> Enviar respuestas</button></form>`;
    ss('sen'); if (window.lucide) lucide.createIcons();

    window.encNoParticipe = (id) => {
      const off = $('en-na-' + id).checked, s = $('en-sec-' + id);
      s.classList.toggle('en-off', off);
      s.querySelectorAll('input[type=radio]').forEach((r) => { r.disabled = off; if (off) r.checked = false; });
    };
    window.encEnviar = async (ev) => {
      ev.preventDefault();
      const f = $('en-f'), er = $('en-err'), val = (n) => { const x = f.querySelector('input[name="' + n + '"]:checked'); return x ? +x.value : null; };
      const r = { sat: val('sat'), nps: val('nps'), c1: $('en-c1').value, c2: $('en-c2').value };
      for (const q of ENC_Q) { const x = val(q.id); if (x !== null) r[q.id] = x; }
      const limpia = encLimpia(r);
      if (!limpia) {
        er.textContent = 'Falta responder ' + (r.sat === null && r.nps === null ? 'la satisfacción general y la recomendación' : r.sat === null ? 'la satisfacción general' : 'la recomendación') + ' (las dos preguntas de «En general»).';
        er.hidden = false; const x = $(r.sat === null ? 'enq-sat' : 'enq-nps'); if (x) x.scrollIntoView({ block: 'center' }); return;
      }
      er.hidden = true; const b = $('en-go'); b.disabled = true;
      try { await N.encuestaResponder(tk, limpia); }
      catch (e) {
        er.textContent = e && e.code === 'permission-denied' ? 'La encuesta se cerró y ya no recibe respuestas.' : 'No se pudo enviar. Revise su conexión e intente de nuevo.';
        er.hidden = false; b.disabled = false; return;
      }
      guardar('d360enc_' + tk, '1');
      aviso('circle-check', 'Gracias por sus respuestas', 'Nos ayudan a mejorar el servicio. Ya puede cerrar esta ventana.');
    };
  };

  // aviso para el cliente en sus resultados (lo arma sr() de app.js cuando el consultor creó la encuesta y publicó)
  window.encBanner = function (e) {
    const tk = e && e.encTk; if (!tk || !TK.test(tk)) return '';
    const url = location.pathname + '?e=' + tk + (/[?&]prueba=1/.test(location.search) ? '&prueba=1' : /[?&]mock=1/.test(location.search) ? '&mock=1' : '');
    return `<div class="cbanner cb-enc"><i data-lucide="message-square-heart"></i><span>¿Nos cuenta cómo fue el proceso? Es una encuesta anónima de 2 minutos.</span><a class="be be-p" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Responder la encuesta</a></div>`;
  };

  // ── consultor: crear la encuesta, ver el resumen y descargar las respuestas ──
  let off = null, lista = [], doc = null, tkAct = null, sidAct = null;
  const ctx = () => (window.encCtx ? window.encCtx() : null);
  const barra = (p) => `<span class="en-bar" role="img" aria-label="${p === null ? 'sin datos' : encNum(p) + ' de 5'}"><i style="width:${p === null ? 0 : Math.round(p / 5 * 100)}%"></i></span>`;
  function resumenHtml() {
    const r = encResumen(lista);
    if (!r.n) return '<p class="en-vacio"><i data-lucide="inbox"></i>Todavía no hay respuestas. Cuando el cliente responda, aparecerán aquí al instante.</p>';
    const poco = r.n < 3 ? '<p class="dlg-warn" role="note"><i data-lucide="triangle-alert"></i><span>Con menos de 3 respuestas el anonimato es débil: tenga cuidado al citar los comentarios con el cliente.</span></p>' : '';
    const kpi = `<div class="en-kpis"><div><b>${r.n}</b><span>${r.n === 1 ? 'respuesta' : 'respuestas'}</span></div><div><b>${encNum(r.sat.prom)}<small>/5</small></b><span>satisfacción general · ${r.sat.satisfechos}% satisfechos (4 o 5)</span></div><div><b>${r.nps.valor > 0 ? '+' : ''}${r.nps.valor}</b><span>recomendación (NPS) · ${r.nps.promotores} promotores, ${r.nps.pasivos} neutros, ${r.nps.detractores} detractores</span></div></div>`;
    const et = r.etapas.map((s) => `<div class="en-et"><div class="en-eth"><h4>${esc(s.t)}</h4><span>${s.prom === null ? 'Nadie participó' : encNum(s.prom) + ' / 5'}</span></div>${barra(s.prom)}<ul>${r.preguntas.filter((q) => q.sec === s.id).map((q) => `<li><span>${esc(q.t)}</span><b>${q.n ? encNum(q.prom) : '—'}</b><small>${q.n} ${q.n === 1 ? 'resp.' : 'resp.'}</small></li>`).join('')}</ul></div>`).join('');
    const com = (k, titulo) => { const xs = r.comentarios.filter((c) => c[k]); return xs.length ? `<div class="en-com"><h4>${titulo}</h4><ul>${xs.map((c) => `<li>${esc(c[k])}<small>${c.t ? fchd(new Date(c.t)) : ''}</small></li>`).join('')}</ul></div>` : ''; };
    return poco + kpi + et + com('c1', 'Lo más valioso') + com('c2', 'Qué deberían mejorar');
  }
  function render() {
    const c = ctx(); if (!c || !$('enc-body')) return;
    const p = c.perfil || {}, tk = tkAct, url = tk ? c.enlace(tk) : '';
    let h;
    if (!tk) {
      h = `<p>Cree una encuesta de satisfacción para <strong>${esc(p.nombre || 'la empresa')}</strong> sobre el proceso D360° Inicia: kick-off, talleres de assessment y entrega de resultados.</p>
<ul class="dv-l"><li><strong>Anónima:</strong> no pide nombre ni correo. Las respuestas quedan asociadas solo a esta sesión.</li><li>Toma unos 2 minutos y se responde desde un enlace, en cualquier dispositivo.</li><li>Usted ve el resumen (satisfacción, NPS, promedio por etapa y comentarios) y puede descargar las respuestas.</li><li>Si los resultados ya están publicados, el cliente también verá un aviso para responder.</li></ul>
<div class="dlg-act"><button class="be be-p" id="enc-crear" onclick="encCrear()"><i data-lucide="plus"></i>Crear encuesta y enlace</button></div>`;
    } else {
      const abierta = doc ? !!doc.abierta : true;
      h = `<p class="${abierta ? 'dlg-ok' : 'dlg-warn'}" role="status"><i data-lucide="${abierta ? 'circle-check' : 'lock'}"></i><span>${abierta ? 'La encuesta está <strong>abierta</strong>: el cliente puede responder.' : 'La encuesta está <strong>cerrada</strong>: ya no recibe respuestas.'}</span></p>
<label for="enc-url" class="dlg-l">Enlace de la encuesta (envíelo al cliente después de la reunión de entrega)</label>
<div class="dlg-url"><input id="enc-url" readonly value="${esc(url)}" onfocus="this.select()"><button class="be be-p" onclick="encCopiar()"><i data-lucide="copy"></i>Copiar</button></div><p class="dlg-ok" id="enc-cp" role="status"></p>
<div class="dlg-act"><button class="be" onclick="encAbrirCerrar()"><i data-lucide="${abierta ? 'lock' : 'lock-open'}"></i>${abierta ? 'Cerrar la encuesta' : 'Reabrir la encuesta'}</button><a class="be" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><i data-lucide="external-link"></i>Ver como cliente</a><button class="be" onclick="encDescargar()"${lista.length ? '' : ' disabled'}><i data-lucide="download"></i>Descargar respuestas (CSV)</button></div>
<h3 class="en-h3">Resultados</h3>${resumenHtml()}`;
    }
    $('enc-body').innerHTML = h; if (window.lucide) lucide.createIcons();
  }
  function escuchar() {
    if (off) { off(); off = null; } lista = []; doc = null;
    const c = ctx(); if (!c || !tkAct || !c.N) return;
    c.N.encuestaLeer(tkAct).then((d) => { doc = d; render(); }).catch(() => {});
    off = c.N.encuestaEscuchar(tkAct, (l) => { lista = l; render(); }, () => {});
  }
  window.encDlg = function () {
    const c = ctx(); if (!c || !c.sid) return;
    sidAct = c.sid; tkAct = c.encuesta && c.encuesta.token || null;
    escuchar(); render(); const d = $('dlg-enc'); if (!d.open) d.showModal();
  };
  window.encCerrar = () => { if (off) { off(); off = null; } $('dlg-enc').close(); };
  window.encCrear = async () => {
    const c = ctx(), b = $('enc-crear'); if (!c || !c.sid) return; if (b) b.disabled = true;
    try {
      const r = await c.N.encuestaCrear(c.sid, { empresa: (c.perfil && c.perfil.nombre) || '', v: ENC_V });
      tkAct = r.token; c.fijar(tkAct);
      if (c.compartido && c.N.encuestaEnlazar) { try { await c.N.encuestaEnlazar(c.compartido, tkAct); } catch (e) { /* el aviso en los resultados se agrega al publicarlos de nuevo */ } }
    } catch (e) { $('enc-body').insertAdjacentHTML('afterbegin', '<p class="dlg-warn" role="alert">No se pudo crear la encuesta (' + esc(e.code || e.message) + '). Intente de nuevo.</p>'); if (b) b.disabled = false; return; }
    escuchar(); render();
  };
  window.encAbrirCerrar = async () => {
    const c = ctx(); if (!c || !tkAct) return;
    try { await c.N.encuestaAbrir(tkAct, !(doc ? doc.abierta : true)); doc = await c.N.encuestaLeer(tkAct); }
    catch (e) { $('enc-body').insertAdjacentHTML('afterbegin', '<p class="dlg-warn" role="alert">No se pudo cambiar el estado (' + esc(e.code || e.message) + ').</p>'); return; }
    render();
  };
  window.encCopiar = async () => { const i = $('enc-url'), ok = $('enc-cp'); try { await navigator.clipboard.writeText(i.value); ok.textContent = 'Enlace copiado.'; } catch (e) { i.select(); ok.textContent = 'Seleccionado: use Ctrl+C para copiarlo.'; } };
  window.encDescargar = () => {
    const c = ctx(), emp = (c && c.perfil && c.perfil.nombre) || 'empresa';
    const blob = new Blob([encCsv(lista, emp)], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Encuesta D360 - ' + emp.replace(/[\\/:*?"<>|]+/g, ' ').trim() + ' - ' + fchd(new Date()) + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const dlg = $('dlg-enc'); if (dlg) dlg.addEventListener('click', (e) => { if (e.target === dlg) window.encCerrar(); });
  if (dlg) dlg.addEventListener('close', () => { if (off) { off(); off = null; } });
})();
