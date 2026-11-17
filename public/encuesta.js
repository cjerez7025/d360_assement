/* Encuesta de satisfacción del proceso D360° Inicia (kick-off, talleres de assessment, plazos y comunicación, entrega de resultados).
   · Anónima: no pide nombre, correo ni cargo para responder. Cada respuesta es un documento suelto, sin identificar a quien la envía.
   · Se asocia solo a la empresa de la sesión (el consultor la crea desde la sesión de, por ejemplo, Contabilízate).
   · Al terminar, el cliente puede dejar OPCIONALMENTE sus datos de contacto (otros servicios o testimonio). Eso se guarda aparte
     (encuestas/{token}/contactos) y no se vincula a ninguna respuesta.
   · El cliente la responde desde un enlace propio (?e=<token>) o desde el aviso que ve en sus resultados.
   · El consultor ve el resumen (satisfacción, NPS, promedio por etapa y comentarios), los contactos y descarga todo en CSV.
   La primera parte (definición, validación y resumen) no toca la página: la usan la pantalla y las pruebas (npm run verificar).
   Usa las variables de app.js (esc, fchd, ss, modo, lucide). */

// ── Definición del cuestionario (versión 2: unifica la propuesta de Patricio y las observaciones de Ricardo) ──
const ENC_V = 2;
const ENC_ESC = ['Totalmente en desacuerdo', 'En desacuerdo', 'Ni de acuerdo ni en desacuerdo', 'De acuerdo', 'Totalmente de acuerdo'];
const ENC_CLARO = ['Nada claro', 'Poco claro', 'Medianamente claro', 'Claro', 'Muy claro'];
const ENC_SAT = ['Muy insatisfecho', 'Insatisfecho', 'Neutral', 'Satisfecho', 'Muy satisfecho'];
// Cada pregunta: [código, texto, escala (opcional; por defecto, grado de acuerdo)]. Los códigos q1…q16 son los de las reglas de Firestore.
const ENC_SEC = [
  { id: 'kickoff', t: 'Kick-off', s: 'La reunión de inicio del proyecto', q: [
    ['q1', 'El kick-off dejó claros los objetivos, las fechas y lo que se esperaba de nuestro equipo.'],
    ['q2', 'La reunión de inicio fue un buen uso de nuestro tiempo.']] },
  { id: 'talleres', t: 'Talleres de assessment', s: 'Las sesiones en que se respondió el diagnóstico', q: [
    ['q3', 'Las preguntas y los ejemplos fueron fáciles de entender.'],
    ['q4', 'El consultor explicó con claridad y resolvió nuestras dudas.'],
    ['q5', 'Los consultores demostraron buen conocimiento de la ley.'],
    ['q6', 'Dividir la ley en 8 dimensiones facilitó entender el proceso.'],
    ['q7', 'El sistema D360° fue útil para seguir las preguntas y dejar comentarios.'],
    ['q8', 'La duración y el ritmo de las sesiones fueron adecuados.']] },
  { id: 'proceso', t: 'Plazos y comunicación', s: 'Durante todo el proyecto', na: false, q: [
    ['q9', 'AlignData cumplió los plazos acordados.'],
    ['q10', 'La comunicación fue oportuna: actas, avisos y respuestas a nuestras consultas.']] },
  { id: 'entrega', t: 'Entrega de resultados', s: 'El informe, el acta y la presentación a la gerencia', q: [
    ['q11', 'Los hallazgos reflejan la realidad de nuestra empresa.'],
    ['q12', 'El informe y el acta son claros y útiles.'],
    ['q13', 'La hoja de ruta deja claro qué hacer primero.'],
    ['q14', 'La hoja de ruta es aplicable con los recursos que tenemos.'],
    ['q15', 'La presentación a la gerencia nos ayudó a decidir los próximos pasos.'],
    ['q16', '¿Qué tan claro tienen hoy lo que su empresa debe hacer para cumplir la Ley 21.719?', ENC_CLARO]] }
];
const ENC_Q = ENC_SEC.flatMap((s) => s.q.map(([id, t, e]) => ({ id, t, sec: s.id, e: e || ENC_ESC })));
const ENC_MAX = 600; // largo máximo de cada comentario
// Servicios por los que el cliente puede pedir conversar: [clave, nombre corto, descripción]
const ENC_INTERES = [
  ['portal', 'Portal ARCOP', 'Portal ARCOP, para gestionar las solicitudes de las personas'],
  ['evalua', 'D360° Evalúa', 'D360° Evalúa, el análisis profundo de sistemas, flujos y contratos'],
  ['seguimiento', 'Seguimiento a los 3 meses', 'Diagnóstico de seguimiento a los 3 meses']
];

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
/** Datos de contacto OPCIONALES (otros servicios o testimonio): nunca llevan respuestas ni ningún dato de la encuesta. null = no sirve. */
function encContactoLimpio(c) {
  if (!c || typeof c !== 'object') return null;
  const t = (v, m) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, m) : '');
  const nombre = t(c.nombre, 80), cargo = t(c.cargo, 80), correo = t(c.correo, 120).toLowerCase();
  const interes = ENC_INTERES.map((x) => x[0]).filter((k) => Array.isArray(c.interes) && c.interes.includes(k));
  const testimonio = c.testimonio === true;
  if (!nombre || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) || (!interes.length && !testimonio)) return null;
  const o = { nombre, correo, interes, testimonio };
  if (cargo) o.cargo = cargo;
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
const encCel = (v) => { const t = v === undefined || v === null ? '' : String(v); return /[";\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
/** CSV de las respuestas (separador «;» y BOM para que Excel en español lo abra bien). Sin identificadores: solo la fecha y la empresa de la sesión. */
function encCsv(lista, empresa) {
  const f = (t) => (t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '');
  const cab = ['Fecha', 'Empresa', 'Satisfacción general (1-5)', 'Recomendación (0-10)', ...ENC_Q.map((q) => q.id.toUpperCase() + ' · ' + q.t), 'Lo más valioso', 'Qué mejorar'];
  const filas = [...(lista || [])].sort((a, b) => (+a.t || 0) - (+b.t || 0)).map((r) => [f(r.t), empresa || '', r.sat, r.nps, ...ENC_Q.map((q) => r[q.id]), r.c1 || '', r.c2 || '']);
  return '﻿' + [cab, ...filas].map((x) => x.map(encCel).join(';')).join('\r\n');
}
/** CSV de los contactos que dejaron quienes quisieron conversar. Va aparte de las respuestas: no hay forma de unirlos. */
function encCsvContactos(lista, empresa) {
  const nom = Object.fromEntries(ENC_INTERES.map((x) => [x[0], x[1]]));
  const cab = ['Empresa', 'Nombre', 'Cargo', 'Correo', 'Quiere conversar sobre', 'Acepta preparar un testimonio'];
  const filas = [...(lista || [])].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es')).map((c) => [empresa || '', c.nombre, c.cargo || '', c.correo, (c.interes || []).map((k) => nom[k] || k).join(', '), c.testimonio ? 'Sí' : 'No']);
  return '﻿' + [cab, ...filas].map((x) => x.map(encCel).join(';')).join('\r\n');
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
  const contactoHtml = () => `<form class="qc en-card en-ct" id="en-ct" novalidate onsubmit="encContacto(event)">
<div class="qdt"><i data-lucide="messages-square"></i> Opcional · aparte de sus respuestas</div><h2 class="qt">¿Quiere que conversemos?</h2>
<p class="qs">Si le interesa alguno de estos temas, o aceptaría que preparemos un testimonio, déjenos sus datos. <strong>No se vinculan a las respuestas que acaba de enviar</strong>: se guardan por separado.</p>
<fieldset class="en-chs"><legend>Me interesa conversar sobre</legend>${ENC_INTERES.map(([k, , d]) => `<label class="en-chk"><input type="checkbox" name="ct-int" value="${k}"><span>${esc(d)}</span></label>`).join('')}</fieldset>
<label class="en-chk"><input type="checkbox" id="en-ct-test"><span>Pueden contactarme para preparar un testimonio. Antes de publicar algo, me enviarán el texto final para mi aprobación.</span></label>
<div class="en-dos"><div class="fg"><label for="en-ct-n">Nombre</label><input id="en-ct-n" type="text" maxlength="80" autocomplete="name"></div><div class="fg"><label for="en-ct-c">Cargo <small>(opcional)</small></label><input id="en-ct-c" type="text" maxlength="80" autocomplete="organization-title"></div></div>
<div class="fg"><label for="en-ct-e">Correo</label><input id="en-ct-e" type="email" maxlength="120" autocomplete="email"></div>
<p class="en-priv"><i data-lucide="shield-check"></i> AlignData usará estos datos solo para contactarlo sobre lo que marcó. Puede ejercer sus derechos de acceso, rectificación, supresión, oposición y portabilidad escribiendo a contacto@aligndata.cl.</p>
<div id="en-ct-err" class="dlg-warn" role="alert" hidden></div>
<div class="dlg-act"><button type="submit" class="btn-go en-ct-go" id="en-ct-go"><i data-lucide="send"></i> Enviar mis datos</button><button type="button" class="be" onclick="encSinContacto()">No, gracias</button></div></form>`;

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
<div class="en-sh"><div><h3 id="en-h-${s.id}">${esc(s.t)}</h3><p>${esc(s.s)}</p></div>${s.na === false ? '' : `<label class="en-na"><input type="checkbox" id="en-na-${s.id}" onchange="encNoParticipe('${s.id}')"> No participé en esta etapa</label>`}</div>
${s.q.map(([id, t, e]) => { const es = e || ENC_ESC; return `<div class="en-q" role="radiogroup" aria-labelledby="enq-${id}"><p class="en-qt" id="enq-${id}">${esc(t)}</p><div class="en-esc">${radios(id, 1, 5, es)}</div><div class="en-ext" aria-hidden="true"><span>${esc(es[0])}</span><span>${esc(es[4])}</span></div></div>`; }).join('')}
</section>`).join('');
    c.innerHTML = `<form class="qc en-card" id="en-f" novalidate onsubmit="encEnviar(event)">
<div class="en-top"><div class="qdt"><i data-lucide="message-square-heart"></i> Encuesta de satisfacción · D360° Inicia</div><h2 class="qt">Cuéntenos cómo fue el proceso${d.empresa ? ' con <span class="en-emp">' + esc(d.empresa) + '</span>' : ''}</h2>
<p class="qs">Toma unos 4 minutos. Es <strong>anónima</strong>: no le pedimos su nombre ni su correo para responderla, y las respuestas llegan a AlignData asociadas solo al nombre de la empresa. Si no participó en alguna etapa, márquela y pase a la siguiente. Al terminar podrá, si quiere, dejar sus datos para que conversemos; eso se guarda aparte.</p>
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
      c.innerHTML = `<div class="ob-card en-fin" role="status"><i data-lucide="circle-check"></i><h2>Gracias por sus respuestas</h2><p class="desc">Nos ayudan a mejorar el servicio.</p></div>${contactoHtml()}`;
      ss('sen'); if (window.lucide) lucide.createIcons();
    };
    // contacto opcional: va aparte de las respuestas y nunca las incluye
    window.encSinContacto = () => { const x = $('en-ct'); if (x) x.outerHTML = '<p class="en-fin-t" role="status">Listo. Ya puede cerrar esta ventana.</p>'; };
    window.encContacto = async (ev) => {
      ev.preventDefault();
      const er = $('en-ct-err'), f = $('en-ct');
      const dato = encContactoLimpio({ nombre: $('en-ct-n').value, cargo: $('en-ct-c').value, correo: $('en-ct-e').value, testimonio: $('en-ct-test').checked, interes: [...f.querySelectorAll('input[name="ct-int"]:checked')].map((x) => x.value) });
      if (!dato) {
        const marcoAlgo = $('en-ct-test').checked || f.querySelector('input[name="ct-int"]:checked');
        er.textContent = !marcoAlgo ? 'Marque algún tema o el testimonio para que sepamos de qué conversar.' : 'Escriba su nombre y un correo válido.';
        er.hidden = false; return;
      }
      er.hidden = true; const b = $('en-ct-go'); b.disabled = true;
      try { await N.encuestaContacto(tk, dato); }
      catch (e) { er.textContent = e && e.code === 'permission-denied' ? 'La encuesta se cerró y ya no recibe datos.' : 'No se pudo enviar. Revise su conexión e intente de nuevo.'; er.hidden = false; b.disabled = false; return; }
      f.outerHTML = '<div class="ob-card en-fin" role="status"><h2>Gracias</h2><p class="desc">Lo contactaremos pronto. Ya puede cerrar esta ventana.</p></div>';
    };
  };

  // aviso para el cliente en sus resultados (lo arma sr() de app.js cuando el consultor creó la encuesta y publicó)
  window.encBanner = function (e) {
    const tk = e && e.encTk; if (!tk || !TK.test(tk)) return '';
    const url = location.pathname + '?e=' + tk + (/[?&]prueba=1/.test(location.search) ? '&prueba=1' : /[?&]mock=1/.test(location.search) ? '&mock=1' : '');
    return `<div class="cbanner cb-enc"><i data-lucide="message-square-heart"></i><span>¿Nos cuenta cómo fue el proceso? Es una encuesta anónima de 4 minutos.</span><a class="be be-p" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Responder la encuesta</a></div>`;
  };

  // ── consultor: crear la encuesta, ver el resumen y descargar las respuestas ──
  let off = null, offC = null, lista = [], contactos = [], doc = null, tkAct = null, sidAct = null;
  const ctx = () => (window.encCtx ? window.encCtx() : null);
  const barra = (p) => `<span class="en-bar" role="img" aria-label="${p === null ? 'sin datos' : encNum(p) + ' de 5'}"><i style="width:${p === null ? 0 : Math.round(p / 5 * 100)}%"></i></span>`;
  function resumenHtml() {
    const r = encResumen(lista);
    if (!r.n) return '<p class="en-vacio"><i data-lucide="inbox"></i>Todavía no hay respuestas. Cuando el cliente responda, aparecerán aquí al instante.</p>';
    const poco = r.n < 3 ? '<p class="dlg-warn" role="note"><i data-lucide="triangle-alert"></i><span>Con menos de 3 respuestas el anonimato es débil: tenga cuidado al citar los comentarios con el cliente.</span></p>' : '';
    const kpi = `<div class="en-kpis"><div><b>${r.n}</b><span>${r.n === 1 ? 'respuesta' : 'respuestas'}</span></div><div><b>${encNum(r.sat.prom)}<small>/5</small></b><span>satisfacción general · ${r.sat.satisfechos}% satisfechos (4 o 5)</span></div><div><b>${r.nps.valor > 0 ? '+' : ''}${r.nps.valor}</b><span>recomendación (NPS) · ${r.nps.promotores} promotores, ${r.nps.pasivos} neutros, ${r.nps.detractores} detractores</span></div></div>`;
    const et = r.etapas.map((s) => `<div class="en-et"><div class="en-eth"><h4>${esc(s.t)}</h4><span>${s.prom === null ? 'Nadie participó' : encNum(s.prom) + ' / 5'}</span></div>${barra(s.prom)}<ul>${r.preguntas.filter((q) => q.sec === s.id).map((q) => `<li><span>${esc(q.t)}</span><b>${q.n ? encNum(q.prom) : '—'}</b><small>${q.n} resp.</small></li>`).join('')}</ul></div>`).join('');
    const com = (k, titulo) => { const xs = r.comentarios.filter((c) => c[k]); return xs.length ? `<div class="en-com"><h4>${titulo}</h4><ul>${xs.map((c) => `<li>${esc(c[k])}<small>${c.t ? fchd(new Date(c.t)) : ''}</small></li>`).join('')}</ul></div>` : ''; };
    return poco + kpi + et + com('c1', 'Lo más valioso') + com('c2', 'Qué deberían mejorar');
  }
  function contactosHtml() {
    if (!contactos.length) return '';
    const nom = Object.fromEntries(ENC_INTERES.map((x) => [x[0], x[1]]));
    return `<h3 class="en-h3">Quieren conversar (${contactos.length})</h3><p class="en-nota">Estos datos se guardan aparte de las respuestas: no se sabe qué respondió cada persona.</p><ul class="en-cts">${contactos.map((c) => `<li><strong>${esc(c.nombre)}</strong>${c.cargo ? ' · ' + esc(c.cargo) : ''}<span>${esc(c.correo)}</span><span class="en-ci">${(c.interes || []).map((k) => '<i>' + esc(nom[k] || k) + '</i>').join('')}${c.testimonio ? '<i class="te">Acepta testimonio</i>' : ''}</span></li>`).join('')}</ul>`;
  }
  function render() {
    const c = ctx(); if (!c || !$('enc-body')) return;
    const p = c.perfil || {}, tk = tkAct, url = tk ? c.enlace(tk) : '';
    let h;
    if (!tk) {
      h = `<p>Cree una encuesta de satisfacción para <strong>${esc(p.nombre || 'la empresa')}</strong> sobre el proceso D360° Inicia: kick-off, talleres de assessment, plazos y comunicación, y entrega de resultados.</p>
<ul class="dv-l"><li><strong>Anónima:</strong> no pide nombre ni correo para responder. Las respuestas quedan asociadas solo a esta sesión.</li><li>Toma unos 4 minutos y se responde desde un enlace, en cualquier dispositivo.</li><li>Al terminar, el cliente puede dejar sus datos si quiere conversar sobre otros servicios o aceptar un testimonio. Eso queda aparte de las respuestas.</li><li>Usted ve el resumen (satisfacción, NPS, promedio por etapa y comentarios) y puede descargar todo.</li><li>Si los resultados ya están publicados, el cliente también verá un aviso para responder.</li></ul>
<div class="dlg-act"><button class="be be-p" id="enc-crear" onclick="encCrear()"><i data-lucide="plus"></i>Crear encuesta y enlace</button></div>`;
    } else {
      const abierta = doc ? !!doc.abierta : true;
      h = `<p class="${abierta ? 'dlg-ok' : 'dlg-warn'}" role="status"><i data-lucide="${abierta ? 'circle-check' : 'lock'}"></i><span>${abierta ? 'La encuesta está <strong>abierta</strong>: el cliente puede responder.' : 'La encuesta está <strong>cerrada</strong>: ya no recibe respuestas.'}</span></p>
<label for="enc-url" class="dlg-l">Enlace de la encuesta (envíelo al cliente después de la reunión de entrega)</label>
<div class="dlg-url"><input id="enc-url" readonly value="${esc(url)}" onfocus="this.select()"><button class="be be-p" onclick="encCopiar()"><i data-lucide="copy"></i>Copiar</button></div><p class="dlg-ok" id="enc-cp" role="status"></p>
<div class="dlg-act"><button class="be" onclick="encAbrirCerrar()"><i data-lucide="${abierta ? 'lock' : 'lock-open'}"></i>${abierta ? 'Cerrar la encuesta' : 'Reabrir la encuesta'}</button><a class="be" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><i data-lucide="external-link"></i>Ver como cliente</a><button class="be" onclick="encDescargar()"${lista.length ? '' : ' disabled'}><i data-lucide="download"></i>Descargar respuestas (CSV)</button>${contactos.length ? '<button class="be" onclick="encDescargarContactos()"><i data-lucide="download"></i>Descargar contactos (CSV)</button>' : ''}</div>
<h3 class="en-h3">Resultados</h3>${resumenHtml()}${contactosHtml()}`;
    }
    $('enc-body').innerHTML = h; if (window.lucide) lucide.createIcons();
  }
  function escuchar() {
    if (off) { off(); off = null; } if (offC) { offC(); offC = null; } lista = []; contactos = []; doc = null;
    const c = ctx(); if (!c || !tkAct || !c.N) return;
    c.N.encuestaLeer(tkAct).then((d) => { doc = d; render(); }).catch(() => {});
    off = c.N.encuestaEscuchar(tkAct, (l) => { lista = l; render(); }, () => {});
    if (c.N.encuestaContactosEscuchar) offC = c.N.encuestaContactosEscuchar(tkAct, (l) => { contactos = l; render(); }, () => {});
  }
  window.encDlg = function () {
    const c = ctx(); if (!c || !c.sid) return;
    sidAct = c.sid; tkAct = c.encuesta && c.encuesta.token || null;
    escuchar(); render(); const d = $('dlg-enc'); if (!d.open) d.showModal();
  };
  const parar = () => { if (off) { off(); off = null; } if (offC) { offC(); offC = null; } };
  window.encCerrar = () => { parar(); $('dlg-enc').close(); };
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
  const bajar = (texto, nombre) => {
    const blob = new Blob([texto], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const nombreArchivo = (pre) => { const c = ctx(), emp = (c && c.perfil && c.perfil.nombre) || 'empresa'; return { emp, nom: pre + ' - ' + emp.replace(/[\\/:*?"<>|]+/g, ' ').trim() + ' - ' + fchd(new Date()) + '.csv' }; };
  window.encDescargar = () => { const x = nombreArchivo('Encuesta D360'); bajar(encCsv(lista, x.emp), x.nom); };
  window.encDescargarContactos = () => { const x = nombreArchivo('Contactos encuesta D360'); bajar(encCsvContactos(contactos, x.emp), x.nom); };
  const dlg = $('dlg-enc'); if (dlg) dlg.addEventListener('click', (e) => { if (e.target === dlg) window.encCerrar(); });
  if (dlg) dlg.addEventListener('close', parar);
})();
