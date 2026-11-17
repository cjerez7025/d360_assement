// Verifica la integridad de los datos y el motor del D360° (npm run verificar). Uso: node scripts/verificar.mjs [ruta a app.js]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const file = process.argv[2] || 'public/app.js';
const code = fs.readFileSync(file, 'utf8');
const codigoRuta = ['ruta.js', 'servicio.js', 'tablero.js', 'porque.js', 'guia.js'].map((f) => fs.readFileSync(path.join(path.dirname(file), f), 'utf8')).join('\n'); // hoja de ruta, evolución, servicio y documentos (se cargan después de app.js)

// stubs mínimos del navegador
const el = () => ({ textContent: '', innerHTML: '', value: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, setAttribute() {}, getContext: () => ({}) });
const store = {};
const sandbox = {
  console,
  Math, Date, JSON, Object, Array, Set, Promise,
  document: { title: 'D360° Privacy Assessment — AlignData', getElementById: el, querySelectorAll: () => [], addEventListener() {} },
  window: { scrollTo() {}, print() { sandbox.__impreso = sandbox.document.title; }, open() {}, addEventListener(t, f) { sandbox.__eventos[t] = f; }, removeEventListener(t) { delete sandbox.__eventos[t]; } },
  __eventos: {},
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  lucide: { createIcons() {} }, Chart: function () {}, alert() {}, confirm: () => false, setTimeout() {},
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code + '\n' + codigoRuta + '\n;globalThis.__t={kbFil,kbCerr,TAR_E,TAR_ORD,TAR_MAX,TAR_NIVEL,TAR_V,SRV_P,SRV_E,SRV_ORD,SRV_V,SRV_SOLICITABLES,SRV_URL,SRV_ACT,EF,EF_N,EF_T,OLAS,RT_V,RT_ALTO,EVO_TIPOS,D,Q,A,CL,E2,en,SEC,SEC_F,SEC_DIM,SEC_N,SEC_J,SEC_K,SEC_V,SEC_B,SEC_BN,TAM,TAM_K,TAM_V,TAM_DIM};', sandbox);
const { kbFil, kbCerr, TAR_E, TAR_ORD, TAR_MAX, TAR_NIVEL, TAR_V, SRV_P, SRV_E, SRV_ORD, SRV_V, SRV_SOLICITABLES, SRV_URL, SRV_ACT, EF, EF_N, EF_T, OLAS, RT_V, RT_ALTO, EVO_TIPOS, D, Q, A, CL, E2, en, SEC, SEC_F, SEC_DIM, SEC_N, SEC_J, SEC_K, SEC_V, SEC_B, SEC_BN, TAM, TAM_K, TAM_V, TAM_DIM } = sandbox.__t;

let fallos = 0;
const ok = (c, m) => { if (!c) { fallos++; console.log('  ✗ ' + m); } };
const seccion = (t) => console.log('\n' + t);

seccion('1. Integridad de los datos');
const ids = Q.map((q) => q.id);
ok(new Set(ids).size === ids.length, 'IDs de preguntas repetidos');
const dims = new Set(D.map((d) => d.id));
for (const q of Q) {
  ok(dims.has(q.dm), q.id + ': dimensión inexistente ' + q.dm);
  ok(typeof q.q === 'string' && q.q.length > 10, q.id + ': falta el texto de la pregunta');
  ok(q.ar && q.ar.length > 3, q.id + ': falta referencia legal');
  ok(q.cx && q.cx.length > 40, q.id + ': falta explicación legal');
  ok(Array.isArray(q.op) && q.op.length === 4, q.id + ': debe tener 4 opciones');
  ok(q.op.map((o) => o.v).join() === '0,1,2,3', q.id + ': los valores de opción deben ser 0,1,2,3');
  ok(q.op.every((o) => o.l && o.d), q.id + ': opción sin etiqueta o descripción');
  ok((q.fl || []).every((v) => [0, 1, 2, 3].includes(v)), q.id + ': bandera roja con valor inválido');
  ok(q.w > 0, q.id + ': peso inválido');
  if (q.cd) ok(Q.some((p) => p.id === q.cd.sh && p.iS), q.id + ': dispara una pregunta que no existe o no es de profundización');
  // ejemplos de ayuda ("Ver ejemplos")
  ok(Array.isArray(q.ex) && q.op.every((o) => q.ex.some((e) => e.v === o.v)), q.id + ': cada respuesta debe tener su propio ejemplo');
  const vs = (q.ex || []).map((e) => e.v);
  ok(new Set(vs).size === vs.length, q.id + ': hay dos ejemplos para la misma respuesta');
  ok(vs.some((v) => v <= 1) && vs.includes(3), q.id + ': los ejemplos deben mostrar una respuesta baja y la correcta (3)');
  for (const e of q.ex || []) {
    ok(q.op.some((o) => o.v === e.v), q.id + ': ejemplo asociado a una respuesta que no existe');
    ok(typeof e.t === 'string' && e.t.length > 30 && !/[<>]/.test(e.t), q.id + ': texto de ejemplo inválido');
  }
  ok(typeof q.ev === 'string' && q.ev.length > 20 && !/[<>]/.test(q.ev), q.id + ': falta "cómo comprobarlo"');
}
for (const q of Q.filter((p) => p.iS)) ok(Q.filter((p) => p.cd && p.cd.sh === q.id).length === 1, q.id + ': debe ser disparada por exactamente una pregunta');
for (const d of D) ok(Q.some((q) => q.dm === d.id && !q.iS), d.id + ': la dimensión no tiene preguntas base');
for (const d of D) ok(A[d.id] && A[d.id].ac.length >= 4 && A[d.id].e, d.id + ': plan de acción incompleto');
for (const c of CL) for (const id of c.qs) ok(ids.includes(id), 'Semáforo "' + c.ob + '" referencia ' + id);
const cubiertas = new Set(CL.flatMap((c) => c.qs));
for (const q of Q) ok(cubiertas.has(q.id), q.id + ': ninguna obligación del semáforo la evalúa');
console.log('  ' + Q.length + ' preguntas (' + Q.filter((q) => !q.iS).length + ' base), ' + D.length + ' dimensiones, ' + CL.length + ' obligaciones');

seccion('2. Texto: errores legales conocidos no deben reaparecer');
const textoAll = JSON.stringify({ D, Q, A, CL });
const prohibidos = [
  [/15 días hábiles/, 'plazo de 15 días hábiles'], [/5 derechos/, '"5 derechos"'], [/cinco derechos/i, '"cinco derechos"'],
  [/Art\. 14 ter lit\. e\)/, 'lit. e) del art. 14 ter'], [/antes del 1\/12\/2026/, 'plazo inventado para designar responsable'],
  [/5\.000 a 10\.000 UTM/, 'tramo de multas incorrecto'], [/supervisión independiente/, 'supervisión independiente (no está en el art. 49)'],
  [/Art\. 27 compliance|Art\. 27 Ley/, 'cita errónea del art. 27'], [/registro de actividades de tratamiento \(art/i, 'RAT presentado como obligación legal'],
];
for (const [re, nombre] of prohibidos) ok(!re.test(textoAll), 'aparece ' + nombre);
ok(/30 días corridos/.test(textoAll) && /2 días hábiles/.test(textoAll) && /30 días hábiles/.test(textoAll), 'faltan los plazos correctos');
ok(/situación socioeconómica/.test(textoAll), 'la lista de datos sensibles no incluye la situación socioeconómica');

seccion('3. Motor: puntajes');
function responder(valor) { const e = new E2(); let q, n = 0; while ((q = e.nx()) && n++ < 500) e.ans(q.id, typeof valor === 'function' ? valor(q) : valor); return e; }
const e3 = responder(3), e0 = responder(0);
ok(e3.sc().g === 100, 'todo 3 debe dar 100 y da ' + e3.sc().g);
ok(D.every((d) => e3.sc().d[d.id] === 100), 'todo 3 debe dar 100 en cada dimensión');
ok(e0.sc().g === 0, 'todo 0 debe dar 0 y da ' + e0.sc().g);
ok(e3.ga().length === Q.filter((q) => !q.iS).length, 'con todo 3 no debe aparecer ninguna pregunta de profundización');
ok(e0.ga().length === Q.length, 'con todo 0 deben aparecer todas las preguntas (' + e0.ga().length + ' de ' + Q.length + ')');
const e2 = responder(2);
const esperado = Math.round(2 / 3 * 100);
ok(e2.sc().g >= esperado - 1 && e2.sc().g <= esperado + 1, 'todo 2 debe dar ≈67 y da ' + e2.sc().g);
console.log('  todo 3 → ' + e3.sc().g + ' | todo 2 → ' + e2.sc().g + ' | todo 0 → ' + e0.sc().g);

seccion('4. Motor: preguntas condicionales y banderas');
const e = new E2(); e.ans('GOB-05', 1);
ok(e.ga().some((q) => q.id === 'LEG-01b') === false, 'sin responder LEG-01 no se muestra LEG-01b');
e.ans('LEG-01', 1);
ok(e.ga().some((q) => q.id === 'LEG-01b'), 'LEG-01 < 2 debe mostrar LEG-01b');
const f = new E2(); f.ans('LEG-01', 3);
ok(!f.ga().some((q) => q.id === 'LEG-01b'), 'LEG-01 = 3 no debe mostrar LEG-01b');
ok(!Q.some((q) => q.id === 'GOB-01b') && !('cd' in Q.find((q) => q.id === 'GOB-05')), 'GOB-01b se eliminó: la pregunta del DPO ya no abre una de profundización');
ok(e0.fl().length > 10, 'todo 0 debe levantar banderas rojas (' + e0.fl().length + ')');
ok(e3.fl().length === 0, 'todo 3 no debe levantar banderas rojas');
const progreso = e0.pg(); ok(progreso.p === 100, 'progreso con todo respondido debe ser 100%');

seccion('5. Motor: semáforo por obligación');
const c3 = e3.cl2(), c0 = e0.cl2(), cNada = new E2().cl2();
ok(c3.length === CL.length && c3.every((c) => c.st === 'green'), 'todo 3 → todo verde');
ok(c0.every((c) => c.st === 'red'), 'todo 0 → todo rojo');
ok(cNada.every((c) => c.st === 'gray' && c.lb === 'Sin datos'), 'sin respuestas → todo "Sin datos"');
const g = new E2(); g.ans('ARC-04', 3); g.ans('ARC-05', 1);
const sem = Object.fromEntries(g.cl2().map((c) => [c.ob, c.st]));
ok(sem['Bloqueo temporal'] === 'green' && sem['Rectificación y supresión'] === 'red' && sem['Decisiones automatizadas y perfiles'] === 'gray', 'el semáforo debe evaluar cada obligación por separado');
const parcial = new E2(); parcial.ans('ARC-01', 3); parcial.ans('ARC-01b', 2); parcial.ans('ARC-06', 3);
ok(parcial.cl2().find((c) => c.ob.startsWith('Procedimiento de solicitudes')).st === 'yellow', 'promedio 2,67 → parcial');

seccion('6. Ejemplo asociado a cada respuesta');
const q04 = Q.find((q) => q.id === 'ARC-04');
for (const o of q04.op) {
  const h = sandbox.exo(q04, o.v);
  ok(h.includes(q04.ex.find((e) => e.v === o.v).t) && h.includes('exv-' + o.v), 'ARC-04: la respuesta ' + o.v + ' debe mostrar su propio ejemplo');
  ok(!q04.ex.filter((e) => e.v !== o.v).some((e) => h.includes(e.t)), 'ARC-04: el globo de la respuesta ' + o.v + ' no debe incluir ejemplos de otras respuestas');
}
ok(sandbox.exo(q04, 3).includes('Cómo comprobarlo') && !sandbox.exo(q04, 1).includes('Cómo comprobarlo'), '"Cómo comprobarlo" solo acompaña a la respuesta correcta');
ok(sandbox.exo({ ex: [] }, 1) === '', 'una respuesta sin ejemplo no muestra globo');
ok(typeof sandbox.ejo === 'function' && typeof sandbox.ejc === 'function' && typeof sandbox.tgl === 'function', 'faltan las funciones que abren y cierran los globos y paneles');
ok(sandbox.glosaArt('Arts. 16 ter y 16 sexies').includes('16 ter') && sandbox.glosaArt('Arts. 16 ter y 16 sexies').includes('tercer') && sandbox.glosaArt('Arts. 16 ter y 16 sexies').includes('sexto'), 'la glosa de «16 ter y 16 sexies» debe explicar qué número de artículo es cada uno');
ok(sandbox.glosaArt('Art. 12') === '' && sandbox.glosaArt('Arts. 4 a 11') === '', 'las referencias sin sufijo latino no llevan glosa');
ok(/quáter/.test(sandbox.glosaArt('Arts. 14 quáter a 14 sexies')) && sandbox.sufArt('Arts. 14 quáter a 14 sexies').join() === 'quáter,sexies', 'debe reconocer quáter y sexies');
ok(Q.every((q) => sandbox.temaQ(q)), 'cada pregunta debe tener un tema (la obligación del semáforo que la evalúa) para su etiqueta');
ok(Q.filter((q) => sandbox.glosaArt(q.ar)).length >= 5, 'varias preguntas citan artículos con sufijo latino y deben llevar su explicación');
ok(/class="optw/.test(code) && /onclick="ejo\(this\)"/.test(code), 'cada respuesta debe tener su botón de ejemplo');
ok(/Escape/.test(code) && /closest\('\.ejb'\)/.test(code), 'el globo debe cerrarse con Esc y con un clic fuera');
ok(!/id="exp"|dlg-ej|Ver ejemplos/.test(code) && !/id="dlg-ej"/.test(fs.readFileSync(file.replace(/app\.js$/, 'index.html'), 'utf8')), 'ya no hay botón general ni ventana modal de ejemplos');
ok(/dialog\[open\]/.test(code), 'los atajos del teclado no deben actuar mientras hay una ventana abierta');

seccion('7. Informe en PDF (impresión)');
const css = fs.readFileSync(file.replace(/app\.js$/, 'styles.css'), 'utf8').replace(/\r\n/g, '\n');
const impresion = (css.match(/@media print\{[\s\S]*?\n\}\n/) || [''])[0];
ok(impresion.includes('animation:none!important'), 'al imprimir se deben anular las animaciones (las pestañas animadas salían en blanco)');
ok(/\.tp\{display:block!important;opacity:1!important\}/.test(impresion), 'al imprimir todas las pestañas del resultado deben verse completas');
ok(/print-color-adjust:exact/.test(impresion), 'al imprimir deben conservarse los colores');
ok(/#t4\{break-before:page\}/.test(impresion), 'el semáforo debe empezar en una hoja nueva');
ok(!/\.ph\{/.test(impresion.replace(/\.pc2 \.ph\{[^}]*\}/g, '')), 'la clase .ph es del plan de acción: el encabezado del informe usa .rpt');
ok(/class="po rpt"/.test(code) && /class="po rpt-f"/.test(code), 'faltan el encabezado o el pie del informe');
ok(/onclick="docDlg\(\\'tecnico\\'\)"/.test(code) && !/onclick="window\.print\(\)"/.test(code), 'el botón del informe técnico abre el diálogo de descarga (PDF o Word) y no imprime la pantalla');
en.sp({ nombre: 'Acme SpA' });
sandbox.pdf();
ok(/^Informe D360 - Acme SpA - \d{2}-\d{2}-\d{4}$/.test(sandbox.__impreso || ''), 'el nombre sugerido del archivo debe ser "Informe D360 - <empresa> - <fecha>" y es: ' + sandbox.__impreso);
ok(typeof sandbox.__eventos.afterprint === 'function', 'debe restaurar el título después de imprimir');
sandbox.__eventos.afterprint();
ok(sandbox.document.title === 'D360° Privacy Assessment — AlignData', 'el título original debe restaurarse tras imprimir');
ok(/^\d{2}-\d{2}-\d{4}$/.test(sandbox.fch()), 'la fecha del informe debe ser dd-mm-aaaa');

seccion('8. Persistencia: la clave de almacenamiento cambió (evita mezclar respuestas de la versión anterior)');
const p = new E2(); p.ans('GOB-05', 3);
ok('d360v3' in store && !('d360v2' in store), 'debe guardarse en d360v3');

seccion('9. Diseño y accesibilidad');
// contraste WCAG calculado sobre los tokens de color de styles.css
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const mezcla = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
const tokens = (txt) => Object.fromEntries([...txt.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})\s*[;}]/g)].map((m) => [m[1], m[2].toUpperCase()]));
const bloqueRaiz = (css.match(/:root\{([\s\S]*?)\n\}/) || [, ''])[1];
const bloqueOscuro = (css.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/) || [, ''])[1];
ok(bloqueRaiz && bloqueOscuro, 'faltan los tokens del tema claro u oscuro');
const claro = tokens(bloqueRaiz);
const temas = { claro, oscuro: { ...claro, ...tokens(bloqueOscuro) } };
for (const [nombre, T] of Object.entries(temas)) {
  const par = (fg, bg, min, que) => { if (!T[fg] || !T[bg]) { ok(false, nombre + ': falta el token ' + (T[fg] ? bg : fg)); return; } const r = cr(T[fg], T[bg]); ok(r >= min, `${nombre}: ${que} ${fg} sobre ${bg} tiene contraste ${r.toFixed(2)} y debe ser ≥ ${min}`); };
  for (const f of ['bg', 'surface', 'sunk']) for (const t of ['text', 'text-2', 'muted', 'brand-ink']) par(t, f, 4.5, 'texto');
  par('brand-ink', 'brand-soft', 4.5, 'texto'); par('text', 'brand-soft', 4.5, 'texto');
  par('on-brand', 'brand', 4.5, 'botón'); par('on-ink', 'brand-ink', 4.5, 'selección');
  par('field', 'surface', 3, 'borde de campo'); par('field', 'bg', 3, 'borde de campo');
  for (const n of ['lv0', 'lv1', 'lv2', 'lv3', 'lv4', 'lvn']) {
    par(n + '-ink', n + '-soft', 4.5, 'etiqueta de estado'); par(n + '-ink', 'surface', 4.5, 'texto de estado');
    par(n + '-mark', 'surface', 3, 'marca de estado'); par(n + '-mark', 'sunk', 3, 'barra de medidor');
    const fondoPantalla = mezcla(T[n + '-soft'], T.bg, 0.7); // fondo de TODA la pantalla según el nivel
    for (const [fg, que] of [['muted', 'texto atenuado'], ['text-2', 'texto'], ['text', 'texto'], ['brand-ink', 'texto de marca']]) { const r = cr(T[fg], fondoPantalla); ok(r >= 4.5, `${nombre}: ${que} sobre el fondo de pantalla tintado ${n} tiene contraste ${r.toFixed(2)} y debe ser ≥ 4.5`); }
    const tinte = mezcla(T[n + '-soft'], T.surface, 0.45); // fondo de la tarjeta de sesión según su nivel
    for (const [fg, que] of [['muted', 'texto atenuado'], ['text-2', 'texto'], ['text', 'texto'], ['brand-ink', 'porcentaje de avance'], [n + '-ink', 'puntaje']]) { const r = cr(T[fg], tinte); ok(r >= 4.5, `${nombre}: ${que} sobre la tarjeta tintada ${n} tiene contraste ${r.toFixed(2)} y debe ser ≥ 4.5`); }
  }
}
for (const f of ['navy-soft', 'navy']) for (const t of ['on-navy', 'on-navy-2', 'on-navy-3', 'navy-brand']) { const r = cr(claro[t], claro[f]); ok(r >= 4.5, `navy: ${t} sobre ${f} tiene contraste ${r.toFixed(2)}`); }
for (const h of ['h0', 'h1', 'h2', 'h3', 'h4']) { const r = cr(claro[h], claro['navy-soft']); ok(r >= 3, `navy: marca ${h} tiene contraste ${r.toFixed(2)} sobre el hero`); }
for (const h of ['h0', 'h1', 'h2', 'h3', 'h4']) for (const f of ['on-navy', 'on-navy-2', 'on-navy-3']) { const fondo = mezcla(claro[h], claro.navy, 0.26); const r = cr(claro[f], fondo); ok(r >= 4.5, `panel de resultados ${h}: ${f} sobre el fondo tintado tiene contraste ${r.toFixed(2)}`); }
ok(/@property --hc/.test(css) && [0, 1, 2, 3, 4].every((n) => new RegExp('\\.rh\\.n' + n + '\\{--hc:var\\(--h' + n + '\\)\\}').test(css)), 'el panel de resultados debe tener un color por cada nivel (n0 a n4) y una transición');
ok([0, 1, 2, 3, 4].every((n) => new RegExp('\\.nv' + n + '\\{').test(css)) && /\.nvx\{/.test(css), 'las tarjetas de sesión deben tener un color por nivel y uno neutro');
ok(/body\.nv0,body\.nv1,body\.nv2,body\.nv3,body\.nv4\{background-color:color-mix/.test(css) && /function pintarNivel\(/.test(code) && /classList\.add\('nv'\+n\)/.test(code), 'toda la pantalla debe tomar el color del nivel');
ok(/id="nvbar"/.test(fs.readFileSync(file.replace(/app\.js$/, 'index.html'), 'utf8')) && /function barraNivel\(/.test(code) && /IntersectionObserver/.test(code) && /\.nvbar\{position:fixed/.test(css), 'debe haber una barra flotante con el nivel cuando el panel sale de la pantalla');
ok(/id="nvb-d"/.test(fs.readFileSync(file.replace(/app\.js$/, 'index.html'), 'utf8')) && /getElementById\('nvb-d'\)\.textContent=dm/.test(code), 'la barra flotante debe mostrar el nombre de la dimensión actual');
ok(/body\{background:#fff!important/.test(impresion), 'al imprimir el fondo debe ser blanco aunque la pantalla esté tintada');
ok(/function nivelVivo\(\)/.test(code) && /nivelVivo\(\);/.test(code) && /id="pnv-t"/.test(fs.readFileSync(file.replace(/app\.js$/, 'index.html'), 'utf8')), 'el panel de progreso debe mostrar y actualizar el nivel actual mientras se responde');
ok(/\.pp\{background:color-mix\(in srgb,var\(--nv-soft\)/.test(css) && /@keyframes nivelPulso/.test(css), 'el panel de progreso debe cambiar de color con el nivel y destacar el cambio');
ok(/class="rh n\$\{lvIni\}"/.test(code) && /classList\.add\('n'\+mt\.n\)/.test(code), 'el panel debe cambiar de color cuando cambia el nivel');
const paginaHtml = fs.readFileSync(file.replace(/app\.js$/, 'index.html'), 'utf8');
ok(/prefers-color-scheme:dark/.test(css) && /\[data-theme="dark"\]/.test(css), 'debe existir el tema oscuro (sistema y selector manual)');
ok(/prefers-reduced-motion:reduce/.test(css), 'debe respetar prefers-reduced-motion');
ok(/:focus-visible\{[^}]*outline/.test(css), 'debe haber un foco visible para teclado');
ok(/html:root:root\{[\s\S]*?--surface:#FFFFFF/.test(impresion), 'al imprimir se deben forzar los colores del tema claro');
ok(!/font-variant-numeric/.test((css.match(/\.sr \.sv\{[^}]*\}/) || [''])[0]), 'la cifra principal usa números proporcionales, no tabulares');
ok(/type="radio"/.test(code) && /role="radiogroup"/.test(code), 'las opciones de respuesta deben ser radios nativos (teclado y lector de pantalla)');
ok(/role="tablist"/.test(code) && /role="tab"/.test(code) && /aria-selected/.test(code) && /role="tabpanel"/.test(code), 'las pestañas del resultado deben tener roles ARIA');
ok(/<button type="button" class="lb-btn"/.test(code) && /aria-expanded/.test(code), 'los botones de ayuda deben ser <button> con aria-expanded');
ok(!/\balert\(/.test(code), 'no usar alert(): el error del formulario se muestra en la página');
ok(['f1', 'f2', 'f3', 'f4'].every((id) => new RegExp('<label for="' + id + '"').test(paginaHtml)), 'cada campo del formulario necesita su <label for>');
ok(/<main[^>]*id="main"/.test(paginaHtml) && /class="skip"/.test(paginaHtml), 'falta el contenedor <main> o el enlace "Saltar al contenido"');
ok(!/bootstrap/i.test(paginaHtml), 'Bootstrap no se usa: no cargarlo');
ok(/lucide@\d+\.\d+\.\d+/.test(paginaHtml), 'lucide debe cargarse con versión fija');

seccion('10. Sesiones guardadas (consultor y cliente)');
{
  const lst = new E2().ga(), ult = lst[lst.length - 1];
  const e1 = new E2();
  ok(e1.sig(lst[0].id).id === lst[1].id && e1.ant(lst[0].id) === null && e1.sig(ult.id) === null && e1.ant(lst[1].id).id === lst[0].id, 'la navegación libre debe recorrer las preguntas en orden y terminar en los extremos');
  e1.ans('LEG-01', 0);
  ok(e1.sig('LEG-01').id === 'LEG-01b', 'la pregunta de profundización debe aparecer justo después de la que la dispara');
  ok(typeof e1.nota === 'undefined', 'el motor ya no escribe «notas de la reunión»: los comentarios van en la pizarra');

  // lo que ve el cliente: solo perfil mínimo y respuestas visibles; nunca contacto
  const e2 = new E2();
  e2.sp({ nombre: 'Acme SpA', sector: 'salud', 'tamaño': '11-50', email: 'ana@acme.cl', contacto: 'Ana Pérez' });
  e2.a = { 'LEG-01': 3, 'LEG-01b': 2, 'GOB-02': 2 };
  e2.n = { 'LEG-01': 'nota antigua' }; // las notas antiguas ya no se publican
  const pub = e2.pub();
  ok(Object.keys(pub).sort().join() === 'perfil,respuestas', 'lo publicado solo tiene perfil y respuestas (los comentarios van en la pizarra)');
  ok(Object.keys(pub.perfil).sort().join() === 'nombre,sector,tamaño', 'el perfil publicado no incluye email ni contacto');
  ok(!('LEG-01b' in pub.respuestas) && pub.respuestas['LEG-01'] === 3, 'no se publican respuestas de preguntas que ya no aplican');
  ok(!JSON.stringify(pub).includes('nota antigua'), 'las notas antiguas no se publican (se pasan a la pizarra al abrir la sesión)');
  ok(!JSON.stringify(pub).includes('ana@acme.cl') && !JSON.stringify(pub).includes('Ana Pérez'), 'lo publicado no debe contener el email ni el contacto del cliente');
  const e3 = new E2().cargar(pub);
  ok(JSON.stringify(e3.sc()) === JSON.stringify(e2.sc()), 'el cliente debe ver el mismo puntaje que el consultor');
  const e4 = new E2().cargar({ perfil: e2.p, respuestas: e2.a, notas: e2.n });
  ok(e4.n['LEG-01'] === 'nota antigua' && e4.p.contacto === 'Ana Pérez', 'cargar una sesión conserva las notas antiguas (para pasarlas a la pizarra) y el perfil');
  ok(e2.pub().respuestas !== e2.a, 'lo publicado es una copia y no la referencia interna');

  // resumen para el panel de sesiones
  const vacio = new E2().res();
  ok(vacio.puntaje === null && vacio.nivel === null && vacio.avance === 0 && vacio.completa === false, 'una sesión sin respuestas no tiene puntaje');
  const lleno = new E2(); for (const q of lst) lleno.a[q.id] = 3;
  const rl = lleno.res();
  ok(rl.completa && rl.puntaje === 100 && rl.avance === 100 && rl.hechas === rl.total, 'una sesión con todo respondido está completa');

  // guardado: con sesión en la nube no se escribe en el equipo; en modo solo lectura no se guarda nada
  delete store['d360v3'];
  vm.runInContext('Nube={guardar(e){globalThis.__guardados=(globalThis.__guardados||0)+1;globalThis.__sid=e.sid}}', sandbox);
  const nube = new E2(); nube.sid = 'abc123'; nube.ans('GOB-05', 3);
  ok(sandbox.__guardados === 1 && sandbox.__sid === 'abc123', 'con una sesión abierta cada respuesta se envía a la nube');
  ok(!('d360v3' in store), 'con una sesión en la nube no se deja una copia de los datos del cliente en el navegador');
  const lec = new E2(); lec.sid = 'abc123'; lec.ro = true; lec.ans('GOB-05', 3);
  ok(sandbox.__guardados === 1 && !('d360v3' in store), 'en modo solo lectura no se guarda nada');
  vm.runInContext('Nube=null', sandbox);
  const local = new E2(); local.ans('GOB-05', 2);
  ok('d360v3' in store, 'sin sesión en la nube se sigue guardando en el navegador (modo local)');

  // texto que viene de personas se escapa antes de mostrarlo
  const mal = vm.runInContext('esc', sandbox)('<img src=x onerror=alert(1)> "a" & \'b\'');
  ok(!/[<>"']/.test(mal) && mal.includes('&amp;'), 'esc() debe neutralizar HTML');
  ok(/esc\(pr\.nombre/.test(code), 'el nombre de la empresa debe escaparse en el informe');

  // archivos de configuración y reglas de seguridad
  const raiz = path.resolve(path.dirname(file), '..');
  const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n');
  const reglas = leer('firestore.d360.rules'), fbj = JSON.parse(leer('firebase.json'));
  ok(/allow list: if false/.test(reglas), 'los resultados compartidos no deben poder listarse');
  ok((reglas.match(/if true/g) || []).length === 4 && /allow get: if true/.test(reglas) && /match \/pizarra\/\{eid\} \{\s+allow get, list: if true;/.test(reglas) && /match \/partes\/\{pid\} \{\s+allow get: if true;\s+allow list: if false;/.test(reglas) && /match \/encuestas\/\{token\} \{\s+allow get: if true;\s+allow list: if false;/.test(reglas), 'las únicas lecturas públicas son get de un resultado compartido, su pizarra publicada, el contenido de sus documentos y la ficha de una encuesta (todo bajo un token)');
  ok(/match \/sesiones\/\{id\}\s*\{\s*allow read, write: if esConsultor\(\);/.test(reglas), 'las sesiones solo las ven los consultores');
  ok(/email_verified == true/.test(reglas) && /request\.auth\.token\.email in \[/.test(reglas), 'los consultores se validan por correo verificado en una lista');
  ok(/hasOnly\(\['perfil', 'respuestas', 'notas', 'revisiones', 'servicio', 'tareas', 'consultor', 'encuesta', 'publicadoEn', 'version'\]\)/.test(reglas) && /token\.size\(\) == 32/.test(reglas), 'lo compartido solo admite esos campos (incluye quién lo preparó y el enlace de la encuesta) y un token de 32 caracteres');
  ok(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/.test(reglas), 'todo lo demás debe estar denegado');
  ok(Array.isArray(fbj.firestore) && fbj.firestore.length === 1 && fbj.firestore[0].database === 'd360', 'solo debe publicarse la base d360 (nunca la (default) del portal)');
  const cfgTxt = leer('public/firebase-config.js');
  const prueba = /prueba:\s*true/.test(cfgTxt);
  if (prueba) console.log('  ⚠ Modo de prueba ACTIVO en firebase-config.js: el sitio permite usarse sin Google (datos solo en el navegador). Quitarlo antes del lanzamiento.');
  ok(/PRUEBA = !!CFG\.prueba &&/.test(leer('public/sesiones.js')), 'el modo de prueba solo puede activarse si firebase-config.js lo permite');
  ok(!/firebasejs|initializeApp|firestore/.test(leer('public/nube-prueba.js')), 'el modo de prueba no debe conectarse a Firebase');
  ok(fbj.hosting.headers.some((h) => h.source === '**' && h.headers.some((x) => x.key === 'Cache-Control' && x.value === 'no-cache')), 'los scripts deben revalidarse siempre: un sesiones.js nuevo con un nube.js viejo en caché rompe el ingreso');
  ok(/databaseId:\s*'d360'/.test(leer('public/firebase-config.js')), 'la app debe usar la base d360');
  const ses = leer('public/sesiones.js'), nub = leer('public/nube.js');
  ok(/N\.compartir\(act\.id, \{ \.\.\.en\.pub\(\), consultor: yoConsultor\(\), \.\.\.\(encTk \? \{ encuesta: encTk \} : \{\}\) \}/.test(ses), 'solo se publica lo que devuelve en.pub() más quién lo preparó (nombre y foto) y, si existe, el enlace de la encuesta');
  ok(/\^\[A-Za-z0-9_-\]\{32\}\$/.test(ses) && /new Uint8Array\(24\)/.test(nub), 'el token debe ser de 24 bytes al azar (32 caracteres) y validarse al abrir el enlace');
  ok(/clearIndexedDbPersistence/.test(nub), 'al cerrar sesión se borra la copia local de los datos');
  ok(/memoryLocalCache/.test(nub), 'el cliente no debe guardar datos en su equipo');
  const html10 = leer('public/index.html');
  ok(/name="referrer" content="no-referrer"/.test(html10) && /noindex/.test(html10), 'los enlaces con token no deben filtrarse por Referer ni indexarse');
}

seccion('11. Reunión en vivo (el cliente propone, el consultor confirma)');
{
  const raiz2 = path.resolve(path.dirname(file), '..');
  const leer2 = (f) => fs.readFileSync(path.join(raiz2, f), 'utf8').replace(/\r\n/g, '\n');
  const e = new E2(); e.a = { 'LEG-01': 3, 'LEG-01b': 2 }; e.n = { 'LEG-01': 'nota antigua' };
  const st = sandbox.vivoEstado(e, 'GOB-02', 'pregunta');
  ok(st.qid === 'GOB-02' && st.fase === 'pregunta' && st.respuestas['LEG-01'] === 3 && !('LEG-01b' in st.respuestas), 'el estado en vivo lleva la pregunta actual y solo las respuestas de preguntas que aplican');
  ok(!('notas' in st) && !JSON.stringify(st).includes('nota antigua') && st.total === e.ga().length, 'el estado en vivo ya no lleva notas: lo que se escribe va en la pizarra');
  ok(Object.keys(st).sort().join() === 'fase,qid,respuestas,total', 'el estado en vivo no incluye puntajes, niveles ni datos de contacto');
  ok(sandbox.vivoEstado(e, null, 'resultados').qid === null && sandbox.vivoEstado(e, null).fase === 'pausa', 'sin pregunta actual el cliente ve «pausa» o «resultados»');
  const rv = leer2('firestore.d360.rules'), vj = leer2('public/vivo.js'), nb = leer2('public/nube.js'), nbp = leer2('public/nube-prueba.js'), ss2 = leer2('public/sesiones.js');
  ok(/match \/en_vivo\/\{token\}/.test(rv) && /allow list: if false;[\s\S]*allow create: if esConsultor\(\)/.test(rv.slice(rv.indexOf('en_vivo'))), 'en_vivo: no se puede listar y solo el consultor crea');
  ok(/allow delete: if esConsultor\(\);/.test(rv.slice(rv.indexOf('en_vivo'))), 'en_vivo: solo el consultor cierra (borra) la reunión');
  ok(/affectedKeys\(\);\s+return cambios\.hasOnly\(\['propuestas', 'clienteVisto'\]\)/.test(rv), 'el cliente solo puede escribir sus propuestas y la marca de conexión');
  ok(/values\(\)\.hasOnly\(\[0, 1, 2, 3\]\)/.test(rv) && /propuestas\.size\(\) <= 80/.test(rv) && /clienteVisto == request\.time/.test(rv), 'las propuestas deben ser valores 0 a 3, acotadas, y la marca de conexión debe ser la hora del servidor');
  ok(/venceEn > request\.time/.test(rv) && /d\.activo == true/.test(rv), 'el enlace en vivo debe estar activo y vigente');
  ok((rv.match(/if true/g) || []).length === 4, 'solo hay cuatro reglas abiertas: leer un resultado compartido, su pizarra publicada, los documentos de esa pizarra y la ficha de una encuesta');
  ok(/new F\.FieldPath\('propuestas', qid\)/.test(nb) && /vivoCerrar/.test(nb) && /vivoCerrar/.test(nbp) && /storage/.test(nbp), 'el módulo de nube y el de prueba deben tener la reunión en vivo (el de prueba sincroniza entre pestañas)');
  ok(!/\.sc\(|\.ml\(|pintarNivel|puntaje/.test(vj.replace(/\/\*[\s\S]*?\*\//, '')), 'la vista en vivo del cliente no muestra niveles ni puntajes');
  ok(/vivoCliente\(N, P\.get\('v'\)\)/.test(ss2), 'el enlace ?v= debe abrir la vista del cliente en vivo');
  ok(/id="sv"/.test(leer2('public/index.html')) && /src="vivo\.js"/.test(leer2('public/index.html')), 'falta la pantalla o el script de la vista en vivo');
}

seccion('12. Referencias a la ley (popup con el texto oficial, enlace a la BCN y salto a la letra)');
{
  const raiz4 = path.resolve(path.dirname(file), '..');
  const leer4 = (f) => fs.readFileSync(path.join(raiz4, f), 'utf8').replace(/\r\n/g, '\n');
  const wl = {};
  vm.runInNewContext(leer4('public/ley-texto.js'), { window: wl });
  const L = wl.LEY;
  ok(L && L.v === '2026-12-01' && L.n === 141599 && L.n21 === 1209272, 'ley-texto.js debe declarar la versión 2026-12-01 de la Ley 19.628 (idNorma 141599) y la Ley 21.719 (1209272)');
  ok(Array.isArray(L.o) && L.o.length === Object.keys(L.a).length && L.o.every((k) => L.a[k]), 'el orden del articulado (o) debe coincidir con los artículos');
  ok(Object.values(L.a).every((a) => Number.isInteger(a.id) && a.t.length > 3 && a.p.length > 0 && a.p.every((p) => p.length > 0 && !/Biblioteca del Congreso|p[áa]gina \d+ de/.test(p))), 'cada artículo debe tener identificador de la BCN, título y texto limpio (sin encabezados de página)');
  ok(Object.values(L.a).every((a) => !/^Art[ií]culo/i.test(a.p[0])), 'el texto de cada artículo no debe repetir su cabecera');
  // el texto debe ser el oficial: algunos datos ya verificados contra la ley
  const T = (k) => L.a[k].p.join(' ');
  ok(L.a['4'].t === 'Derechos del titular de datos' && /treinta días corridos/.test(T('11')) && /podrá designar un delegado/.test(T('50')), 'el texto de los arts. 4, 11 y 50 no coincide con la ley (6 derechos, 30 días corridos, delegado voluntario)');
  ok(['5.000', '10.000', '20.000'].every((n) => T('35').includes(n + ' unidades tributarias mensuales')), 'el art. 35 debe traer las multas de 5.000, 10.000 y 20.000 UTM');
  ok(L.a['14 ter'].p.filter((p) => /^[a-l]\) /.test(p)).length === 12, 'el art. 14 ter debe traer sus 12 letras (a a l)');

  // detección de citas
  const tk = (t) => sandbox.leyTokens(t).join('|');
  const ls = (t) => sandbox.citasLey(t)[0].items.map((i) => i.a + ':' + i.l.join('')).join(' ');
  ok(tk('Arts. 3 a), 12 y 13') === '3|12|13' && ls('Arts. 3 a), 12 y 13') === '3:a 12: 13:', 'cita con letra y lista: «Arts. 3 a), 12 y 13»');
  ok(tk('Arts. 15 ter, 34-39 y 48-51') === '15 ter|34-39|48-51' && tk('Arts. 14 quáter a 14 sexies') === '14 quáter-14 sexies' && tk('Arts. 16 a 16 sexies') === '16-16 sexies', 'rangos con guion y entre artículos con sufijo');
  ok(tk('Arts. 4 a 11') === '4-11' && tk('Arts. 13 a) y 17 a 19') === '13|17-19' && tk('Arts. 34 a 39') === '34-39', 'los rangos «4 a 11» deben quedar como un solo rango');
  ok(ls('Art. 14 quinquies b) a d)') === '14 quinquies:bcd', 'una cita con rango de letras «b) a d)» debe resaltar b, c y d');
  ok(tk('Buena práctica; sustenta arts. 14 ter, 15 ter y 49') === '14 ter|15 ter|49' && ls('Arts. 27 y 28; 14 ter h)') === '27: 28: 14 ter:h', 'citas con punto y coma y con sufijo latino');
  ok(tk('sin ninguna referencia a la ley, solo el año 2026 y 30 días') === '' && tk('la Ley 21.719 exige') === '', 'un texto sin «art.» no debe generar citas');
  ok(/ data-a="14 ter" data-l="a" /.test(sandbox.refLey('(art. 14 ter a) obliga')) && sandbox.refLey('Arts. 4 a 11').match(/<button/g).length === 2, 'refLey debe generar un botón por artículo');

  // todas las citas reales de la aplicación: cada artículo y cada letra deben existir en el texto oficial, y refLey no debe alterar el texto
  const fuentes = [];
  for (const q of Q) { fuentes.push([q.id + ' ar', q.ar]); fuentes.push([q.id + ' cx', q.cx]); }
  for (const x of CL) fuentes.push([x.ob + ' ar', x.ar]);
  for (const d of D) fuentes.push([d.n + ' (dimensión)', d.a]);
  let nCitas = 0;
  const sinEtq = (h) => h.replace(/<button[^>]*>/g, '').replace(/<\/button>/g, '');
  for (const [donde, texto] of fuentes) {
    for (const cita of sandbox.citasLey(texto)) {
      cita.items.forEach((it, i) => {
        nCitas++;
        ok(L.a[it.a], donde + ': el art. ' + it.a + ' no existe en el texto oficial');
        if (it.rango) ok(L.o.indexOf(cita.items[i - 1].a) >= 0 && L.o.indexOf(cita.items[i - 1].a) <= L.o.indexOf(it.a), donde + ': rango de artículos inválido ' + cita.items[i - 1].a + ' a ' + it.a);
        for (const l of it.l) ok(L.a[it.a] && L.a[it.a].p.some((p) => p.startsWith(l + ') ')), donde + ': el art. ' + it.a + ' no tiene la letra ' + l + ')');
      });
    }
    ok(sinEtq(sandbox.refLey(texto)) === texto, donde + ': refLey alteró el texto');
    ok(!/<button[^>]*>[^<]*<button/.test(sandbox.refLey(texto)), donde + ': botones anidados');
  }
  ok(nCitas > 100, 'se esperaban más de 100 citas a artículos en las preguntas (hay ' + nCitas + ')');
  // toda pregunta cuya referencia nombra un artículo debe tener al menos un botón en «por qué se pregunta esto»
  for (const q of Q) ok(/<button[^>]*class="ref"/.test(sandbox.refLey(q.ar)), q.id + ': su referencia legal «' + q.ar + '» no genera ningún botón');

  // interfaz: diálogo, carga diferida, enlace directo a la BCN y accesibilidad
  const ih = leer4('public/index.html'), lj = leer4('public/ley.js'), aj = leer4('public/app.js'), vj2 = leer4('public/vivo.js'), cs = leer4('public/styles.css');
  ok(/<dialog[^>]*id="dlg-ley"[^>]*aria-labelledby="ley-t"/.test(ih) && /src="ley\.js"/.test(ih), 'falta el diálogo de la ley o su script en index.html');
  ok(!/ley-texto\.js/.test(ih) && /ley-texto\.js/.test(lj), 'el texto de la ley (150 KB) debe cargarse solo al abrir el popup, no con la página');
  ok(/idNorma=\$\{LEY\.n\}&idVersion=\$\{LEY\.v\}&idParte=\$\{a\.id\}/.test(lj), 'el enlace a la BCN debe llevar idNorma, idVersion e idParte (abre el artículo directo)');
  // ── menciones a otros artículos dentro del texto de la ley ──
  {
    const wx = { }; const ctxx = { window: wx, document: { addEventListener() {}, getElementById() {} }, esc: (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) };
    vm.runInNewContext(leer4('public/ley-texto.js'), { window: wx }); ctxx.LEY = wx.LEY;
    vm.runInNewContext(lj, ctxx);
    const en = (t, a) => wx.leyEnlazar(t, a), ks = (h) => [...h.matchAll(/data-k="([^"]+)"/g)].map((m) => m[1]).join('|');
    ok(ks(en('lo dispuesto en los artículos 14 bis y 14 quinquies. Y el artículo 14 septies también', '15 bis')) === '14 bis|14 quinquies|14 septies', 'en el texto de la ley, «los artículos 14 bis y 14 quinquies» y «el artículo 14 septies» son botones que abren cada artículo');
    ok(ks(en('conforme al artículo 1º de la ley N° 18.575', '2')) === '' && ks(en('los artículos 680 y siguientes del Código de Procedimiento Civil', '47')) === '', 'las menciones a artículos de otra norma («de la ley N° …», «del Código …») no se enlazan, porque no son de esta ley');
    ok(ks(en('el artículo anterior y el artículo 999', '28')) === '' && ks(en('el artículo 16, los datos', '16')) === '', 'no se enlaza «el artículo anterior», un artículo que no está en el texto ni el mismo artículo que se está leyendo');
    ok(!/<b>/.test(en('artículo 13, letra d) <b>x</b>', '5')) && /artículo <button[^>]*>13<\/button>, letra d\) &lt;b&gt;x&lt;\/b&gt;/.test(en('artículo 13, letra d) <b>x</b>', '5')), 'el resto del texto se escapa: no se puede colar HTML');
    const todos = Object.keys(wx.LEY.a).flatMap((k) => wx.LEY.a[k].p.map((p) => [k, p]));
    ok(todos.every(([k, p]) => [...en(p, k).matchAll(/data-k="([^"]+)"/g)].every((m) => wx.LEY.a[m[1]])), 'todo enlace del texto de la ley lleva a un artículo que existe');
    ok(/#dlg-ley \.ley-x/.test(lj) && /if \(!ctx\.lista\.includes\(k\)\) \{ ctx\.lista\.push\(k\); chips\(\); \}/.test(lj) && /\.ley-x\{display:inline/.test(cs), 'el botón del texto abre el artículo, queda en la fila de atajos y tiene su estilo');
  }
  // ── explicaciones y ejemplos por artículo (ley-ejemplos.js) ──
  {
    const wx2 = {}; vm.runInNewContext(leer4('public/ley-texto.js'), { window: wx2 }); vm.runInNewContext(leer4('public/ley-ejemplos.js'), { window: wx2 });
    const LL = wx2.LEY, EJ = wx2.LEY_EJ, oi = (k) => LL.o.indexOf(k);
    // artículos que el recuadro puede mostrar: los citados por las preguntas y el semáforo, con sus rangos
    const alc = new Set();
    for (const t of [...Q.flatMap((q) => [q.ar, q.cx, q.ev, q.s]), ...CL.map((c) => c.ar)].filter(Boolean)) for (const tk2 of sandbox.leyTokens(t)) {
      const r = /^(.+)-(.+)$/.exec(tk2);
      if (r) { for (let n = oi(r[1]); n >= 0 && n <= oi(r[2]); n++) alc.add(LL.o[n]); } else if (LL.a[tk2]) alc.add(tk2);
    }
    ok(alc.size > 40, 'el cálculo de artículos alcanzables funciona (' + alc.size + ')');
    ok([...alc].every((k) => EJ[k]), 'todo artículo que el recuadro puede mostrar tiene su explicación y su ejemplo (faltan: ' + [...alc].filter((k) => !EJ[k]).join(', ') + ')');
    ok(Object.keys(EJ).every((k) => LL.a[k]), 'todo ejemplo corresponde a un artículo que existe en el texto de la ley');
    ok(Object.values(EJ).every((x) => typeof x.s === 'string' && x.s.length > 60 && typeof x.e === 'string' && x.e.length > 80 && (x.n === undefined || (typeof x.n === 'string' && x.n.length > 20)) && !/[<>]/.test(x.s + x.e + (x.n || ''))), 'cada ejemplo tiene explicación y caso concreto, sin HTML');
    const T2 = (k) => LL.a[k].p.join(' '), E2 = (k) => EJ[k].s + ' ' + EJ[k].e + ' ' + (EJ[k].n || '');
    // las cifras de los ejemplos deben coincidir con el texto oficial
    ok(/5\.000/.test(E2('35')) && /10\.000/.test(E2('35')) && /20\.000/.test(E2('35')) && /5\.000/.test(T2('35')) && /10\.000/.test(T2('35')) && /20\.000/.test(T2('35')) && /50 %/.test(E2('35')) && /50%/.test(T2('35')) && /2 %/.test(E2('35')) && /4 %/.test(E2('35')) && /2% o 4%/.test(T2('35')), 'art. 35: las multas (5.000, 10.000 y 20.000 UTM), el recargo de 50 % y el 2 % o 4 % coinciden con la ley');
    ok(/30 días corridos/.test(E2('11')) && /30 días hábiles/.test(E2('11')) && /treinta días corridos/.test(T2('11')) && /treinta días hábiles/.test(T2('11')) && /dos días hábiles/.test(E2('8 ter')) && /dos días hábiles/.test(T2('11')), 'arts. 11 y 8 ter: los plazos (30 días corridos, 30 días hábiles, dos días hábiles) coinciden con la ley');
    ok(/30 días hábiles/.test(E2('41')) && /seis meses/.test(E2('41')) && /15 días hábiles/.test(E2('41')) && /treinta días hábiles/.test(T2('41')) && /seis meses/.test(T2('41')) && /quince días hábiles/.test(T2('41')) && /diez días hábiles/.test(T2('41')) && /10 días hábiles/.test(E2('41')) && /tres días hábiles/.test(T2('41')) && /tres días hábiles/.test(E2('41')), 'art. 41: los plazos del reclamo ante la Agencia coinciden con la ley');
    ok(/catorce/.test(T2('16 quáter')) && /14/.test(E2('16 quáter')) && /dieciséis/.test(T2('16 quáter')) && /16 años/.test(E2('16 quáter')), 'art. 16 quáter: las edades (14 y 16 años) coinciden con la ley');
    ok(/cinco años/.test(T2('18')) && /cinco años/.test(T2('39')) && /cinco años/.test(E2('39')) && /siete días hábiles/.test(T2('19')) && /siete días hábiles/.test(E2('19')) && /tres días/.test(T2('19')) && /veinticuatro meses/.test(T2('38')) && /30 días/.test(E2('38')) && /treinta días/.test(T2('38')) && /treinta meses/.test(T2('36')) && /treinta meses/.test(E2('36')), 'arts. 18, 19, 36, 38 y 39: los plazos de los ejemplos coinciden con la ley');
    ok(/seis derechos|acceso, rectificación, supresión, oposición, portabilidad y bloqueo/.test(E2('4')) && /ocho reglas/.test(E2('3')) && LL.a['3'].p.filter((p) => /^[a-h]\) Principio/.test(p)).length === 8, 'art. 3: son ocho principios');
    ok(/abre|ley-ejemplos\.js/.test(lj) && /<details\$\{ejAbierto \? ' open' : ''\}><summary>/.test(lj) && /Explicado con un ejemplo/.test(lj) && /id="ley-ej"/.test(ih) && /\.ley-ej summary/.test(cs) && /no es asesoría legal/.test(lj) && /script\('ley-ejemplos\.js'\)\.catch\(\(\) => \{\}\)/.test(lj), 'el recuadro muestra «Explicado con un ejemplo» (desplegable), avisa que no es asesoría legal y no falla si los ejemplos no cargan');
    ok(!/ley-ejemplos\.js/.test(ih), 'los ejemplos se cargan solo al abrir el recuadro, junto con el texto de la ley');
  }
  ok((lj.match(/target="_blank"/g) || []).length === (lj.match(/rel="noopener noreferrer"/g) || []).length, 'todo enlace externo debe llevar rel="noopener noreferrer"');
  ok(/showModal\(\)/.test(lj) && !/\beval\(|document\.write\(/.test(lj), 'el diálogo debe ser modal y no usar eval/document.write');
  ok(/refLey\(q\.ar,leyRel\(q\)\)[\s\S]*refLey\(q\.cx,leyRel\(q\)\)/.test(aj) && /refLey\(q\.ar, leyRel\(q\)\)[\s\S]*refLey\(q\.cx, leyRel\(q\)\)/.test(vj2), 'la referencia y la explicación legal deben ser clicables en el panel del consultor y en el del cliente');
  ok(/@media print\{\.ref\{[^}]*text-decoration:none/.test(cs), 'en el PDF las referencias deben verse como texto normal');
  ok(!/<button[^>]*class="ref"/.test(leer4('public/app.js').split('function refLey')[0].replace(/'<button type="button" class="ref"/g, '')), 'no debe haber botones .ref escritos a mano');
}

seccion('13. ISO/IEC 25010: usabilidad (navegación, operabilidad) y adaptabilidad (multidispositivo)');
{
  const raiz5 = path.resolve(path.dirname(file), '..');
  const leer5 = (f) => fs.readFileSync(path.join(raiz5, f), 'utf8').replace(/\r\n/g, '\n');
  const ih = leer5('public/index.html'), cs = leer5('public/styles.css'), aj = leer5('public/app.js');
  // ── Adaptabilidad ──
  const vp = (ih.match(/<meta name="viewport" content="([^"]*)"/) || [])[1] || '';
  ok(/width=device-width/.test(vp) && /initial-scale=1/.test(vp), 'falta el viewport responsivo');
  ok(!/maximum-scale|user-scalable\s*=\s*(no|0)/i.test(vp), 'el viewport no debe impedir el zoom del usuario (WCAG 1.4.4)');
  ok(/viewport-fit=cover/.test(vp) && /env\(safe-area-inset-left/.test(cs) && /env\(safe-area-inset-bottom/.test(cs), 'debe respetar las áreas seguras (muesca, barra de gestos)');
  const mq = [...cs.matchAll(/@media\s*([^{]+)\{/g)].map((m) => m[1].replace(/\s+/g, ' ').trim());
  const tiene = (re) => mq.some((q) => re.test(q));
  ok(tiene(/max-width:\s*380px/) && tiene(/max-width:\s*640px/), 'faltan los puntos de quiebre de teléfono (380 y 640 px)');
  ok(tiene(/min-width:\s*641px\) and \(max-width:\s*1024px/), 'falta el punto de quiebre de tableta (641–1024 px)');
  ok(tiene(/max-height:\s*500px\) and \(orientation:\s*landscape/), 'falta la regla para teléfono en horizontal (poca altura)');
  ok(tiene(/prefers-reduced-motion/) && tiene(/prefers-color-scheme:\s*dark/) && tiene(/forced-colors/) && tiene(/^print/), 'faltan preferencias del usuario: movimiento reducido, tema oscuro, alto contraste forzado o impresión');
  ok(/min-height:100dvh/.test(cs), 'la altura mínima debe usar dvh (barra de direcciones del móvil)');
  ok(/button,a,label\.opt,input,select,summary,\[role=tab\]\{touch-action:manipulation\}/.test(cs), 'los controles táctiles deben usar touch-action: manipulation');
  ok(/\.tb\{flex-wrap:wrap;overflow-x:visible\}/.test(cs), 'en el teléfono todas las pestañas de resultados deben verse (sin scroll horizontal oculto)');
  ok(!/(^|[^-])width:\s*\d{4,}px/.test(cs.replace(/@media[^{]+\{/g, '')), 'no deben quedar anchos fijos de 1000 px o más');
  // ── Usabilidad: tamaño de los objetivos táctiles (≥ 44 px) ──
  const alto = (clase) => {
    let mejor = 0;
    for (const m of cs.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!new RegExp('(^|[\\s,])' + clase.replace('.', '\\.') + '(?![\\w-])').test(m[1])) continue;
      for (const d of m[2].matchAll(/(?:^|;)\s*(?:min-)?height:\s*(\d+)px/g)) mejor = Math.max(mejor, +d[1]);
    }
    return mejor;
  };
  for (const cl of ['.opt-i', '.pb-x', '.lb-btn', '.btn-go', '.bq', '.be', '.bc', '.tbtn', '.dlg-x', '.ley-chip', '.theme-btn']) ok(alto(cl) >= 44, 'el control ' + cl + ' mide menos de 44 px de alto (' + alto(cl) + ' px)');
  // ── Usabilidad: navegación ──
  ok(/<nav class="qn" aria-label="Navegación entre preguntas">/.test(aj) && /\.qn\{display:block;position:sticky;bottom:0/.test(cs), 'la barra Atrás/Siguiente debe quedar fija al pie (sticky) y ser una región <nav>');
  ok(/\.qn:has\(#bnx:disabled\) \.qn-h\{display:block\}/.test(cs) && /Elija una respuesta para continuar/.test(aj), 'si «Siguiente» está desactivado debe decir por qué');
  ok(/<nav class="pp-act" aria-label="Herramientas de la sesión">/.test(ih), 'los accesos del panel (índice, sesiones, en vivo) deben ser una región <nav>');
  ok(/html\{scroll-padding-top:\d+px;scroll-padding-bottom:\d+px\}/.test(cs), 'la cabecera y la barra fijas no deben tapar el elemento enfocado (scroll-padding)');
  ok(/lang="es"/.test(ih) && /class="skip" href="#main"/.test(ih) && /<main[^>]*id="main"/.test(ih), 'faltan el idioma, el enlace «Saltar al contenido» o el <main>');
  for (const id of ['s0', 'sd', 'se', 's1', 's2', 'sv', 's3']) {
    const i = ih.indexOf('id="' + id + '" class="screen'), j = ih.indexOf('class="screen', i + 10);
    ok(i > 0 && /<h1[ >]/.test(ih.slice(i, j > 0 ? j : undefined)), 'la pantalla ' + id + ' debe tener un <h1> (estructura de encabezados)');
  }
  ok(/prev\.closest&&prev\.closest\('\.screen'\)[\s\S]*h\.focus\(\{preventScroll:true\}\)/.test(aj), 'al cambiar de pantalla el foco debe pasar al encabezado de la nueva (no perderse)');
  ok(!/tabindex="[1-9]/.test(ih + aj), 'no debe haber tabindex positivo (rompe el orden de tabulación)');
  ok(/@keyframes/.test(cs) && /\.sr-only\{/.test(cs) && /:focus-visible/.test(cs), 'faltan estilos de foco visible o de texto solo para lector de pantalla');
}

seccion('14. Pizarra compartida (comentarios con autor e imágenes)');
{
  const raiz6 = path.resolve(path.dirname(file), '..');
  const leer6 = (f) => fs.readFileSync(path.join(raiz6, f), 'utf8').replace(/\r\n/g, '\n');
  const sb = sandbox;
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(200);
  const base = { id: 'abcdefghijKLMNOPQR12', autor: 'Marcela Soto', rol: 'cliente', qid: 'GOB-05', texto: 'Hola', imgs: [], creadoEn: 1700000000000 };
  // validación de un comentario
  ok(sb.pzValidar(base) === '' && sb.pzValidar({ ...base, texto: '', imgs: [img] }) === '', 'un comentario con texto, o solo con imagen, es válido');
  ok(sb.pzValidar({ ...base, texto: '  ' }) !== '' && sb.pzValidar({ ...base, autor: '' }) !== '', 'un comentario vacío o sin autor no es válido');
  ok(sb.pzValidar({ ...base, texto: 'x'.repeat(2001) }) !== '' && sb.pzValidar({ ...base, texto: 'x'.repeat(2000) }) === '', 'el texto admite hasta 2000 caracteres');
  ok(sb.pzValidar({ ...base, imgs: [img, img, img, img] }) !== '' && sb.pzValidar({ ...base, imgs: [img, img, img] }) === '', 'hasta 3 imágenes por comentario');
  ok(sb.pzValidar({ ...base, imgs: ['javascript:alert(1)'] }) !== '' && sb.pzValidar({ ...base, imgs: ['data:image/svg+xml;base64,AAAA'] }) !== '' && sb.pzValidar({ ...base, imgs: ['data:image/jpeg;base64,' + 'A'.repeat(240000)] }) !== '', 'solo se aceptan JPEG en data URL y de hasta 240.000 caracteres');
  // dibujo: todo lo que escribe una persona debe ir escapado
  const mal = { ...base, id: 'a"b', autor: '<img src=x onerror=alert(1)>', cargo: '<b>Jefe</b>', texto: '<script>alert(1)</script> & "comillas"', imgs: [img, 'javascript:alert(1)', 'data:text/html;base64,AAAA'] };
  const html = sb.pzTarjeta(mal, { borrar: true });
  ok(!/<script|<img src=x|<b>Jefe/.test(html) && /&lt;script&gt;/.test(html) && /&lt;img src=x onerror/.test(html), 'el texto, el autor y el cargo de un comentario se escapan (sin HTML ni scripts)');
  ok((html.match(/<img src="/g) || []).length === 1 && !/javascript:|text\/html/.test(html), 'solo se dibujan las imágenes JPEG válidas; una URL javascript: o text/html se descarta');
  ok(/data-e="a&quot;b"/.test(html) && !/data-e="a"b"/.test(html), 'el id del comentario no puede romper el atributo HTML');
  ok(/pz-del/.test(html) && !/pz-del/.test(sb.pzTarjeta(base)), 'el botón Eliminar solo aparece cuando se pide (consultor)');
  ok(/Consultor/.test(sb.pzTarjeta({ ...base, rol: 'consultor' })) && /Cliente/.test(html), 'cada comentario muestra si lo escribió el consultor o el cliente');
  ok(sb.pzIniciales('Marcela Soto') === 'MS' && sb.pzIniciales('Ana') === 'A' && sb.pzIniciales('') === '?', 'iniciales del avatar');
  ok(sb.pzCuando(Date.now()) === 'ahora' && /hace 5 min/.test(sb.pzCuando(Date.now() - 5 * 60000)) && /hace 3 h/.test(sb.pzCuando(Date.now() - 3 * 3600000)), 'tiempo relativo');
  // agrupar por pregunta en el orden del cuestionario
  const g = sb.pzAgrupar([{ ...base, qid: Q[5].id }, { ...base, qid: 'general' }, { ...base, qid: Q[1].id }, { ...base, qid: Q[5].id }]);
  ok(g.map((x) => x.qid).join() === ['general', Q[1].id, Q[5].id].join() && g[2].items.length === 2, 'la pizarra general va primero y luego cada pregunta en el orden del cuestionario');
  ok(/Pizarra general/.test(sb.pzHtml([{ ...base, qid: 'general' }])) && sb.pzHtml([]) === '', 'pzHtml agrupa y no dibuja nada si no hay comentarios');

  // reglas de seguridad (la prueba de comportamiento está en scripts/probar-reglas.mjs)
  const rv = leer6('firestore.d360.rules');
  ok(/match \/sesiones\/\{id\} \{[\s\S]*?match \/pizarra\/\{eid\} \{\s+allow read, write: if esConsultor\(\);/.test(rv), 'sesiones/{id}/pizarra: solo consultores');
  ok(/match \/en_vivo\/\{token\} \{[\s\S]*?match \/pizarra\/\{eid\} \{[\s\S]*?allow update: if false;[\s\S]*?allow delete: if esConsultor\(\);/.test(rv), 'en_vivo/{token}/pizarra: los comentarios no se editan y solo el consultor borra');
  ok(/rol == 'consultor'\s+&& request\.resource\.data\.email == request\.auth\.token\.email/.test(rv) && /rol == 'cliente'\s+&& !\('email' in request\.resource\.data\)\s+&& enlaceVigente\(\)/.test(rv), 'un cliente solo puede comentar como cliente (sin email) y con el enlace vigente; el consultor, con su propio correo');
  ok(/d\.texto\.size\(\) <= 2000/.test(rv) && /l\.size\(\) <= 3/.test(rv) && /s\.size\(\) <= 240000/.test(rv) && /d\.autor\.size\(\) <= 60/.test(rv) && /esIdPz/.test(rv), 'las reglas limitan texto, imágenes, nombre e id');
  ok(/match \/compartidos\/\{token\} \{[\s\S]*?match \/pizarra\/\{eid\} \{\s+allow get, list: if true;\s+allow create, update, delete: if esConsultor\(\) && esIdPz\(eid\);/.test(rv), 'compartidos/{token}/pizarra: lectura por enlace y escritura solo del consultor');
  ok(fs.existsSync(path.join(raiz6, 'scripts/probar-reglas.mjs')), 'falta scripts/probar-reglas.mjs (prueba de comportamiento de las reglas)');

  // la capa de nube real y la de prueba deben tener las mismas funciones de pizarra
  const exp = (t) => [...t.matchAll(/export (?:async function |const )(pz\w+)/g)].map((m) => m[1]).sort().join();
  const nb = leer6('public/nube.js'), nbp = leer6('public/nube-prueba.js');
  ok(exp(nb) === exp(nbp) && exp(nb).split(',').length >= 11, 'nube.js y nube-prueba.js deben exportar las mismas funciones pz* (hoy: ' + exp(nb) + ' / ' + exp(nbp) + ')');
  ok(/F\.writeBatch/.test(nb) && /F\.serverTimestamp\(\)/.test(nb.slice(nb.indexOf('pzGuardar'))), 'el comentario del consultor se escribe en la sesión y en la reunión en vivo en una sola operación, con la hora del servidor');

  // pantalla e integración
  const ih = leer6('public/index.html'), pj = leer6('public/pizarra.js'), ss3 = leer6('public/sesiones.js'), vj3 = leer6('public/vivo.js'), aj3 = leer6('public/app.js');
  ok(/id="dlg-pz"/.test(ih) && /id="dlg-img"/.test(ih) && /id="dlg-nombre"/.test(ih) && /id="bpz"/.test(ih), 'faltan los diálogos o el botón de la pizarra en index.html');
  ok(ih.indexOf('src="pizarra.js"') > ih.indexOf('src="app.js"') && ih.indexOf('src="pizarra.js"') < ih.indexOf('src="sesiones.js"'), 'pizarra.js debe cargarse después de app.js y antes de sesiones.js');
  ok(/pzMontar\('pz-slot',q\.id\)/.test(aj3) && /pzMontar\('pz-slot', q\.id\)/.test(vj3) && /id="pz-slot"/.test(aj3) && /id="pz-slot"/.test(vj3), 'la pregunta del consultor y la del cliente deben montar la pizarra');
  ok(/typeof en !== 'undefined' && en\.viv/.test(pj) && !/window\.en\b/.test(pj), '`en` no es propiedad de window: debe usarse typeof en');
  ok(/d\.length <= 200000/.test(pj) && /image\/jpeg/.test(pj), 'las imágenes se reducen a JPEG de hasta 200.000 caracteres antes de enviarse');
  ok(/PZ\.sincronizarVivo\(\)[\s\S]{0,80}pzVivoLimpiar[\s\S]{0,200}vivoCerrar/.test(ss3), 'al terminar la reunión se copia a la sesión lo que escribieron los clientes antes de borrar la pizarra en vivo');
  ok(/pzPublicar\(tk, PZ\.entries, act\.id\)/.test(ss3) && /pzBorrarCompartido/.test(ss3) && /pzLeerCompartido\(tk\)/.test(ss3), 'publicar sube la pizarra, revocar la retira y el cliente la lee en sus resultados');
  ok(/PZ\.cliente\(N, tk\);/.test(vj3) && /PZ\.pedirPersona\(\)\.then\(\(\) => \{ barra\(\); quien\(\); latir\(\); \}\)/.test(vj3) && /onsubmit|f\.onsubmit/.test(pj) && /oncancel/.test(pj), 'el cliente debe escribir su nombre antes de comentar');
  ok(!/innerHTML\s*=[^;]*\be\.(texto|autor|cargo)\b/.test(pj), 'pizarra.js no debe insertar texto de un comentario sin escapar');
  ok(/@media print\{[^}]*\.pz-slot/.test(leer6('public/styles.css')), 'en el PDF no deben salir el formulario ni los botones de la pizarra');
}

seccion('15. Usuario conectado en la barra superior (foto de Google, nombre y rol)');
{
  const raiz7 = path.resolve(path.dirname(file), '..');
  const leer7 = (f) => fs.readFileSync(path.join(raiz7, f), 'utf8').replace(/\r\n/g, '\n');
  const sb = sandbox, G = 'https://lh3.googleusercontent.com/a/ACg8ocKexample=s96-c';
  ok(sb.avFoto(G) === G && sb.avFoto('https://lh3.googleusercontent.com/a-/AOh14Gx') !== '', 'se acepta una foto https de googleusercontent.com');
  ok(['http://lh3.googleusercontent.com/a', 'https://evil.example.com/p.png', 'https://googleusercontent.com.evil.example/a', 'https://googleusercontent.com/a', 'javascript:alert(1)', 'data:image/png;base64,AAAA', 'https://lh3.googleusercontent.com/a"onerror="x', "https://lh3.googleusercontent.com/a'b", 'https://lh3.googleusercontent.com/a b', 'https://lh3.googleusercontent.com/' + 'a'.repeat(400), '', null, 5].every((f) => sb.avFoto(f) === ''), 'se rechazan fotos http, de otros dominios, con comillas o espacios, demasiado largas o que no son texto');
  const h = sb.personaHtml({ nombre: '<img src=x onerror=alert(1)> Ana', foto: G, rol: 'Consultor', sub: 'a@b.cl' });
  ok(!/<img src=x/.test(h) && /&lt;img src=x/.test(h) && /referrerpolicy="no-referrer"/.test(h) && h.includes(G), 'el nombre se escapa y la foto se pide sin enviar la dirección de esta página');
  ok(!/<img /.test(sb.personaHtml({ nombre: 'Ana Pérez', foto: 'https://evil.example.com/p.png' })) && /<b>AP<\/b>/.test(sb.personaHtml({ nombre: 'Ana Pérez' })), 'sin foto válida se muestran las iniciales');
  ok(/<em>Conduce<\/em> Carlos/.test(sb.personaHtml({ nombre: 'Carlos', etq: 'Conduce' })), 'la persona puede llevar una etiqueta («Conduce», «Preparado por»)');
  const ih = leer7('public/index.html'), cs = leer7('public/styles.css'), ss4 = leer7('public/sesiones.js'), vj4 = leer7('public/vivo.js'), rv = leer7('firestore.d360.rules'), nb = leer7('public/nube.js'), pj = leer7('public/pizarra.js');
  ok(/id="uchip"[^>]*role="group"/.test(ih) && /id="upers"/.test(ih) && /id="uout"/.test(ih), 'la barra superior debe tener el bloque de usuario (uchip, upers, uout)');
  ok(!/\.cliente \.uchip/.test(cs) && !/\.uemail/.test(cs), 'la barra del usuario no debe ocultarse para el cliente ni dejar el correo oculto en pantallas medianas');
  ok(/\.upn\{position:absolute;width:1px/.test(cs), 'en el teléfono se ve la foto y el nombre queda para lectores de pantalla');
  ok(/photoURL/.test(nb), 'nube.js debe entregar la foto de la cuenta de Google');
  ok(/usuarioBarra\(\{ yo: \{ nombre: user\.nombre \|\| user\.email, foto: user\.foto, rol: 'Consultor'/.test(ss4) && /usuarioBarra\(null\)/.test(ss4), 'el consultor ve su foto, nombre, rol y correo en la barra');
  ok(/consultor: yoConsultor\(\)/.test(ss4) && /avFoto\(user\.foto\)/.test(ss4), 'la reunión en vivo y los resultados publicados llevan el nombre y la foto de quien los conduce');
  ok(/conduce = d\.consultor/.test(vj4) && /usuarioBarra\(\{ con:/.test(vj4) && /etq: 'Conduce'/.test(vj4) && /pzPersonaCambio = \(\) => \{ barra\(\); quien\(\)/.test(vj4), 'el cliente ve en la barra quién conduce la reunión y su propio nombre');
  ok(/etq: 'Preparado por'/.test(ss4), 'en los resultados el cliente ve quién los preparó');
  ok(/function fotoOk\(f\)[\s\S]{0,200}googleusercontent/.test(rv) && /function consultorOk/.test(rv) && /d\.rol == 'consultor' && fotoOk\(d\.foto\)/.test(rv), 'las reglas solo admiten fotos de googleusercontent.com y solo en comentarios del consultor');
  ok(/foto: avFoto\(u\.foto\) \|\| undefined/.test(pj), 'los comentarios del consultor llevan su foto (validada)');
  ok(/@media print\{\.uchip\{display:none!important\}\}/.test(cs), 'en el PDF no sale la barra de usuario');
}

seccion('16. Metodología y ponderación sectorial: la explicación coincide con el cálculo real');
{
  const raiz8 = path.resolve(path.dirname(file), '..');
  const leer8 = (f) => fs.readFileSync(path.join(raiz8, f), 'utf8').replace(/\r\n/g, '\n');
  const sb = sandbox;
  const armar = (perfil, f) => { const e = new E2(); e.p = perfil; Q.filter((q) => !q.iS).forEach((q, i) => { e.a[q.id] = f(q, i); }); return e; };
  const mixto = (q, i) => (i * 7 + 1) % 4;
  const ih = leer8('public/index.html'), codigo = leer8('public/app.js'), cs = leer8('public/styles.css');

  // ── 1) integridad de la tabla de rubros ──
  const sel = ih.match(/id="f2"[\s\S]*?<\/select>/)[0];
  const opciones = [...sel.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)/g)].map((m) => [m[1], m[2].trim()]).filter(([v]) => v && v !== 'otro');
  ok(opciones.length === Object.keys(SEC).length && opciones.every(([v, n]) => SEC[v] && SEC_N[v] === n) && Object.keys(SEC).every((k) => opciones.some(([v]) => v === k)), 'cada rubro del formulario (menos «Otro») tiene su fila en la tabla de exposición, con el mismo nombre');
  ok(Object.values(SEC).every((n) => SEC_F.every((f) => [0, 1, 2].includes(n[f.id])) && Object.keys(n).length === SEC_F.length), 'cada rubro tiene un nivel 0, 1 o 2 en cada uno de los factores');
  ok(D.every((d) => (SEC_DIM[d.id] || []).length > 0 && SEC_DIM[d.id].every((f) => SEC_F.some((x) => x.id === f))), 'cada dimensión está vinculada a al menos un factor válido');
  ok(Object.keys(SEC).every((k) => SEC_F.every((f) => (SEC[k][f.id] > 0) === !!(SEC_J[k] && SEC_J[k][f.id]))), 'cada nivel medio o alto de un rubro tiene su justificación escrita (y no hay justificaciones de niveles bajos)');
  ok(SEC_F.every((f) => /^Arts?\. /.test(f.ar) && f.n && f.d), 'cada factor indica su base legal');
  ok(SEC_K > 0 && SEC_K <= 0.3 && /^\d+\.\d+$/.test(SEC_V), 'el ajuste máximo es de hasta +30% y la metodología tiene versión');
  // los artículos citados existen en el texto oficial
  const wl = {}; vm.runInNewContext(leer8('public/ley-texto.js'), { window: wl });
  ok(SEC_F.every((f) => sb.citasLey(f.ar).every((c) => c.items.every((it) => wl.LEY.a[it.a]))), 'los artículos de cada factor existen en el texto oficial de la ley');

  // ── 2) el ajuste: acotado y sin efecto para «Otro» o sin rubro ──
  const mult = (r) => sb.secMult(r);
  ok(Object.keys(SEC).every((k) => D.every((d) => { const x = mult(k)[d.id]; return x >= 1 && x <= 1 + SEC_K + 1e-9; })), 'el ajuste de cada dimensión va de 1,00 a 1,25 para todos los rubros');
  ok(['otro', '', undefined, 'inexistente'].every((r) => D.every((d) => mult(r)[d.id] === 1)), '«Otro», sin rubro o un rubro desconocido no llevan ajuste (todo × 1,00)');
  ok(Math.abs(mult('fintech').terceros - 1.25) < 1e-9 && Math.abs(mult('salud').cumplimiento - 1.125) < 1e-9 && Math.abs(mult('alimentos').gobernanza - 1.125) < 1e-9 && mult('alimentos').seguridad === 1.0625, 'ejemplos calculados a mano: fintech·terceros 1,25; salud·cumplimiento 1,125; alimentos·gobernanza 1,125 y seguridad 1,0625');

  // ── 3) el puntaje coincide con una recomputación independiente de la fórmula ──
  const indep = (e) => {
    const lista = e.ga(); let num = 0, den = 0, numB = 0, denB = 0; const ms = mult((e.p || {}).sector), mt = sb.tamMult((e.p || {})['tamaño']), m = {}; for (const d of D) m[d.id] = ms[d.id] * mt[d.id];
    for (const d of D) {
      const qs = lista.filter((q) => q.dm === d.id && e.a[q.id] !== undefined);
      const pt = Math.round(qs.reduce((t2, q) => t2 + e.a[q.id] * (q.w || 1), 0) / (qs.reduce((t2, q) => t2 + 3 * (q.w || 1), 0) || 1) * 100) * (qs.length ? 1 : 0);
      num += pt * d.w * m[d.id]; den += 100 * d.w * m[d.id]; numB += pt * d.w; denB += 100 * d.w;
    }
    return [Math.round(num / den * 100), Math.round(numB / denB * 100)];
  };
  const sectores = [...Object.keys(SEC), 'otro', ''];
  ok(sectores.every((r) => { const e = armar({ sector: r }, mixto), [g, gb] = indep(e), x = e.sc(); return x.g === g && x.gb === gb; }), 'el puntaje global y el puntaje sin ajuste del motor coinciden con la fórmula recalculada de forma independiente, para todos los rubros');
  ok(armar({ sector: 'otro' }, mixto).sc().g === armar({ sector: 'otro' }, mixto).sc().gb && armar({}, mixto).sc().g === armar({}, mixto).sc().gb, 'sin ajuste, el puntaje oficial es igual al base');
  ok(sectores.every((r) => armar({ sector: r }, () => 3).sc().g === 100 && armar({ sector: r }, () => 0).sc().g === 0), 'todo en 3 vale 100 y todo en 0 vale 0 en cualquier rubro');
  // el efecto va en la dirección que dice el texto: una brecha donde el rubro está más expuesto resta más
  const debilEn = (dim) => (q) => (q.dm === dim ? 0 : 3);
  ok(armar({ sector: 'fintech' }, debilEn('terceros')).sc().g < armar({ sector: 'otro' }, debilEn('terceros')).sc().g && armar({ sector: 'fintech' }, debilEn('cumplimiento')).sc().g > armar({ sector: 'otro' }, debilEn('cumplimiento')).sc().g, 'en fintech, una brecha en terceros (muy expuesta) baja el puntaje y una en cumplimiento normativo (la menos expuesta) lo sube respecto de sin ajuste');
  // lo que NO cambia con el rubro
  const e1 = armar({ sector: 'salud', 'tamaño': 'micro' }, mixto), e2 = armar({ sector: 'fintech', 'tamaño': 'grande' }, mixto);
  const sinGlobal = (e) => JSON.stringify([e.sc().d, e.fl(), e.cl2(), e.pl().map((p) => [p.d.id, p.s, p.rk]), e.ga().map((q) => q.id)]);
  ok(sinGlobal(e1) === sinGlobal(e2), 'con las mismas respuestas, el puntaje de cada dimensión, las banderas, el semáforo, el plan y las preguntas son idénticos para cualquier rubro (el rubro solo cambia el peso en el puntaje global)');
  ok(/secMult\(p\.sector\)/.test(codigo) && /tamMult\(p\['tamaño'\]\)/.test(codigo), 'el motor usa el rubro y el tamaño');

  // ── 4) las cifras de la tabla son las del motor ──
  const m = sb.metDatos(e1), sc = e1.sc();
  ok(m.filas.length === D.length && m.filas.every((f) => f.pt === sc.d[f.d.id] && Math.abs(f.w - f.d.w * mult('salud')[f.d.id]) < 1e-9), 'la tabla usa los puntajes de cada dimensión y los pesos aplicados reales');
  ok(m.filas.every((f) => f.mx === 0 || Math.round(f.sm / f.mx * 100) === f.pt), 'puntaje de la dimensión = Σ(valor×peso) ÷ Σ(3×peso) × 100 (redondeado)');
  ok(Math.abs(m.filas.reduce((t2, f) => t2 + f.ap, 0) - sc.g) <= 0.5, 'los aportes de las dimensiones suman el puntaje global (±0,5 por el redondeo): ' + m.filas.reduce((t2, f) => t2 + f.ap, 0).toFixed(2) + ' vs ' + sc.g);
  const e0 = new E2(); const m0 = sb.metDatos(e0);
  ok(m0.sc.g === 0 && m0.filas.every((f) => f.rs === 0 && f.pt === 0 && f.ap === 0), 'sin respuestas todo vale 0 (una dimensión sin respuestas cuenta como 0%)');

  // ── 5) lo que dice el texto coincide con los datos y el motor ──
  const gid = sb.document.getElementById; sb.document.getElementById = () => ({ ...el(), options: [] });
  const html = sb.metHtml(e1), htmlOtro = sb.metHtml(armar({ sector: 'otro' }, mixto)), htmlVacio = sb.metHtml(e0);
  sb.document.getElementById = gid;
  ok(new RegExp('versión ' + SEC_V.replace('.', '\\.')).test(html) && /ponderación por exposición sectorial/.test(html) && /No cambia ninguna respuesta ni el puntaje de cada dimensión/.test(html), 'el texto presenta la ponderación sectorial con su versión y aclara qué no cambia');
  ok(new RegExp('Su sesión: ' + SEC_N.salud.replace(/[/]/g, '\\/')).test(html) && /sin ajustes: \d+%/.test(html) && new RegExp('solo con el ajuste sectorial: ' + sc.gs + '%').test(html) && new RegExp('sin ajustes: ' + sc.gb + '%').test(html), 'la sesión muestra el puntaje sin ajustes y con el ajuste sectorial (los reales)');
  ok(/El rubro «Otro» no lleva ajuste sectorial/.test(htmlOtro) && /no tiene rubro con ajuste sectorial/.test(htmlVacio), 'para «Otro» o sin rubro el texto dice que no hay ajuste sectorial');
  ok(Object.keys(SEC).every((k) => html.includes(SEC_N[k])) && SEC_F.every((f) => html.includes(f.n)), 'el texto muestra la tabla completa de rubros y factores');
  ok(/data-a="14 septies"/.test(html) && /data-a="8 bis"/.test(html) && /data-a="16 quáter"/.test(html), 'los artículos citados abren el texto de la ley');
  ok(/artículo sexto transitorio/.test(html) && !/todavía no entra en el cálculo/.test(html) && /sujetos a revisión/.test(html), 'el texto aclara el alcance: los niveles están sujetos a revisión y ya no dice que el tamaño no entra');
  const ws = Q.map((q) => q.w);
  ok(Math.min(...ws) === 0.8 && Math.max(...ws) === 1.3 && /de 0,8 a 1,3/.test(html), 'los pesos de las preguntas van de 0,8 a 1,3 (como dice el texto)');
  ok([[20, 0], [21, 1], [40, 1], [41, 2], [60, 2], [61, 3], [80, 3], [81, 4], [100, 4]].every(([p, n]) => e0.ml(p).n === n) && /0 a 20/.test(html) && /21 a 40/.test(html) && /41 a 60/.test(html) && /61 a 80/.test(html) && /81 a 100/.test(html), 'los rangos de los niveles del texto son los del motor');
  ok(/if\(s>=80\)continue;let rk='MEDIO',rc='rme';if\(s<=30\)\{rk='CRÍTICO'/.test(codigo) && /else if\(s<=55\)\{rk='ALTO'/.test(codigo) && /hasta 30%/.test(html) && /hasta 55%/.test(html) && /por debajo de 80%/.test(html), 'los umbrales del plan de acción del texto (80, 30 y 55) son los del motor');
  ok(new Set(CL.map((c2) => c2.tV)).size === 1 && new Set(CL.map((c2) => c2.tY)).size === 1 && new RegExp(CL[0].tV + ' o más es <em>Cumple').test(html) && new RegExp(CL[0].tY + ' o más es <em>Parcial').test(html), 'los umbrales del semáforo del texto son los de las obligaciones');
  ok(Q.filter((q) => q.cd).every((q) => q.cd.lt === 2) && /menor a 2/.test(html), 'el umbral de las preguntas de profundización del texto es el de los datos');
  ok(new RegExp(Q.filter((q) => !q.iS).length + ' preguntas base').test(html) && new RegExp('más ' + Q.filter((q) => q.iS).length + ' de profundización').test(html), 'el texto cuenta bien las preguntas base y de profundización');
  ok(/Σ \(valor × peso\)/.test(html) && /Σ \(puntaje de la dimensión × peso aplicado\)/.test(html) && /Peso aplicado = peso base de la dimensión × ajuste sectorial × ajuste por tamaño/.test(html) && /Ajuste de la dimensión = 1 \+ 0,25/.test(html), 'las fórmulas del texto (dimensión, global y ajuste) coinciden con las del motor');
  // ── 6) pantalla ──
  const nota = sb.secNota(e1);
  ok(/Incluye la ponderación sectorial de «Salud \/ Clínicas» \(v1\.0\)/.test(nota) && new RegExp('Sin ajuste: ' + e1.sc().gb + '%').test(nota) && sb.secNota(armar({ sector: 'otro' }, mixto)) === '' && sb.secNota(e0) === '', 'el encabezado de resultados avisa del ajuste y muestra el puntaje sin ajuste (nada si no hay ajuste)');
  ok(/\$\{secNota\(en\)\}/.test(codigo), 'la nota del ajuste está en el encabezado de los resultados');
  ok(/\['t7','calculator','Método',''\]/.test(codigo) && /id="t7"/.test(codigo), 'la pestaña «Método» está en los resultados');
  ok(/id="dlg-met"/.test(ih) && !/id="bmet"/.test(ih) && /function metDlg\(\)/.test(codigo) && /id: 'met'[^\n]*off: \(\) => pantalla\(\) !== 's3'/.test(fs.readFileSync(path.join(path.dirname(file), '..', 'public/lateral.js'), 'utf8')), 'el puntaje y su cálculo se ven solo al final: «Cómo se calcula» ya no está en la pantalla de preguntas y el menú lo habilita solo en los resultados');
  ok(/@media print\{#t6,#t7,#t8,#t9,#bmet\{display:none!important\}\}/.test(cs), 'la metodología y la pizarra no salen en el PDF del informe técnico (los comentarios van solo en el acta)');
}

seccion('17. Documentos adjuntos (PDF, Word, Excel…) y pegado');
{
  const raiz9 = path.resolve(path.dirname(file), '..');
  const leer9 = (f) => fs.readFileSync(path.join(raiz9, f), 'utf8').replace(/\r\n/g, '\n');
  const sb = sandbox;
  const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31], PK = [0x50, 0x4b, 0x03, 0x04], OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1], EXE = [0x4d, 0x5a, 0x90, 0x00], TXT = [0x48, 0x6f, 0x6c, 0x61];
  // tipo y contenido deben corresponderse
  ok(sb.pzTipoAdj('Politica.pdf', PDF) === '' && sb.pzTipoAdj('INFORME.PDF', PDF) === '', 'un PDF con firma %PDF se acepta (también en mayúsculas)');
  ok(['a.docx', 'b.xlsx', 'c.pptx', 'd.odt', 'e.ods', 'f.odp', 'g.zip'].every((n) => sb.pzTipoAdj(n, PK) === '') && ['a.doc', 'b.xls', 'c.ppt'].every((n) => sb.pzTipoAdj(n, OLE) === ''), 'Word, Excel y PowerPoint (nuevos y antiguos), OpenOffice y ZIP se aceptan con su firma');
  ok(sb.pzTipoAdj('datos.csv', TXT) === '' && sb.pzTipoAdj('nota.txt', TXT) === '' && sb.pzTipoAdj('a.rtf', [0x7b, 0x5c, 0x72, 0x74, 0x66]) === '', 'CSV, texto y RTF se aceptan');
  ok(['virus.exe', 'macro.xlsm', 'macro.docm', 'pagina.html', 'grafico.svg', 'script.js', 'accesos.lnk', 'instalar.msi', 'run.bat', 'sin_extension', 'informe.pdf.exe', 'x.PDF.vbs'].every((n) => sb.pzTipoAdj(n, PDF) !== ''), 'se rechazan ejecutables, archivos con macros, HTML, SVG, scripts y nombres sin extensión permitida');
  ok(sb.pzTipoAdj('falso.pdf', EXE) !== '' && sb.pzTipoAdj('falso.docx', EXE) !== '' && sb.pzTipoAdj('falso.csv', EXE) !== '' && sb.pzTipoAdj('falso.txt', [0x7f, 0x45, 0x4c, 0x46]) !== '', 'un ejecutable (MZ, ELF) disfrazado con extensión permitida se rechaza');
  ok(sb.pzTipoAdj('falso.pdf', PK) !== '' && sb.pzTipoAdj('falso.docx', PDF) !== '' && sb.pzTipoAdj('falso.xls', PK) !== '' && sb.pzTipoAdj('falso.csv', PK) !== '', 'si el contenido no corresponde a la extensión se rechaza');
  // nombres y tamaños
  ok(sb.pzNombreSeguro('../../etc/pass:wd?.pdf') === 'etc pass wd .pdf' || !/[\/\\:?]/.test(sb.pzNombreSeguro('../../etc/pass:wd?.pdf')), 'el nombre de descarga no lleva rutas ni caracteres peligrosos');
  ok(sb.pzNombreSeguro('a'.repeat(300) + '.pdf').length <= 120 && sb.pzNombreSeguro('a'.repeat(300) + '.pdf').endsWith('.pdf') && sb.pzNombreSeguro('') === 'archivo', 'el nombre se acorta a 120 conservando la extensión');
  ok(sb.pzTam(500) === '500 B' && sb.pzTam(2048) === '2 KB' && sb.pzTam(1572864) === '1,5 MB', 'tamaños legibles');
  ok(sb.pzPartes(1) === 1 && sb.pzPartes(5242880) === 10 && sb.pzPartes(525000) === 1 && sb.pzPartes(525001) === 2, 'un archivo de 5 MB cabe en 10 partes de 700.000 caracteres (base64)');
  // validación del comentario
  const base = { id: 'abcdefghijKLMNOPQR12', autor: 'Ana', rol: 'cliente', qid: 'general', texto: '', creadoEn: 1 };
  const adj = { n: 'Inventario.xlsx', t: 'x', z: 120000, p: 1 };
  ok(sb.pzValidar({ ...base, adjuntos: [adj] }) === '' && sb.pzValidar({ ...base, adjuntos: [adj, adj, adj] }) === '' && sb.pzValidar({ ...base, adjuntos: [adj, adj, adj, adj] }) !== '', 'un comentario puede tener solo documentos, hasta 3');
  ok(sb.pzValidar({ ...base, adjuntos: [{ ...adj, z: 5242881, p: 10 }] }) !== '' && sb.pzValidar({ ...base, adjuntos: [{ ...adj, n: 'x.exe' }] }) !== '' && sb.pzValidar({ ...base, adjuntos: [{ ...adj, p: 3 }] }) !== '' && sb.pzValidar({ ...base, adjuntos: [{ ...adj, z: 0 }] }) !== '', 'se rechazan documentos de más de 5 MB, de tipo no permitido, con un número de partes que no corresponde o vacíos');
  // dibujo
  const h = sb.pzTarjeta({ ...base, id: 'a"b', adjuntos: [{ ...adj, n: '<img src=x onerror=alert(1)>.pdf' }, { n: 'malo.exe', z: 10, p: 1 }, adj] });
  ok(!/<img src=x/.test(h) && (h.match(/class="pz-file"/g) || []).length === 2 && /data-i="2"/.test(h) && /XLSX · 117 KB/.test(h), 'los documentos se dibujan escapados, solo los válidos, con su posición original, tipo y tamaño');
  ok(/title="Archivo enviado por un participante del cliente/.test(h) && !/title="Archivo enviado/.test(sb.pzTarjeta({ ...base, rol: 'consultor', adjuntos: [adj] })), 'los archivos de un cliente llevan el aviso de abrirlos con precaución');

  // reglas, datos y pantalla
  const rv = leer9('firestore.d360.rules'), nb = leer9('public/nube.js'), nbp = leer9('public/nube-prueba.js'), pj = leer9('public/pizarra.js'), cs = leer9('public/styles.css');
  ok(/function adjuntoPz\(a\)[\s\S]*?pdf\|doc\|docx\|xls\|xlsx\|ppt\|pptx\|odt\|ods\|odp\|csv\|txt\|rtf\|zip/.test(rv) && !/xlsm|docm|exe|html|svg/.test(rv.slice(rv.indexOf('function adjuntoPz'), rv.indexOf('function partePz'))), 'las reglas solo permiten las extensiones de la lista segura (sin macros, ejecutables, HTML ni SVG)');
  ok(/a\.z <= 5242880/.test(rv) && /a\.p <= 10/.test(rv) && /d\.d\.size\(\) <= 700000/.test(rv) && (rv.match(/\^\[0-2\]_\[0-9\]\$/g) || []).length >= 2, 'las reglas limitan el tamaño (5 MB), las partes (10 de 700.000) y su índice');
  const exp = (x) => [...x.matchAll(/export (?:async function |const )(pz\w+)/g)].map((m) => m[1]).sort().join();
  ok(exp(nb) === exp(nbp) && /pzSubirParte/.test(exp(nb)) && /pzLeerParte/.test(exp(nb)) && /pzCopiarPartes/.test(exp(nb)), 'nube.js y nube-prueba.js tienen las mismas funciones, incluidas las de partes de archivo');
  ok(/await subirPartes\(c, docs[\s\S]*?limpiar\(\);[\s\S]*?enviar\(c\)/.test(pj), 'el contenido de los documentos se sube completo antes de crear el comentario');
  ok(/await PZS\.N\.pzSubirParte\(amb, clave, c\.id/.test(pj) && /pzCopiarPartes\(\['vivo', PZS\.vivoTk\], \['ses', PZS\.sid\], e\)[\s\S]{0,80}pzEspejar/.test(pj), 'lo que sube un cliente se copia a la sesión (contenido primero, luego el comentario)');
  ok(/document\.addEventListener\('paste'/.test(pj) && /archivosPegados\(cd\)/.test(pj) && /v\.agregarArchivos\(fs\)/.test(pj), 'se puede pegar (Ctrl+V) un archivo o una captura en cualquier parte de la pantalla');
  ok(/id="pzv\$\{n\}"><i data-lucide="clipboard-paste"><\/i> Pegar imagen/.test(pj) && /navigator\.clipboard\.read\(\)/.test(pj) && /vista\.agregarArchivos = agregar; vista\.aviso = mostrarError;/.test(pj) && /\$\('pzv' \+ n\)\.disabled = true/.test(pj), 'cada pizarra (también la general) tiene el botón «Pegar imagen», que lee la imagen del portapapeles sin depender de Ctrl + V');
  ok(/El portapapeles no trae una imagen que se pueda pegar/.test(pj) && /data:image/.test(pj), 'si el portapapeles no trae nada pegable se avisa, y una imagen incrustada en un texto con formato también se acepta');
  ok(/PZ_EXT\[pzExt\(a\.n\)\] \|\| 'application\/octet-stream'/.test(pj) && pj.split('text/html').length === 2 && /getData\('text\/html'\)/.test(pj) && !/type: ?'text\/html'/.test(pj), 'al descargar, el tipo sale de la extensión permitida y nunca de lo que declara el archivo');
  ok(/pzBorrar\(PZS\.sid, ent,/.test(pj) && /idsPartes\(e\)/.test(nb) && /quitarPartes\(p, 'ses', sid, e\)/.test(nbp), 'borrar un comentario borra también el contenido de sus documentos');
  ok(/@media print\{\.pz-file\{/.test(cs), 'los documentos adjuntos no rompen el PDF');
}

seccion('18. La pizarra reemplaza a las notas de la reunión');
{
  const raiz10 = path.resolve(path.dirname(file), '..');
  const leer10 = (f) => fs.readFileSync(path.join(raiz10, f), 'utf8').replace(/\r\n/g, '\n');
  const aj = leer10('public/app.js'), vj = leer10('public/vivo.js'), ss5 = leer10('public/sesiones.js'), sb = sandbox;
  ok(!/class="notas"|id="nota"|en\.nota\(/.test(aj) && !/\bnota\b.*vnota|vnota/.test(vj), 'la pregunta del consultor y la del cliente ya no tienen cuadro ni bloque de «notas»');
  ok(/<div class="pz-slot" id="pz-slot"><\/div><nav class="qn"/.test(aj), 'la pizarra es el único lugar para anotar en cada pregunta');
  ok(!/notas/.test(ss5.slice(ss5.indexOf('function dlgRender'), ss5.indexOf('window.pub'))) && /y la pizarra con los comentarios y archivos de la reunión/.test(ss5), 'los textos del diálogo de compartir ya no hablan de notas');
  ok(/\['t6','messages-square','Pizarra'/.test(aj) && /Notas anteriores/.test(aj), 'en los resultados la pestaña se llama «Pizarra» y las notas antiguas salen aparte, bajo «Notas anteriores»');
  // id fijo y válido para las reglas (20 letras o números)
  const id1 = sb.pzIdNota('sesion1', 'GOB-05'), id2 = sb.pzIdNota('sesion1', 'GOB-01b'), id3 = sb.pzIdNota('sesion2', 'GOB-05');
  ok(/^[A-Za-z0-9]{20}$/.test(id1) && id1 === sb.pzIdNota('sesion1', 'GOB-05') && id1 !== id2 && id1 !== id3, 'el id de una nota migrada es de 20 letras/números, siempre el mismo para la misma sesión y pregunta, y distinto entre preguntas y sesiones');
  const todas = new Set(); for (const q of Q) todas.add(sb.pzIdNota('mockabc123', q.id)); ok(todas.size === Q.length, 'ninguna pregunta repite el id de nota');
  // la migración: usa el id fijo, conserva autor y fecha, y solo después borra las notas antiguas
  const mig = ss5.slice(ss5.indexOf('async function migrarNotas'), ss5.indexOf('window.abrirSes'));
  ok(/pzIdNota\(sid, qid\)/.test(mig) && /rol: 'consultor'/.test(mig) && /creadoEn: ms\(d\.actualizadoEn\)/.test(mig) && /cr\.nombre \|\| cr\.email/.test(mig), 'la migración conserva el autor original y la fecha de la sesión');
  ok(mig.indexOf('await N.pzEspejar(sid, e)') > 0 && mig.indexOf('await N.pzEspejar(sid, e)') < mig.indexOf('en.n = {}; en.sv()'), 'las notas antiguas solo se borran después de haberlas copiado a la pizarra (si falla, siguen en la sesión)');
  ok(/await PZ\.abrirSesion\(N, id\);[\s\S]*await migrarNotas\(d, id\); vivoOn\(\);/.test(ss5), 'las notas se migran al abrir la sesión (para trabajar, ver resultados o compartir)');
  ok(/\.slice\(0, 2000\)/.test(mig), 'una nota migrada respeta el máximo de 2000 caracteres de la pizarra');
}

seccion('19. Rubros de AlignData, tamaño de la empresa y escala de madurez única');
{
  const raiz11 = path.resolve(path.dirname(file), '..');
  const leer11 = (f) => fs.readFileSync(path.join(raiz11, f), 'utf8').replace(/\r\n/g, '\n');
  const sb = sandbox, codigo = leer11('public/app.js'), ih = leer11('public/index.html');
  const armar = (perfil, f) => { const e = new E2(); e.p = perfil; Q.filter((q) => !q.iS).forEach((q, i) => { e.a[q.id] = f(q, i); }); return e; };
  const mixto = (q, i) => (i * 7 + 1) % 4;
  const suma = (k) => SEC_F.reduce((t2, f) => t2 + SEC[k][f.id], 0);
  const por = (b) => Object.keys(SEC).filter((k) => SEC_B[k] === b);

  // ── clasificación de exposición de AlignData ──
  ok(['salud', 'fintech', 'rrhh'].every((k) => SEC_B[k] === 'alta') && ['educacion', 'retail', 'tecnologia', 'publico'].every((k) => SEC_B[k] === 'media'), 'salud, finanzas/seguros y RR.HH. son de exposición alta; educación, retail, tecnología y sector público/ONG de media-alta (clasificación de AlignData)');
  ok(Object.keys(SEC).every((k) => SEC_B[k] && SEC_BN[SEC_B[k]]) && Object.keys(SEC_B).length === Object.keys(SEC).length, 'cada rubro tiene su banda de exposición');
  ok(Math.min(...por('alta').map(suma)) > Math.max(...por('media').map(suma)) && Math.min(...por('media').map(suma)) > Math.max(...por('ext').map(suma)), 'los niveles por factor respetan la banda: todo rubro de exposición alta suma más que uno de media-alta, y este más que uno por clasificar');
  ok(['rrhh', 'publico'].every((k) => SEC[k] && SEC_N[k] && new RegExp('value="' + k + '"').test(ih)), 'RR.HH. / Reclutamiento y Sector público / ONG están en el formulario y en la tabla');

  // ── tamaño ──
  const sel3 = ih.match(/id="f3"[\s\S]*?<\/select>/)[0];
  const rangos = [...sel3.matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]).filter(Boolean);
  ok(rangos.length === Object.keys(TAM).length && rangos.every((r) => TAM[r]), 'cada rango de empleados del formulario tiene su categoría de tamaño');
  ok(TAM['1-10'].lv === 0 && TAM['11-50'].lv === 1 && TAM['51-200'].lv === 2 && TAM['201+'].lv === 3 && TAM_K > 0 && TAM_K <= 0.2 && /^\d+\.\d+$/.test(TAM_V), 'micro, pequeña, mediana y grande tienen niveles 0 a 3; el ajuste máximo es de hasta +20% y tiene versión');
  ok(Object.keys(TAM_DIM).every((id) => D.some((d) => d.id === id)) && Object.keys(TAM_DIM).sort().join() === 'gobernanza,registro,seguridad', 'el tamaño pesa en gobernanza, registro y seguridad (deberes de los arts. 14 ter, 14 quinquies y 50)');
  const wl2 = {}; vm.runInNewContext(leer11('public/ley-texto.js'), { window: wl2 });
  ok(Object.values(TAM_DIM).every((x) => sb.citasLey(x.ar).every((c) => c.items.every((it) => wl2.LEY.a[it.a]))) && wl2.LEY.a['14 septies'].p.join(' ').includes('20.416'), 'los artículos del ajuste por tamaño existen en la ley, y el art. 14 septies cita la ley 20.416');
  const tm = (t2) => sb.tamMult(t2);
  ok(D.every((d) => tm('1-10')[d.id] === 1 && tm('')[d.id] === 1 && tm('xx')[d.id] === 1 && tm(undefined)[d.id] === 1), 'micro, sin tamaño o un valor desconocido no llevan ajuste (× 1,00)');
  ok(Math.abs(tm('201+').seguridad - 1.15) < 1e-9 && Math.abs(tm('51-200').gobernanza - 1.1) < 1e-9 && Math.abs(tm('11-50').registro - 1.05) < 1e-9 && tm('201+').arcop === 1 && tm('201+').terceros === 1, 'ejemplos a mano: grande·seguridad 1,15; mediana·gobernanza 1,10; pequeña·registro 1,05; las demás dimensiones no cambian');
  // sentido del ajuste: una brecha en seguridad resta más en una empresa grande que en una micro
  const debil = (dim) => (q) => (q.dm === dim ? 0 : 3);
  ok(armar({ 'tamaño': '201+' }, debil('seguridad')).sc().g < armar({ 'tamaño': '1-10' }, debil('seguridad')).sc().g && armar({ 'tamaño': '201+' }, debil('arcop')).sc().g > armar({ 'tamaño': '1-10' }, debil('arcop')).sc().g, 'una brecha en seguridad baja más el puntaje de una empresa grande que el de una micro, y una brecha en derechos (sin ajuste por tamaño) lo baja menos');
  const tamanos = ['1-10', '11-50', '51-200', '201+', ''];
  ok(sectores19().every(([r, z]) => armar({ sector: r, 'tamaño': z }, () => 3).sc().g === 100 && armar({ sector: r, 'tamaño': z }, () => 0).sc().g === 0), 'todo en 3 vale 100 y todo en 0 vale 0 con cualquier rubro y tamaño');
  function sectores19() { const o = []; for (const r of [...Object.keys(SEC), 'otro', '']) for (const z of tamanos) o.push([r, z]); return o; }
  // los dos ajustes se componen y se pueden separar
  ok(sectores19().every(([r, z]) => { const x = armar({ sector: r, 'tamaño': z }, mixto).sc(); return D.every((d) => Math.abs(x.m[d.id] - x.ms[d.id] * x.mt[d.id]) < 1e-12) && Math.abs(x.gs - armar({ sector: r }, mixto).sc().g) <= 0; }), 'el ajuste total es rubro × tamaño y «solo con el ajuste sectorial» es el mismo puntaje que sin tamaño');
  ok(sectores19().every(([r, z]) => D.every((d) => { const x = armar({ sector: r, 'tamaño': z }, mixto).sc().m[d.id]; return x >= 1 && x <= (1 + SEC_K) * (1 + TAM_K) + 1e-9; })), 'el ajuste de una dimensión no pasa de × 1,25 × 1,15');
  const sg = (e) => JSON.stringify([e.sc().d, e.fl(), e.cl2(), e.pl().map((p) => [p.d.id, p.s, p.rk]), e.ga().map((q) => q.id)]);
  ok(sg(armar({ sector: 'rrhh', 'tamaño': '1-10' }, mixto)) === sg(armar({ sector: 'otro', 'tamaño': '201+' }, mixto)), 'con las mismas respuestas, el puntaje de cada dimensión, las banderas, el semáforo, el plan y las preguntas no dependen del rubro ni del tamaño');
  // la pantalla
  const gid = sb.document.getElementById; sb.document.getElementById = () => ({ ...el(), options: [] });
  const e5 = armar({ sector: 'salud', 'tamaño': '51-200' }, mixto), h5 = sb.metHtml(e5), h5m = sb.metHtml(armar({ sector: 'salud', 'tamaño': '1-10' }, mixto)), h5v = sb.metHtml(new E2());
  sb.document.getElementById = gid;
  const x5 = e5.sc();
  ok(/7\. El tamaño de la empresa/.test(h5) && new RegExp('versión ' + TAM_V.replace('.', '\\.')).test(h5) && /ley N° 20\.416/.test(h5) && /Ajuste por tamaño = 1 \+ 0,15/.test(h5) && /data-a="50"/.test(h5), 'el método explica el ajuste por tamaño con su versión, la ley 20.416 y la fórmula');
  ok(new RegExp('Su sesión: empresa mediana').test(h5) && new RegExp('con ambos ajustes \\(el oficial\\): ' + x5.g + '%').test(h5) && new RegExp('con ajuste sectorial: ' + x5.gs + '%').test(h5), 'la sesión muestra los puntajes con rubro y con ambos ajustes (los reales)');
  ok(/El tamaño declarado \(micro\) no lleva ajuste/.test(h5m) && /no tiene tamaño declarado/.test(h5v), 'micro o sin tamaño: el texto dice que no hay ajuste');
  ok(/aproxima con el número de empleados/.test(h5) && /las ventas anuales/.test(h5), 'el texto aclara que el tamaño se aproxima con empleados y la ley usa ventas');
  ok(Object.keys(TAM).every((k) => h5.includes(TAM[k].e)) && /Peso aplicado/.test(h5) && /Ajuste por tamaño<\/th>/.test(h5), 'la tabla de cálculo tiene la columna de ajuste por tamaño y el método lista todas las categorías');
  const filas = sb.metDatos(e5).filas;
  ok(filas.every((f) => Math.abs(f.w - f.d.w * f.ms * f.mt) < 1e-9 && f.m === x5.m[f.d.id]), 'la tabla usa el peso base × ajuste sectorial × ajuste por tamaño reales');
  ok(Math.abs(filas.reduce((t2, f) => t2 + f.ap, 0) - x5.g) <= 0.5, 'los aportes siguen sumando el puntaje global con los dos ajustes');
  const n5 = sb.secNota(e5);
  ok(/Incluye la ponderación sectorial de «Salud \/ Clínicas» \(v1\.0\) y el ajuste por tamaño \(v1\.0\)/.test(n5) && new RegExp('Sin ajuste: ' + x5.gb + '%').test(n5) && /Incluye el ajuste por tamaño \(v1\.0\)\./.test(sb.secNota(armar({ sector: 'otro', 'tamaño': '201+' }, mixto))) && sb.secNota(armar({ sector: 'otro', 'tamaño': '1-10' }, mixto)) === '', 'el encabezado avisa de los ajustes que aplican (rubro, tamaño o ambos) y no dice nada si no hay ninguno');
  ok(!/'1-10'/.test(codigo.slice(codigo.indexOf('class E2'), codigo.indexOf('class E2') + 4500)), 'el motor no tiene rangos de empleados escritos a mano: usa la tabla TAM');

  // ── escala de madurez única: la del Assessment y el Informe Ejecutivo (0 a 4, meta nivel 3) ──
  const e0 = new E2();
  ok([[0, 'Inexistente', 'crítico'], [30, 'Reactivo', 'alto'], [50, 'Parcial', 'medio'], [70, 'Gestionado', 'bajo'], [90, 'Optimizado', 'mínimo']].every(([p, nm, ri], i) => { const l = e0.ml(p); return l.n === i && l.nm === nm && l.ri === ri; }), 'los niveles son Inexistente, Reactivo, Parcial, Gestionado y Optimizado (0 a 4), con riesgo crítico, alto, medio, bajo y mínimo');
  ok(!/Sin protección'|'En desarrollo'/.test(codigo.replace(/"id":"[A-Z]+-\d+[a-z]?".*/g, '')), 'los nombres antiguos de los niveles ya no se usan fuera de las preguntas');
  ok(/Índice \$\{fnum\(sc\.g\/25\)\} de 4,0 · riesgo \$\{mt\.ri\}(?:\$\{PQ\([^}]*\)\})? · meta: nivel 3 \(Gestionado\)/.test(codigo), 'los resultados muestran el índice de 0 a 4, el riesgo y la meta (nivel 3)');
  const h6 = h5;
  ok(/misma escala del Assessment y del Informe Ejecutivo/.test(h6) && /puntaje global ÷ 25/.test(h6) && ['Inexistente', 'Reactivo', 'Parcial', 'Gestionado', 'Optimizado'].every((n) => h6.includes(n)) && /riesgo crítico/.test(h6) && /riesgo mínimo/.test(h6), 'el método explica la escala (niveles, riesgo e índice de 0 a 4)');
  ok(new RegExp('en su sesión, ' + (x5.g / 25).toFixed(1).replace('.', ',') + ' de 4,0').test(h6), 'el índice de 0 a 4 de la sesión es el puntaje ÷ 25');
  ok(/Exposición<\/th>/.test(h6) && Object.keys(SEC_BN).every((b) => !por(b).length || h6.includes(SEC_BN[b])) && /clasificación de exposición que usa AlignData/.test(h6) && /régimen propio/.test(h6), 'la tabla de rubros muestra la banda de exposición y aclara su origen y el régimen propio de los órganos públicos');
}

seccion('20. Hoja de ruta por etapas, evolución en el tiempo, informe ejecutivo y acta');
{
  const raiz12 = path.resolve(path.dirname(file), '..');
  const leer12 = (f) => fs.readFileSync(path.join(raiz12, f), 'utf8').replace(/\r\n/g, '\n');
  const sb = sandbox, codigo = leer12('public/app.js'), ih = leer12('public/index.html'), css = leer12('public/styles.css'), reglas = leer12('firestore.d360.rules');
  const armar = (perfil, f) => { const e = new E2(); e.p = perfil; Q.filter((q) => !q.iS).forEach((q, i) => { e.a[q.id] = f(q, i); }); return e; };
  const mixto = (q, i) => (i * 7 + 1) % 4;
  // responde también las preguntas de profundización que aparezcan
  const completa = (perfil, f) => { const e = armar(perfil, f); for (let k = 0; k < 4; k++) for (const q of e.ga()) if (e.a[q.id] === undefined) e.a[q.id] = f(q, k + 3); return e; };
  const raw = (e) => { const sc = e.sc(), sw = D.reduce((t2, d) => t2 + d.w * sc.m[d.id], 0); let g = 0; for (const d of D) { const qs = e.ga().filter((q) => q.dm === d.id && e.a[q.id] !== undefined), pw = qs.reduce((t2, q) => t2 + (q.w || 1), 0); if (pw) g += qs.reduce((t2, q) => t2 + e.a[q.id] * (q.w || 1), 0) / (3 * pw) * 100 * d.w * sc.m[d.id] / sw; } return g; };

  // ── datos ──
  ok(Q.every((q) => [1, 2, 3].includes(EF[q.id])) && Object.keys(EF).every((k) => Q.some((q) => q.id === k)), 'cada pregunta tiene un esfuerzo (1 bajo, 2 medio, 3 alto) y no hay preguntas inexistentes');
  ok(OLAS.length === 4 && OLAS.every((o, i) => o.n === i + 1 && o.t && o.p && o.d) && /^\d+\.\d+$/.test(RT_V) && RT_ALTO > 0, 'hay cuatro etapas con nombre, plazo y descripción, y la hoja de ruta tiene versión');
  ok(Object.keys(EF_N).join() === '1,2,3' && Object.keys(EF_T).join() === '1,2,3', 'los esfuerzos tienen nombre y duración');

  // ── el beneficio es el cálculo real del motor ──
  const e1 = completa({ sector: 'salud', 'tamaño': '51-200' }, mixto), r1 = sb.ruta(e1);
  ok(r1.sinResp === 0 && Math.abs(r1.actual - raw(e1)) < 1e-9 && Math.abs(r1.actual + r1.total - 100) < 1e-9, 'con todo respondido, el puntaje actual sin redondear más los beneficios de todas las brechas suma exactamente 100');
  ok(r1.items.length === e1.ga().filter((q) => e1.a[q.id] < 3).length, 'hay una iniciativa por cada pregunta respondida con menos de 3');
  // subir una pregunta (sin preguntas de profundización que dependan de ella) a 3 aumenta el puntaje en su beneficio
  const sinHijos = r1.items.filter((i) => !i.q.cd && !Q.some((x) => x.cd && x.cd.sh === i.q.id)).slice(0, 6);
  ok(sinHijos.length >= 4 && sinHijos.every((i) => { const x = completa({ sector: 'salud', 'tamaño': '51-200' }, mixto); x.a[i.q.id] = 3; return Math.abs(raw(x) - raw(e1) - i.gain) < 1e-9; }), 'el beneficio de cada iniciativa es lo que sube el puntaje al llevar esa pregunta a 3 (verificado recalculando el motor)');
  // los pesos de rubro y tamaño cambian el beneficio en la dirección esperada
  const g = (e, dm) => sb.ruta(e).items.filter((i) => i.dm.id === dm).reduce((t2, i) => t2 + i.gain, 0);
  const flojo = (dim) => (q) => (q.dm === dim ? 0 : 3);
  ok(g(completa({ sector: 'fintech' }, flojo('terceros')), 'terceros') > g(completa({ sector: 'otro' }, flojo('terceros')), 'terceros') && g(completa({ 'tamaño': '201+' }, flojo('seguridad')), 'seguridad') > g(completa({ 'tamaño': '1-10' }, flojo('seguridad')), 'seguridad'), 'una brecha vale más puntos donde el rubro o el tamaño pesan más (terceros en fintech; seguridad en una empresa grande)');

  // ── reglas de las etapas ──
  const regla = (i) => (i.fl || (i.alto && i.ef < 3) ? 1 : i.alto ? 2 : i.ef === 1 ? 3 : 4);
  ok(r1.items.every((i) => i.ola === regla(i) && i.fl === !!(i.q.fl && i.q.fl.includes(i.v)) && i.alto === (i.gain >= RT_ALTO)), 'cada iniciativa está en la etapa que dicen las reglas (alerta crítica o beneficio alto con esfuerzo bajo o medio: 1; alto con esfuerzo alto: 2; beneficio menor con esfuerzo bajo: 3; el resto: 4)');
  ok(r1.items.every((x, k, a) => k === 0 || a[k - 1].ola <= x.ola) && r1.olas.every((o) => o.items.every((i) => i.ola === o.n)) && r1.olas.reduce((t2, o) => t2 + o.items.length, 0) === r1.items.length, 'las iniciativas quedan ordenadas por etapa y ninguna se repite ni se pierde');
  ok(r1.olas.every((o, i, a) => (i === 0 || o.hasta >= a[i - 1].hasta) && o.hasta <= 100) && r1.olas[3].hasta === 100, 'el puntaje estimado al terminar cada etapa solo sube y termina en 100');
  ok(r1.olas.every((o) => Math.abs(o.gain - o.items.reduce((t2, i) => t2 + i.gain, 0)) < 1e-9), 'el beneficio de cada etapa es la suma de sus iniciativas');
  const rl = sb.ruta(armar({}, () => 3));
  ok(rl.items.length === 0 && sb.rutaHtml(armar({}, () => 3)).includes('No hay brechas pendientes'), 'sin brechas no hay iniciativas y la pantalla lo dice');
  ok(sb.rutaHtml(new E2()).includes('Aún no hay respuestas'), 'sin respuestas la pantalla lo dice');
  // sin las preguntas de profundización contestadas, se avisa
  const eP = armar({}, (q) => (q.id === 'LEG-01' ? 0 : 3)); ok(sb.ruta(eP).sinResp >= 1 && /sin responder/.test(sb.rutaHtml(eP)), 'las preguntas sin responder se avisan y no entran en la hoja de ruta');

  // ── pantalla de la hoja de ruta ──
  const gid = sb.document.getElementById; sb.document.getElementById = () => ({ ...el(), options: [] });
  const hr = sb.rutaHtml(e1);
  sb.document.getElementById = gid;
  ok(r1.olas.filter((o) => o.items.length).every((o) => hr.includes('Etapa ' + o.n + ' · ' + o.t)) && new RegExp('de <strong>' + e1.sc().g + '%</strong> a <strong>100%</strong>').test(hr), 'la pantalla muestra cada etapa con iniciativas y el puntaje de hoy y el final');
  ok(r1.items.every((i) => hr.includes(i.q.id) && hr.includes('+' + (i.gain).toFixed(1).replace('.', ',') + ' pts')) && /Primer paso/.test(hr) && /Meta/.test(hr) && /Hoy/.test(hr), 'cada iniciativa muestra su pregunta, su beneficio en puntos, dónde está hoy, el primer paso y la meta');
  ok(/data-a="14 ter"/.test(hr) || /class="ref"/.test(hr), 'las iniciativas citan el artículo de la ley (abre el texto oficial)');
  ok(r1.items.filter((i) => i.fl).length === 0 || /Alerta crítica/.test(hr), 'las alertas críticas se marcan');
  ok(/Esfuerzo (bajo|medio|alto) · (días|semanas|meses)/.test(hr) && /Los plazos son una propuesta de orden, no una exigencia de la ley/.test(hr) && /sujeta a revisión/.test(hr), 'el texto aclara que el esfuerzo es una estimación y los plazos una propuesta');
  ok(/\['t8','route','Hoja de ruta',R8\.items\.length\]/.test(codigo) && /id="t8"/.test(codigo) && /\['t9','trending-up','Evolución'/.test(codigo) && /id="t9"/.test(codigo), 'los resultados tienen las pestañas «Hoja de ruta» y «Evolución»');

  // ── revisiones y evolución ──
  const rev = () => armar({ sector: 'salud', 'tamaño': '11-50' }, () => 1);
  const er = rev(); const v1 = er.rev('Diagnóstico inicial', 1790000000000);
  ok(er.rv.length === 1 && /^r[a-z0-9]{6,}$/.test(v1.id) && v1.e === 'Diagnóstico inicial' && v1.f === 1790000000000 && v1.p.sector === 'salud' && v1.p['tamaño'] === '11-50' && v1.g === er.sc().g && Object.keys(v1.a).length === Object.keys(er.a).length, 'guardar una revisión toma una foto de las respuestas, el perfil, el puntaje y la fecha');
  er.a['GOB-05'] = 3; ok(v1.a['GOB-05'] === 1 && er.rv[0].a['GOB-05'] === 1, 'cambiar las respuestas después no altera la revisión guardada');
  const v0 = er.rev('Revisión anterior', 1780000000000);
  ok(er.rv[0].id === v0.id && er.rv[1].id === v1.id, 'las revisiones quedan ordenadas por fecha');
  ok(er.rev('x'.repeat(100), 1).e.length === 40 && er.rev('  ', 2).e === 'Revisión', 'el nombre de una revisión se limita a 40 caracteres y no queda vacío');
  const er2 = rev(); for (let i = 0; i < 30; i++) er2.rev('r' + i, i + 1); ok(er2.rv.length === 24 && er2.rv[23].e === 'r29', 'se conservan como máximo las últimas 24 revisiones');
  const er3 = rev(); const a3 = er3.rev('A', 5), b3 = er3.rev('B', 6); er3.revDel(a3.id); ok(er3.rv.length === 1 && er3.rv[0].id === b3.id, 'se puede eliminar una revisión');
  // guardado: la sesión guarda las revisiones y el estado se restaura al cargar
  const ng = leer12('public/nube.js'), np = leer12('public/nube-prueba.js');
  ok(/revisiones: \[\.\.\.\(en\.rv \|\| \[\]\)\]/.test(ng) && /revisiones: \[\.\.\.\(en\.rv \|\| \[\]\)\]/.test(np), 'el guardado automático incluye las revisiones (en la nube y en el modo de prueba)');
  const er4 = new E2(); er4.cargar({ perfil: { sector: 'salud' }, respuestas: er.pub().respuestas, revisiones: [{ id: 'ra', e: 'A', f: 5, a: { 'GOB-05': 1 }, p: {} }, { id: 5, e: 'mala' }, null, { id: 'rb', e: 'B', f: 'x', a: {} }, { id: 'rc', e: 'C', f: 7, a: 'no' }] });
  ok(er4.rv.length === 1 && er4.rv[0].id === 'ra', 'al cargar, se descartan las revisiones mal formadas');
  new E2().cargar({}); const er5 = new E2(); er5.rv = [v1]; er5.rs(); ok(er5.rv.length === 0 && new E2().rv.length === 0, 'un motor nuevo o reiniciado no trae revisiones');
  // lo publicado para el cliente
  const eC = rev(); eC.rev('Diagnóstico inicial', 1790000000000);
  const pb = eC.pub(); ok(Object.keys(pb).sort().join() === 'perfil,respuestas,revisiones' && pb.revisiones.length === 1 && Object.keys(pb.revisiones[0]).sort().join() === 'a,e,f,g,id,n,p', 'lo publicado lleva las revisiones (solo respuestas, perfil, nombre, fecha y puntaje)');
  ok(Object.keys(rev().pub()).sort().join() === 'perfil,respuestas', 'sin revisiones, lo publicado no cambia');
  ok(JSON.stringify(pb).length < 20000 && /'revisiones', 'servicio', 'tareas', 'consultor'/.test(reglas) && /revisiones\.size\(\) <= 24/.test(reglas), 'las revisiones publicadas son pequeñas y las reglas las permiten (hasta 24)');
  const eCl = new E2(); eCl.cargar(JSON.parse(JSON.stringify(pb))); ok(eCl.rv.length === 1 && eCl.rv[0].e === 'Diagnóstico inicial', 'el cliente carga las revisiones publicadas');

  // evolución: puntos recalculados con el modelo vigente
  const ee = armar({ sector: 'salud', 'tamaño': '11-50' }, () => 1); ee.rev('Diagnóstico inicial', 1790000000000);
  ee.rv[0].g = 0; // un puntaje guardado antiguo no se usa: se recalcula
  let pts = sb.evoPuntos(ee);
  ok(pts.length === 1 && pts[0].g === armar({ sector: 'salud', 'tamaño': '11-50' }, () => 1).sc().g && pts[0].act === false, 'las revisiones se recalculan con el modelo vigente (no se usa el puntaje guardado)');
  ee.a['SEG-01'] = 3; pts = sb.evoPuntos(ee);
  ok(pts.length === 2 && pts[1].act && pts[1].e === 'Actual' && pts[1].g > pts[0].g, 'si las respuestas cambiaron, se agrega el punto «Actual»');
  ee.rev('Revisión a 3 meses', 1795000000000); pts = sb.evoPuntos(ee);
  ok(pts.length === 2 && pts.every((p) => !p.act), 'si las respuestas coinciden con la última revisión, no se duplica el punto actual');
  ok(sb.evoPuntos(armar({}, mixto)).length === 0, 'sin revisiones no hay evolución');
  const dp = sb.evoPuntos(ee); ok(dp.every((p) => D.every((d) => p.d[d.id] >= 0 && p.d[d.id] <= 100) && p.n >= 0 && p.n <= 4), 'cada punto trae el puntaje de las ocho dimensiones y su nivel');
  ok(sb.evoEstado([50]) === 'Pendiente' && sb.evoEstado([]) === 'Pendiente' && sb.evoEstado([40, 80]) === 'Meta alcanzada' && sb.evoEstado([75, 75]) === 'Meta alcanzada' && sb.evoEstado([30, 50]) === 'En avance' && sb.evoEstado([50, 30]) === 'Retroceso' && sb.evoEstado([50, 50.5]) === 'Sin cambio', 'el estado: pendiente con una sola revisión, meta alcanzada desde 75%, en avance, retroceso o sin cambio');
  ok(Math.abs(sb.idx04(60) - 2.4) < 1e-9 && sb.idx04(75) === 3, 'el índice de 0 a 4 es el puntaje ÷ 25 (la meta, 75%, es 3,0)');

  // pantalla de la evolución
  vm.runInContext("modo='auditor'", sandbox);
  const gid2 = sb.document.getElementById; sb.document.getElementById = () => ({ ...el(), options: [] });
  const ha = sb.evoHtml(ee), hv = sb.evoHtml(armar({}, mixto));
  vm.runInContext("modo='cliente'", sandbox);
  const hc = sb.evoHtml(ee), hcv = sb.evoHtml(armar({}, mixto));
  vm.runInContext("modo='auditor'", sandbox); const eRo = armar({}, mixto); eRo.ro = true; const hro = sb.evoHtml(eRo);
  sb.document.getElementById = gid2;
  ok(/Guardar esta evaluación como revisión/.test(ha) && /evoGuardar\(\)/.test(ha) && /<option selected>Revisión a 6 meses<\/option>/.test(ha) && /Aún no hay revisiones guardadas\. Guarde la evaluación de hoy como <strong>diagnóstico inicial<\/strong>/.test(hv) && /<option selected>Diagnóstico inicial<\/option>/.test(hv), 'el consultor ve el formulario para guardar una revisión, con el nombre sugerido según las que ya hay');
  ok(!/evo-f/.test(hc) && !/evoBorrar/.test(hc) && /Aún no hay revisiones guardadas\./.test(hcv) && !/evo-f/.test(hro), 'el cliente (o una sesión de solo lectura) no puede guardar ni eliminar revisiones');
  ok(/<svg class="evo-svg"/.test(ha) && /Meta: nivel 3 \(75%\)/.test(ha) && ee.rv.every((r) => ha.includes(r.e)) && /Objetivo/.test(ha) && /Variación/.test(ha) && /Estado/.test(ha) && D.every((d) => ha.includes(d.n)) && /Puntaje global/.test(ha), 'la evolución muestra el gráfico, la tabla por dimensión con objetivo, variación y estado, y el puntaje global');
  ok(/evoBorrar\('/.test(ha) && /Eliminar/.test(ha) && /evo-svg/.test(hc) && ee.rv.every((r) => hc.includes(r.e)), 'el consultor puede eliminar revisiones y el cliente ve la evolución publicada');
  ok(/aria-label="Puntaje global en cada revisión:/.test(ha) && /<caption class="sr-only">Seguimiento/.test(ha), 'el gráfico y la tabla son accesibles (descripción y título para lectores de pantalla)');
  const inyec = armar({ nombre: '<img src=x onerror=1>' }, mixto); inyec.rev('<script>x</script>', 1); sb.document.getElementById = () => ({ ...el(), options: [] });
  const hi = sb.evoHtml(inyec); sb.document.getElementById = gid2;
  ok(!/<script>x/.test(hi) && /&lt;script&gt;/.test(hi), 'el nombre de una revisión se escapa (no ejecuta HTML)');

  // ── documentos: informe ejecutivo y acta ──
  const eD = completa({ nombre: 'Clínica <b>Sur</b> SpA', sector: 'salud', 'tamaño': '51-200' }, mixto); eD.rev('Diagnóstico inicial', 1790000000000); eD.a['SEG-01'] = 3;
  const di = sb.docInforme(eD), sc = eD.sc();
  ok(/<h1>Informe ejecutivo<\/h1>/.test(di) && !/<b>Sur<\/b>/.test(di) && /Clínica &lt;b&gt;Sur&lt;\/b&gt; SpA/.test(di) && /Salud \/ Clínicas/.test(di) && /Mediana/.test(di), 'el informe lleva empresa, rubro y tamaño, con el nombre escapado');
  ok(new RegExp('nivel ' + eD.ml(sc.g).n + ' \\(' + eD.ml(sc.g).nm + '\\)').test(di) && new RegExp('<strong>' + sc.g + '%</strong>').test(di) && new RegExp('índice <strong>' + (sc.g / 25).toFixed(1).replace('.', ',') + ' de 4,0').test(di), 'el resumen dice el nivel, el puntaje y el índice reales');
  ok(D.every((d) => di.includes(d.n)) && /Resultado por dimensión/.test(di) && /Puntaje global/.test(di), 'el informe muestra las ocho dimensiones');
  ok(eD.cl2().length > 0 && new RegExp('De las ' + eD.cl2().length + ' obligaciones evaluadas, ' + eD.cl2().filter((c2) => c2.st === 'green').length + ' cumplen, ' + eD.cl2().filter((c2) => c2.st === 'yellow').length + ' cumplen parcialmente y ' + eD.cl2().filter((c2) => c2.st === 'red').length + ' no cumplen').test(di), 'el resumen cuenta bien las obligaciones que cumplen, parcial y no cumplen');
  const rD = sb.ruta(eD); ok(rD.olas.filter((o) => o.items.length).every((o) => di.includes('Etapa ' + o.n + ' · ' + o.t)) && new RegExp(rD.items.length + ' brechas ordenadas').test(di) && rD.olas.every((o) => o.items.length <= 5 || di.includes('Y ' + (o.items.length - 5) + ' más')), 'el informe resume la hoja de ruta por etapas (hasta 5 iniciativas por etapa)');
  ok(/<h2>Evolución<\/h2>/.test(di) && /class="dc-t"/.test(di) && /Diagnóstico inicial/.test(di), 'con revisiones guardadas, el informe incluye la evolución');
  ok(!/<h2>Evolución<\/h2>/.test(sb.docInforme(armar({}, mixto))), 'sin revisiones, el informe no tiene evolución');
  ok(/no es una auditoría ni una opinión legal/.test(di) && /sujetos a revisión/.test(di) && /Próximos pasos/.test(di) && /Incluye|incluye la ponderación por exposición sectorial y el ajuste por tamaño/.test(di) && new RegExp('sin ajustes sería ' + sc.gb + '%').test(di), 'el informe aclara su alcance, los ajustes de rubro y tamaño y el puntaje sin ajustes');
  ok(/Aún no hay respuestas para resumir/.test(sb.docInforme(new E2())), 'sin respuestas el informe lo dice');
  const alerta = armar({}, (q) => (q.fl && q.fl.length ? q.fl[0] : 3)); ok(/<h2>Alertas críticas<\/h2>/.test(sb.docInforme(alerta)) && !/<h2>Alertas críticas<\/h2>/.test(sb.docInforme(armar({}, () => 3))), 'las alertas críticas salen en el informe solo si las hay');
  // acta
  sb.window.PZ = { entries: [
    { id: 'a'.repeat(20), autor: 'Marcela Soto', rol: 'cliente', cargo: 'Gerente de TI', qid: 'GOB-05', texto: 'Lo ve TI <i>hoy</i>', creadoEn: 1790000000000, adjuntos: [{ n: 'politica.pdf', z: 10, p: 1 }], imgs: ['data:image/jpeg;base64,AAAAAAAAAAAAAAAAAAAAAAAA'] },
    { id: 'b'.repeat(20), autor: 'Carlos Jerez', rol: 'consultor', qid: 'general', texto: 'Acordamos revisar en 3 meses', creadoEn: 1790000100000 }] };
  const da = sb.docActa(eD);
  const esc33 = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  ok(/<h1>Acta de la reunión<\/h1>/.test(da) && /Marcela Soto — Cliente, Gerente de TI/.test(da) && /Carlos Jerez — Consultor AlignData/.test(da), 'el acta lista a los participantes de la pizarra con su rol y cargo');
  ok(/Lo ve TI &lt;i&gt;hoy&lt;\/i&gt;/.test(da) && !/<i>hoy<\/i>/.test(da) && /Adjuntos: politica\.pdf/.test(da) && /1 imagen\./.test(da), 'el acta incluye los comentarios por pregunta (escapados) con sus adjuntos e imágenes');
  ok(/Comentarios y acuerdos generales/.test(da) && /Acordamos revisar en 3 meses/.test(da), 'el acta incluye los comentarios generales como acuerdos');
  ok(eD.ga().filter((q) => eD.a[q.id] !== undefined).every((q) => da.includes(q.id) && da.includes('Respuesta: <strong>' + eD.a[q.id] + ' · ')), 'el acta lista cada respuesta elegida con su texto');
  ok(/Compromisos propuestos \(Etapa 1\)/.test(da) && /Consultor AlignData<\/div><div><span><\/span>Representante de la empresa/.test(da) && /no es una auditoría ni una opinión legal/.test(da), 'el acta tiene compromisos de la Etapa 1, líneas de firma y aclaración de alcance');
  const qSin = eD.ga().find((q) => eD.a[q.id] === undefined);
  if (qSin) {
    sb.window.PZ = { entries: [
      { id: 'c'.repeat(20), autor: 'Ricardo Carmona', rol: 'consultor', qid: qSin.id, texto: 'Comentario sobre una pregunta sin responder', creadoEn: 1790000200000 },
      { id: 'd'.repeat(20), autor: 'Ricardo Carmona', rol: 'consultor', qid: 'ZZZ-99', texto: 'Comentario sobre una pregunta que no está en la sesión', creadoEn: 1790000300000 }] };
    const ds = sb.docActa(eD), dimSin = sb.D.find((x) => x.id === qSin.dm);
    ok(new RegExp('<th scope="row">' + qSin.id + '</th>').test(ds) && /Sin respuesta registrada/.test(ds) && /Comentario sobre una pregunta sin responder/.test(ds), 'el acta no pierde el comentario de una pregunta que aún no se responde: la lista como «Sin respuesta registrada»');
    ok(ds.indexOf(esc33(dimSin.n)) < ds.indexOf('Comentario sobre una pregunta sin responder'), 'ese comentario queda bajo la dimensión de su pregunta');
    ok(/<h2>Comentarios sobre otras preguntas<\/h2>/.test(ds) && /<strong>ZZZ-99<\/strong>/.test(ds) && /Comentario sobre una pregunta que no está en la sesión/.test(ds), 'el comentario de una pregunta que no figura en la sesión tampoco se pierde: sale en «Comentarios sobre otras preguntas»');
    ok(!/<h2>Comentarios sobre otras preguntas<\/h2>/.test(da), 'sin comentarios de ese tipo, el acta no muestra la sección');
  }
  sb.window.PZ = { entries: [] }; ok(/No se registraron participantes/.test(sb.docActa(eD)) && !/Comentarios y acuerdos generales/.test(sb.docActa(eD)), 'sin pizarra, el acta lo dice y no inventa participantes');
  delete sb.window.PZ;
  // imprimir
  const gid3 = sb.document.getElementById, bd = sb.document.body, clases = new Set(), dc = { innerHTML: '' };
  sb.document.getElementById = (i) => (i === 'doc' ? dc : el()); sb.document.body = { classList: { add: (c2) => clases.add(c2), remove: (c2) => clases.delete(c2) } };
  sb.imprimirDoc('informe');
  ok(clases.has('imp-doc') && /Informe ejecutivo D360 - Clínica|Informe ejecutivo D360 - /.test(sb.__impreso) && dc.innerHTML.includes('Informe ejecutivo'), 'imprimir el informe lo arma, marca la página para imprimir solo el documento y pone el título al archivo');
  sb.__eventos.afterprint && sb.__eventos.afterprint(); ok(!clases.has('imp-doc') && dc.innerHTML === '' && /Diagnóstico|D360/.test(sb.document.title), 'al terminar de imprimir se restaura la pantalla y el título');
  sb.imprimirDoc('acta'); ok(/Acta D360 - /.test(sb.__impreso) && dc.innerHTML.includes('Acta de la reunión'), 'imprimir el acta pone su propio título');
  sb.__eventos.afterprint && sb.__eventos.afterprint();
  sb.document.getElementById = gid3; sb.document.body = bd;
  // pantalla y estilos
  ok(/docDlg\(\\'informe\\'\)/.test(codigo) && /docDlg\(\\'acta\\'\)/.test(codigo) && /modo==='cliente'\|\|modo==='auditor'/.test(codigo), 'los resultados tienen los botones «Informe ejecutivo» y «Acta de la reunión» (abren el diálogo de descarga)');
  ok(/<script src="app\.js"><\/script>\s*<script src="ruta\.js"><\/script>/.test(ih) && /<div id="doc" aria-hidden="true"><\/div>\s*<script src="theme\.js">/.test(ih), 'ruta.js se carga después de app.js y el contenedor de documentos es hijo directo de <body>');
  ok(/body\.imp-doc>\*\{display:none!important\}/.test(css) && /body\.imp-doc>#doc\{display:block!important\}/.test(css) && /#doc\{display:none\}/.test(css), 'al imprimir un documento solo se ve el documento; en pantalla está oculto');
  ok(/\.dc-fir/.test(css) && /\.dc h2/.test(css), 'el documento tiene sus estilos de impresión');
}

seccion('21. Dimensión Cultura y formación y las ocho dimensiones del sitio');
{
  const raiz13 = path.resolve(path.dirname(file), '..');
  const leer13 = (f) => fs.readFileSync(path.join(raiz13, f), 'utf8').replace(/\r\n/g, '\n');
  const ih = leer13('public/index.html'), sb = sandbox;
  const cul = Q.filter((q) => q.dm === 'cultura');
  ok(D.length === 8 && D[7].id === 'cultura' && D[7].n === 'Cultura y formación' && D[7].ic === 'graduation-cap' && D.filter((d) => d.id !== 'cumplimiento').every((d) => d.w >= 1 && d.w <= 1.2), 'hay ocho dimensiones y la octava es Cultura y formación, con peso dentro del rango del modelo');
  // las ocho del sitio de AlignData: mismo nombre, mismo subtítulo y mismo orden
  const SITIO = [['gobernanza', 'Gobierno y liderazgo', 'DPO, roles y comité de privacidad'], ['registro', 'Ciclo de vida del dato', 'Mapeo y registro de tratamientos'], ['seguridad', 'Seguridad tecnológica', 'Cifrado, accesos y respaldos'], ['cumplimiento', 'Cumplimiento normativo', 'Ley 21.719 artículo por artículo'], ['riesgo', 'Gestión de riesgos', 'DPIA y mapa de riesgos'], ['arcop', 'Derechos del titular', 'Flujos, plazos y evidencia'], ['terceros', 'Gestión de terceros', 'Contratos y subprocesadores'], ['cultura', 'Cultura y formación', 'Capacitación y mejora continua']];
  ok(SITIO.every(([id, n, st], i) => D[i].id === id && D[i].n === n && D[i].s === st), 'las dimensiones tienen el nombre, el subtítulo y el orden de las ocho del sitio de AlignData');
  const hist = D.find((d) => d.id === 'cumplimiento'), qc = Q.filter((q) => q.dm === 'cumplimiento').sort((a, b) => a.o - b.o);
  ok(hist.w === 2.2 && qc.filter((q) => !q.iS).length === 10 && qc.map((q) => q.id.slice(0, 3)).join('').replace(/(LEG)+(SEN)+/, 'OK') === 'OK' && Q.every((q) => D.some((d) => d.id === q.dm)) && Q.filter((q) => !q.iS).length === 55, 'Cumplimiento normativo reúne las preguntas de legitimación y de datos sensibles (las de legitimación primero), con el peso de ambas sumado (2,2); las preguntas base suman 55');
  ok(A.cumplimiento && A.cumplimiento.ac.length === 10 && !A.legitimacion && !A.sensibles && Object.keys(A).length === 8 && SEC_DIM.cumplimiento.join() === 'vuln,fin,auto,sens' && !SEC_DIM.sensibles && !SEC_DIM.legitimacion, 'el plan de acción y la ponderación por rubro también se fusionaron (los factores de ambas dimensiones)');
  ok(cul.map((q) => q.id).sort().join() === 'CUL-01,CUL-02,CUL-03,CUL-04,CUL-05,CUL-06' && cul.every((q) => !q.iS) && cul.length === 6, 'Cultura tiene 6 preguntas base: la capacitación (CUL-06, antes GOB-03: cambió de código y lo guardado se traduce al abrirlo), 4 nuevas y la revisión de mejoras (CUL-05)');
  ok(Q.length === 62 && Q.filter((q) => !q.iS).length === 55 && Q.filter((q) => q.iS).length === 7, 'hay 62 preguntas: 55 base (41 + 10 que faltaban respecto del Assessment de Drive + 2 de la revisión del 24-10 + 2 de la del 28-10) y 7 de profundización');
  ok(cul.every((q) => q.op.length === 4 && q.ex.length === 4 && q.ev && q.cx && q.s && q.ar && q.w >= 0.8 && q.w <= 1.3 && Array.isArray(q.fl)), 'cada pregunta de Cultura tiene cuatro respuestas, cuatro ejemplos, cómo comprobarlo, contexto legal y peso válido');
  ok(cul.every((q) => /Art/.test(q.ar) && (q.id === 'CUL-06' || /buena práctica|14 sexies|14 quinquies/.test(q.ar))) && cul.every((q) => /no exige|voluntari|exige/.test(q.cx)), 'las preguntas nuevas dicen si la ley lo exige o es buena práctica (el modelo de prevención es voluntario)');
  ok(cul.every((q) => !q.fl.length) && Q.find((q) => q.id === 'CUL-06').dm === 'cultura', 'ninguna pregunta de Cultura genera alerta crítica (la ley no exige capacitar)');
  ok(Array.isArray(A.cultura.ac) && A.cultura.ac.length >= 4 && A.cultura.ac.every((a) => a.t && a.p && a.r) && A.cultura.e && !A.gobernanza.ac.some((a) => /capacitación periódica/.test(a.t)) && A.gobernanza.ac.length >= 4, 'Cultura tiene su plan de acción y la acción de capacitación salió de Gobierno y liderazgo');
  ok(CL.some((c2) => c2.qs.includes('CUL-01') && c2.qs.includes('CUL-02') && c2.qs.includes('CUL-06')) && CL.some((c2) => c2.qs.includes('CUL-03') && c2.qs.includes('CUL-04') && /voluntario/.test(c2.ob)), 'las preguntas de Cultura alimentan el semáforo de obligaciones (el modelo de prevención se marca como voluntario)');
  ok(SEC_DIM.cultura && SEC_DIM.cultura.length > 0 && EF['CUL-01'] && EF['CUL-04'], 'Cultura entra en la ponderación sectorial y en la hoja de ruta');
  // el puntaje
  const arm = (f) => { const e = new E2(); e.p = {}; Q.filter((q) => !q.iS).forEach((q, i) => { e.a[q.id] = f(q, i); }); return e; };
  ok(arm(() => 3).sc().g === 100 && arm(() => 0).sc().g === 0 && arm((q) => (q.dm === 'cultura' ? 0 : 3)).sc().g < 100 && arm((q) => (q.dm === 'cultura' ? 0 : 3)).sc().d.cultura === 0, 'todo en 3 vale 100; sin Cultura el puntaje baja y la dimensión vale 0');
  const antes = new E2(); antes.cargar({ perfil: {}, respuestas: Object.fromEntries(Q.filter((q) => !q.iS && q.dm !== 'cultura').map((q) => [q.id, 3]).concat([['CUL-06', 3]])) });
  ok(antes.a['CUL-06'] === 3 && antes.sc().d.cultura === 100 && antes.sc().d.gobernanza === 100 && antes.nx().dm === 'cultura' && antes.pg().d < antes.pg().t, 'una sesión guardada conserva su respuesta de capacitación (ahora en Cultura) y queda pendiente lo nuevo');
  ok(new RegExp('en ' + D.length + ' dimensiones').test(ih) && /<strong>8<\/strong> dimensiones/.test(ih) && !/\b9 dimensiones/.test(ih), 'la portada dice ocho dimensiones');
  ok(/\$\{D\.length\} dimensione/.test(leer13('public/app.js')) && !/las 8 dimensiones/.test(leer13('public/app.js')), 'el texto de resultados cuenta las dimensiones en vez de decir 8');
}

seccion('22. Presencia: quién está conectado en la reunión en vivo');
{
  const raiz14 = path.resolve(path.dirname(file), '..');
  const leer14 = (f) => fs.readFileSync(path.join(raiz14, f), 'utf8').replace(/\r\n/g, '\n');
  const vj = leer14('public/vivo.js'), sj = leer14('public/sesiones.js'), ng = leer14('public/nube.js'), np = leer14('public/nube-prueba.js'), rg = leer14('firestore.d360.rules'), cs = leer14('public/styles.css'), pj = leer14('public/pizarra.js');
  // cliente
  ok(/id="vh-quien"/.test(vj) && /Participa como <strong>/.test(vj) && /vivoCambiarNombre/.test(vj), 'el cliente ve en su pantalla una línea «Participa como <su nombre>» con la opción de cambiarlo (en el celular el nombre de la barra superior no cabe)');
  ok(/Escriba su nombre para participar/.test(vj), 'si aún no escribió su nombre, la línea se lo pide');
  ok(/quien\(\); lucide\.createIcons\(\)/.test(vj) && /esc\(p\.n\)/.test(vj) && /esc\(p\.c\)/.test(vj), 'la línea se actualiza con cada cambio de pregunta y el nombre y el cargo se escapan');
  ok(/const pid = Array\.from\(crypto\.getRandomValues\(new Uint8Array\(20\)\)/.test(vj) && !/localStorage\.setItem\([^)]*pid/.test(vj), 'cada dispositivo usa un código al azar de 20 letras o números que no se guarda en el equipo');
  ok(/const latir = \(\) => \{ if \(salio\) return; N\.vivoLatido\(tk\); if \(N\.vivoPresente && PZ\.persona && PZ\.persona\.n\) N\.vivoPresente\(tk, pid, PZ\.persona\); \}/.test(vj) && /hb = setInterval\(latir, 25000\)/.test(vj) && /visibilitychange', \(\) => \{ if \(!document\.hidden\) latir\(\)/.test(vj), 'el dispositivo avisa su nombre al entrar, cada 25 segundos y al volver a la pestaña');
  ok(/vivoCambiarNombre = \(\) => PZ\.pedirPersona\(true\)\.then\(\(\) => \{ barra\(\); quien\(\); latir\(\); \}\)/.test(vj), 'al cambiar el nombre, se actualiza la pantalla y se avisa al consultor');
  // datos
  const exp = (src) => ['vivoPresente', 'vivoPresentes', 'vivoPresentesLimpiar'].every((f) => new RegExp('export (async )?function ' + f + '\\b').test(src));
  ok(exp(ng) && exp(np), 'la capa de datos (nube y modo de prueba) tiene las tres funciones de presencia');
  ok(/collection\(db, 'en_vivo', tk, 'presentes'\)/.test(ng) && /\{ n: persona\.n, \.\.\.\(persona\.c \? \{ c: persona\.c \} : \{\}\), t: F\.serverTimestamp\(\) \}/.test(ng), 'en la nube cada presencia guarda solo nombre, cargo y la hora del servidor');
  // consultor
  ok(/presentes\.filter\(\(p\) => p\.n && Date\.now\(\) - \(\+p\.t \|\| 0\) < 70000\)/.test(sj) && /new Map\(.*p\.n\.toLowerCase\(\) \+ '\|' \+ \(p\.c \|\| ''\)\.toLowerCase\(\)/.test(sj), 'el consultor considera conectado a quien avisó en los últimos 70 segundos (el aviso es cada 25) y cuenta una sola vez a la misma persona aunque recargue o use dos dispositivos');
  ok(/pr\.length === 1 \? 'Conectado: ' \+ pr\[0\]\.n\.split\(' '\)\[0\]/.test(sj) && /pr\.length \+ ' conectados'/.test(sj) && /'Cliente conectado'/.test(sj) && /'En vivo · esperando al cliente'/.test(sj), 'el botón dice «Conectado: <nombre>», «N conectados», «Cliente conectado» (sin nombre aún) o «esperando al cliente»');
  ok(/class="dv-pres"/.test(sj) && /esc\(p\.n\)/.test(sj) && /Hay ' \+ pr\.length \+ ' personas conectadas/.test(sj), 'el diálogo lista a las personas conectadas, con el nombre escapado');
  ok(/N\.vivoPresentes\(en\.viv\.token/.test(sj) && /vivoPresentesLimpiar\(en\.viv\.token\)/.test(sj) && /if \(presOff\) \{ presOff\(\); presOff = null; \} presentes = \[\];\s*PZ\.vivo\(null\)/.test(sj), 'el consultor escucha las presencias mientras dura la reunión y las borra al terminarla');
  // reglas
  ok(/match \/presentes\/\{pid\}/.test(rg) && /allow get, list: if esConsultor\(\);/.test(rg.slice(rg.indexOf('match /presentes/'))) && /request\.resource\.data\.t == request\.time/.test(rg) && /hasOnly\(\['n', 'c', 't'\]\)/.test(rg), 'las reglas permiten a un cliente escribir solo su presencia (nombre, cargo y hora del servidor) y solo el consultor las lee');
  ok(/function enlaceVigente\(\)/.test(rg) && rg.indexOf('function enlaceVigente()') < rg.indexOf('match /presentes/') && (rg.match(/function enlaceVigente\(\)/g) || []).length === 1, 'enlaceVigente está definida una sola vez, a nivel de en_vivo, y la usan la pizarra y las presencias');
  // error del nombre: el atributo hidden debe ocultar siempre
  ok(/\[hidden\]\{display:none!important\}/.test(cs) && /er\.hidden = true/.test(pj), 'un elemento con hidden nunca se muestra (el aviso «Escriba su nombre» aparecía antes de escribir)');
}

seccion('23. Menú lateral del consultor');
{
  const raiz15 = path.resolve(path.dirname(file), '..');
  const leer15 = (f) => fs.readFileSync(path.join(raiz15, f), 'utf8').replace(/\r\n/g, '\n');
  const lj = leer15('public/lateral.js'), ih = leer15('public/index.html'), cs = leer15('public/styles.css'), aj = leer15('public/app.js');
  const todo = ['app.js', 'ruta.js', 'pizarra.js', 'sesiones.js', 'vivo.js'].map((f) => leer15('public/' + f)).join('\n');
  // estructura
  ok(/<aside class="lat-menu" id="sb" aria-label="Menú del consultor" hidden><\/aside>/.test(ih) && /<div class="sb-vel" id="sb-vel" hidden><\/div>/.test(ih) && /<button type="button" class="sb-burger" id="sb-burger" aria-label="Abrir el menú" aria-expanded="false" aria-controls="sb" hidden>/.test(ih), 'la página tiene el menú lateral, su fondo y el botón que lo abre en pantallas angostas, ocultos hasta que haya una cuenta de consultor');
  ok(/<script src="sesiones\.js"><\/script>[\s\S]*<script src="lateral\.js"><\/script>\s*<script src="tour\.js"><\/script>\s*<\/body>/.test(ih), 'lateral.js se carga al final, después de la lógica que usa');
  ok(/if\(window\.sbActualizar\)setTimeout\(window\.sbActualizar,0\);/.test(aj), 'cada cambio de pantalla actualiza el menú');
  // cada opción llama a una función que existe
  const llamadas = ['dash', 'nueva', 'edt', 'tix', 'rq', 'sr', 'ss', 'pzDlg', 'vivoDlg', 'metDlg', 'cmp', 'docDlg', 'salir'];
  ok(llamadas.every((f) => new RegExp('(function ' + f + '[(]|window[.]' + f + ' =)').test(todo)), 'todas las funciones que llama el menú existen (' + llamadas.join(', ') + ')');
  ok(llamadas.every((f) => lj.includes(f + '(') || (f === 'salir' && lj.includes('window.salir'))), 'el menú usa cada una de esas funciones: no tiene lógica propia');
  // quién lo ve
  ok(/const visible = \(\) => !!usuario\(\) && !hayCliente\(\) && !\['s0', 'se', 'sv', ''\]\.includes\(pantalla\(\)\)/.test(lj) && /modo === 'cliente' \|\| modo === 'invitado'/.test(lj) && /window\.pzUsuario/.test(lj), 'solo se muestra con una cuenta de consultor, y no en el ingreso, los avisos ni la vista del cliente');
  ok(/const enSesion = \(\) => typeof en !== 'undefined' && !!en\.sid && !en\.ro && typeof modo !== 'undefined' && modo === 'auditor'/.test(lj), 'las opciones de la sesión solo aparecen con una sesión abierta y editable');
  // contenido
  const ids = [...lj.matchAll(/\{ id: '(\w+)', ic: '([\w-]+)', t: /g)].map((m) => m[1]);
  ok(['ses', 'new', 'preg', 'idx', 'res', 'hoja', 'evo', 'pz', 'viv', 'cmp', 'inf', 'act', 'pdf', 'met'].every((i) => ids.includes(i)) && new Set(ids).size === ids.length, 'el menú tiene Sesiones, Nueva sesión, Preguntas, Índice, Resultados, Hoja de ruta, Evolución, Pizarra, Reunión en vivo, Compartir, Informe ejecutivo, Acta, PDF y Cómo se calcula, sin repetir');
  ok(/id="sb-tema"|id="sb-tema"/.test(lj) && /Cerrar sesión/.test(lj) && /sb-cuenta/.test(lj) && /Consultor/.test(lj) && /avatarHtml\(nom, u\.foto\)/.test(lj), 'tiene la cuenta (foto, nombre y correo), el cambio de tema y cerrar sesión');
  ok(/off: \(\) => !respondidas\(\)/.test(lj) && /b\.disabled = off/.test(lj), 'Resultados, Hoja de ruta, Evolución y los documentos se desactivan mientras no haya respuestas');
  ok(/badge: \(\) => \{ try \{ const p = en\.pg\(\); return p\.d \+ '\/' \+ p\.t;/.test(lj) && /ruta\(en\)\.items\.length/.test(lj) && /\(en\.rv \|\| \[\]\)\.length/.test(lj) && /#bpz \.pz-cnt/.test(lj) && /punto: \(\) =>/.test(lj), 'las insignias muestran el avance, las iniciativas, las revisiones, los comentarios de la pizarra y si el cliente está conectado');
  // accesibilidad
  ok(/<nav class="sb-nav" aria-label="Menú principal">/.test(lj) && /aria-labelledby="sb-sec-\$\{i\}"/.test(lj) && /setAttribute\('aria-current', 'page'\)/.test(lj) && /b\.title = t; b\.setAttribute\('aria-label', t\)/.test(lj), 'es una navegación con nombre, cada grupo tiene su título, la opción actual se marca con aria-current y cada botón tiene nombre aunque solo se vean íconos');
  ok(/aria-expanded/.test(lj) && /aria-pressed/.test(lj) && /e\.key === 'Escape'/.test(lj) && /bu\.focus\(\)/.test(lj), 'los botones del menú informan su estado y Escape cierra el cajón devolviendo el foco');
  ok(/try \{ m = localStorage\.getItem\(LS\); \} catch/.test(lj) && /try \{ localStorage\.setItem\(LS, v \? 'mini' : 'full'\); \} catch/.test(lj), 'recordar si el menú está contraído no falla sin almacenamiento');
  // estilos
  ok(/\.lat-menu\{position:fixed;[^}]*backdrop-filter:blur\(22px\) saturate\(160%\)/.test(cs) && /\.sb-hr\{[^}]*linear-gradient\(90deg,transparent/.test(cs) && /\.sb-glow\{/.test(cs), 'el menú es un panel de vidrio flotante con franja de luz y líneas divisorias que se desvanecen');
  ok(/@media\(min-width:1100px\)\{\s*body\.con-sb\{padding-left:calc\(var\(--sb-w\) \+ 28px\)/.test(cs) && /@media\(max-width:1099px\)\{\s*\.lat-menu\{transform:translateX\(/.test(cs), 'en escritorio el contenido deja lugar al menú; en pantallas angostas es un cajón');
  ok(/@media\(min-width:1100px\)\{\s*body\.sb-mini \.lat-menu\{width:var\(--sb-mini\)/.test(cs) && !/@media\(max-width:1099px\)[^@]*sb-mini[^@]*display:revert/.test(cs), 'la versión de solo íconos existe solo en escritorio: el cajón siempre muestra los nombres');
  ok(/\.sb-it:focus-visible[^{]*\{outline/.test(cs) && /prefers-reduced-motion:reduce\)\{\.lat-menu,body\.con-sb\{transition:none\}/.test(cs) && /@media print\{\.lat-menu,\.sb-vel,\.sb-burger\{display:none!important\}body\.con-sb\{padding-left:0!important\}\}/.test(cs), 'el foco es visible, respeta «reducir movimiento» y el menú no sale en el PDF');
}

seccion('24. Tour guiado para el consultor y para el cliente');
{
  const raiz16 = path.resolve(path.dirname(file), '..');
  const leer16 = (f) => fs.readFileSync(path.join(raiz16, f), 'utf8').replace(/\r\n/g, '\n');
  const tj = leer16('public/tour.js'), ih = leer16('public/index.html'), cs = leer16('public/styles.css'), lj = leer16('public/lateral.js');
  const fuentes = ['app.js', 'ruta.js', 'servicio.js', 'pizarra.js', 'sesiones.js', 'vivo.js', 'lateral.js'].map((f) => leer16('public/' + f)).join('\n') + ih;
  // los recorridos: se cargan en un contexto aparte para revisar su contenido real
  const m = tj.match(/const R = \{([\s\S]*?)\n  \};\n\n  \/\/ ── estado y elementos/);
  ok(!!m, 'el archivo define los recorridos');
  const R = vm.runInNewContext('(function(){ const menu = () => null, q = () => null; return {' + m[1] + '\n }; })()');
  const nombres = Object.keys(R);
  ok(['panel', 'sesion', 'resultados', 'invitado', 'cliente'].every((k) => nombres.includes(k)) && nombres.length === 5, 'hay cinco recorridos: panel, sesión y resultados del consultor, y reunión en vivo y resultados del cliente');
  ok(nombres.every((k) => R[k].nombre && R[k].pasos.length >= 6 && R[k].pasos.length <= 9 && R[k].pasos.every((p) => p.t && p.x && p.t.length <= 40 && p.x.length >= 40 && p.x.length <= 260)), 'cada recorrido tiene entre 6 y 9 pasos, con un título corto y una explicación breve');
  ok(nombres.every((k) => R[k].pasos.filter((p) => !p.sel).length <= 2), 'solo la bienvenida y el cierre pueden no apuntar a un elemento');
  // los elementos a los que apuntan existen en la aplicación
  const sels = [...tj.matchAll(/q\('([^']+)'\)|menu\('([^']+)'\)/g)].map((x) => x[1] || x[2]);
  const existe = (s) => s.split(/[\s>]+/).every((p) => {
    const id = p.match(/#([\w-]+)/), cl = [...p.matchAll(/\.([\w-]+)/g)].map((x) => x[1]), at = p.match(/data-id="(\w+)"/);
    return (!id || fuentes.includes(id[1])) && cl.every((c2) => fuentes.includes(c2)) && (!at || lj.includes("id: '" + at[1] + "'"));
  });
  ok(sels.length >= 20 && sels.every(existe), 'todos los elementos que resalta el tour existen en la aplicación (' + sels.length + ' selectores)');
  // lo que dicen coincide con la aplicación
  const todoTxt = JSON.stringify(R);
  ok(/1 a 4 elige y Enter avanza/.test(todoTxt) && /hasta 5 MB/.test(todoTxt) && /Ctrl\+V/.test(todoTxt), 'el tour menciona los atajos y límites reales (teclas 1 a 4, Enter, Ctrl+V y 5 MB)');
  ok(/no se muestran puntajes/.test(JSON.stringify(R.invitado)), 'el tour del invitado aclara que no verá puntajes durante la reunión (como ocurre en la aplicación)');
  ok(/3, 6 y 12 meses/.test(JSON.stringify(R.resultados)) && /cuatro etapas/.test(JSON.stringify(R.resultados)), 'el tour de resultados explica la evolución (3, 6 y 12 meses) y las cuatro etapas de la hoja de ruta');
  // quién ve cuál
  ok(/if \(m === 'invitado'\) return s === 'sv' \? 'invitado' : ''/.test(tj) && /if \(m === 'cliente'\) return s === 's3' \? 'cliente' : ''/.test(tj) && /if \(!usuario\(\)\) return ''/.test(tj) && /s === 'sd' \? 'panel' : s === 's2' \? 'sesion' : s === 's3' \? 'resultados' : ''/.test(tj), 'cada pantalla tiene su recorrido: el invitado ve el de la reunión, el lector de resultados el suyo, y el consultor el del panel, la sesión o los resultados');
  // arranque y repetición
  ok(/const visto = \(c\) => \{ try \{ return localStorage\.getItem\(LS\(c\)\) === V; \} catch/.test(tj) && /const marcar = \(c\) => \{ try \{ localStorage\.setItem\(LS\(c\), V\); \} catch/.test(tj), 'recordar que ya lo vio no falla sin almacenamiento');
  ok(/if \(!c \|\| activo \|\| visto\(c\)\) return;/.test(tj) && /document\.querySelector\('dialog\[open\]'\)\) return/.test(tj) && /\+\+estable >= 3/.test(tj), 'se muestra solo la primera vez, no mientras hay un diálogo abierto (por ejemplo, el del nombre) y cuando la pantalla ya está estable');
  ok(/marcar\(activo\.ctx\); clearInterval\(seguir\)/.test(tj), 'terminar o saltar el recorrido lo marca como visto');
  ok(/id="tour-btn"[^>]*hidden/.test(ih) && /b\.hidden = !\(R\[ctx\] && \(m === 'cliente' \|\| m === 'invitado'\)\)/.test(tj), 'el cliente y el invitado tienen un botón «Tour» en la barra superior para repetirlo');
  ok(/id="sb-tour"/.test(lj) && /window\.tourIniciar\(null, true\)/.test(lj), 'el consultor lo repite desde «Tour de esta pantalla» en el menú lateral');
  ok(/window\.tourIniciar = iniciar/.test(tj) && /iniciar\(ctx, manual\)/.test(tj), 'el recorrido se puede iniciar a mano');
  // robustez
  ok(/while \(i >= 0 && i < pasos\.length && pasos\[i\]\.sel && !objetivo\(pasos\[i\]\)\) i \+= dir/.test(tj), 'si un elemento no está en pantalla (por ejemplo, sin sesiones o con el menú oculto), el paso se salta');
  ok(/const menu = \(s\) => \{ const el = q\(s\); return visible\(el\) \? el : q\('#sb-burger'\); \}/.test(tj), 'en pantallas angostas, los pasos del menú apuntan al botón que lo abre');
  // accesibilidad
  ok(/role="dialog" aria-modal="true" aria-labelledby="tr-t" aria-describedby="tr-x"/.test(tj) && /aria-live="polite"/.test(tj) && /aria-hidden="true"/.test(tj), 'la tarjeta es un diálogo con título y descripción, anuncia el paso y oculta el foco decorativo a los lectores de pantalla');
  ok(/e\.key === 'Escape'/.test(tj) && /ArrowRight/.test(tj) && /ArrowLeft/.test(tj) && /e\.key === 'Tab'/.test(tj) && /previoFoco\.focus/.test(tj) && /\$\('tr-n'\)\.focus/.test(tj), 'se usa con el teclado: flechas, Escape, Tab dentro de la tarjeta, foco al abrir y al cerrar');
  ok(/behavior: RM\(\) \? 'auto' : 'smooth'/.test(tj) && /prefers-reduced-motion:reduce\)\{\.tr-foco,\.tr-pt i\{transition:none\}\}/.test(cs), 'respeta «reducir movimiento»');
  ok(/@media print\{\.tr,\.tour-btn\{display:none!important\}\}/.test(cs) && /\.tr\{position:fixed;inset:0;z-index:300\}/.test(cs) && /\.tr-card\.tr-hoja\{/.test(cs), 'no sale en los PDF, queda sobre el menú y en el celular la tarjeta es una hoja inferior');
  ok(!/https?:\/\//.test(tj) && !/import\(/.test(tj), 'no carga nada externo');
}

seccion('25. Menú lateral y barra superior: estilos sin choques con el resto de la aplicación');
{
  const raiz17 = path.resolve(path.dirname(file), '..');
  const leer17 = (f) => fs.readFileSync(path.join(raiz17, f), 'utf8').replace(/\r\n/g, '\n');
  const cs = leer17('public/styles.css'), ih = leer17('public/index.html'), aj = leer17('public/app.js');
  const iM = cs.indexOf('/* ── menú lateral del consultor');
  ok(iM > 0, 'el bloque del menú lateral existe');
  // la clase «sb» ya la usan las acciones del plan: el menú no puede definir reglas para ese nombre
  const antes = cs.slice(0, iM), despues = cs.slice(iM);
  ok(/class="sb"/.test(aj) && /\.sb\{flex:1\}/.test(antes), 'las acciones del plan de acción ya usan la clase «sb»');
  ok(!/(^|[^\w-])\.sb([^\w-]|$)/.test(despues), 'los estilos nuevos (menú, tour, barra superior) no definen reglas para la clase «sb»');
  // ningún nombre de clase del menú o del tour se usa ya en el resto de la aplicación
  const nuevas = [...new Set([...despues.matchAll(/\.((?:sb|tr|lat|tour)-[\w-]+)/g)].map((m) => m[1]))];
  ok(nuevas.length > 30 && nuevas.every((c2) => !new RegExp('\.' + c2.replace(/-/g, '\-') + '(?![\w-])').test(antes)), 'ninguno de los ' + nuevas.length + ' nombres de clase del menú y del tour ya estaba definido en la aplicación');
  ok(/<aside class="lat-menu" id="sb"/.test(ih) && !/<aside class="sb"/.test(ih), 'el menú usa la clase «lat-menu»');
  // el PDF no oculta nada del informe
  const pr = [...despues.matchAll(/@media print\{([^}]*)\}/g)].map((m) => m[1]).join(' ');
  ok(!/(^|[,\s])\.sb[,{\s]/.test(pr), 'las reglas de impresión del menú no ocultan las acciones del plan');
  // barra superior de vidrio
  ok(/\.topbar\{top:calc\(10px \+ env\(safe-area-inset-top,0px\)\);margin:10px 12px 0;[^}]*border-radius:22px;/.test(despues) && /\.topbar[^{]*\{[^}]*backdrop-filter:blur\(22px\) saturate\(160%\)/.test(despues) && /\.topbar::before\{content:"";position:absolute;inset:0;border-radius:inherit;[^}]*z-index:-1/.test(despues), 'la barra superior es un panel de vidrio flotante con franja de luz, igual que el menú lateral');
  ok(/\.topbar::after\{[^}]*background:var\(--nv-h,/.test(despues) && /\.nvbar\{top:calc\(82px/.test(despues), 'el color del nivel se ve como una línea de luz en el borde inferior y la barra flotante del nivel queda debajo');
  ok(/body\.con-sb \.topbar\{margin-left:0\}/.test(despues) && /@media\(max-width:640px\)\{\.topbar\{margin:8px 8px 0/.test(despues), 'la barra superior se alinea con el contenido junto al menú y se ajusta en el celular');
}

seccion('26. Rediseño de vidrio en toda la aplicación');
{
  const raiz18 = path.resolve(path.dirname(file), '..');
  const leer18 = (f) => fs.readFileSync(path.join(raiz18, f), 'utf8').replace(/\r\n/g, '\n');
  const cs = leer18('public/styles.css'), ih = leer18('public/index.html'), lj = leer18('public/lateral.js');
  const i = cs.indexOf('Rediseño: el lenguaje de vidrio'), r = cs.slice(i);
  ok(i > 0, 'el bloque del rediseño existe, al final de los estilos (así sobrescribe lo anterior)');
  // tokens para los tres contextos de tema
  const toks = ['--glass-bg', '--glass-bg-2', '--glass-bd', '--glass-sh', '--fondo-base', '--fondo-a', '--fondo-b', '--fondo-c', '--fondo-luz'];
  const claro = r.slice(0, r.indexOf('@media(prefers-color-scheme:dark)')), osc = r.slice(r.indexOf('@media(prefers-color-scheme:dark)'), r.indexOf(':root[data-theme="dark"]')), forz = r.slice(r.indexOf(':root[data-theme="dark"]'), r.indexOf('body{background-color'));
  ok(toks.every((k) => claro.includes(k + ':')) && toks.every((k) => osc.includes(k + ':')) && toks.every((k) => forz.includes(k + ':')), 'los tokens del vidrio y del fondo están definidos para el tema claro, el oscuro por preferencia del sistema y el oscuro elegido a mano');
  ok(/:root:not\(\[data-theme="light"\]\)/.test(osc), 'el tema oscuro por preferencia del sistema respeta la elección de tema claro');
  ok(/--r:26px;--rm:18px;--rs:12px;/.test(claro), 'las esquinas son más redondeadas, como en el menú');
  // fondo y paneles
  ok(/body\{background-color:var\(--fondo-base\);background-attachment:fixed;\s*background-image:radial-gradient\([^;]*linear-gradient\(118deg/.test(r), 'el fondo es una malla de degradados con una franja de luz, igual que el menú');
  ok(/body\.nv0,body\.nv1,body\.nv2,body\.nv3,body\.nv4\{background-color:color-mix\(in srgb,var\(--nv-soft\) 26%,var\(--fondo-base\)\)\}/.test(r), 'el color del nivel tiñe el fondo solo un poco');
  ok(/\.ob-card,\.qc,\.rs,\.tb,\.idxp,dialog\.dlg\{background:var\(--glass-bg\);border:1px solid var\(--glass-bd\);box-shadow:var\(--glass-sh\);-webkit-backdrop-filter:var\(--glass-blur\);backdrop-filter:var\(--glass-blur\)\}/.test(r), 'los paneles grandes (tarjetas, preguntas, secciones de resultados, pestañas, diálogos) son de vidrio');
  ok(/\.pp,\.sc\{background:color-mix\(in srgb,var\(--nv-soft\) 40%,var\(--glass-bg\)\)/.test(r) && /\.nvbar\{background:color-mix\(in srgb,var\(--nv-soft\) 62%,var\(--glass-bg\)\)/.test(r), 'el panel de nivel, las sesiones y la barra del nivel son de vidrio teñido con el color del nivel');
  ok(/\.btn-go,\.be-p\{background:var\(--btn-grad\)/.test(r) && /--btn-grad:linear-gradient\(135deg,#27DDB8,#00A98A\)/.test(r) && /\.tbtn\.active\{background:var\(--btn-grad\)/.test(r), 'el botón principal y la pestaña activa usan el degradado verde azulado');
  ok(/dialog\.dlg::backdrop\{background:rgba\(5,10,24,\.5\);-webkit-backdrop-filter:blur\(8px\)/.test(r), 'detrás de un diálogo, la pantalla se desenfoca');
  // el PDF no cambia
  ok(/@media print\{\s*:root\{--glass-bg:#fff;--glass-bg-2:#fff;--glass-bd:#D9E1DF;--glass-sh:none;--glass-blur:none\}\s*body\{background:#fff!important\}/.test(r), 'al imprimir, el vidrio y el fondo se anulan: el PDF sigue en blanco');
  ok(/\.be\.be-p\{background:var\(--btn-grad\);border-color:transparent;color:#04201B/.test(cs.slice(cs.indexOf('Rediseño: el lenguaje de vidrio'))), 'un botón principal (.be.be-p) conserva el degradado: el estilo de vidrio de .be no lo pisa');
  // contraste del texto sobre el botón de degradado: el texto es casi negro sobre verdes claros
  const lum = (h) => { const c = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  ok(cr('#04201B', '#27DDB8') >= 7 && cr('#04201B', '#00A98A') >= 4.5, 'el texto de los botones con degradado cumple el contraste (' + cr('#04201B', '#27DDB8').toFixed(1) + ':1 y ' + cr('#04201B', '#00A98A').toFixed(1) + ':1)');
  // barra superior: contexto y celular
  ok(/<div class="topbar-ctx" id="tb-ctx" aria-live="polite"><small id="tb-ctx-s"><\/small><strong id="tb-ctx-t"><\/strong><\/div>/.test(ih) && /body\.con-sb \.topbar-ctx\{display:flex\}/.test(r), 'con el menú lateral, la barra superior muestra dónde está el consultor');
  ok(/pa === 'sd' \? \['Panel del consultor', 'Sesiones de diagnóstico'\]/.test(lj) && /pa === 's2' \? \['Sesión · ' \+ emp, 'Preguntas'\]/.test(lj) && /pa === 's3' \? \['Sesión · ' \+ emp, 'Resultados'\]/.test(lj), 'el contexto cambia con la pantalla (panel, nueva sesión, preguntas y resultados)');
  ok(/@media\(max-width:520px\)\{\s*\.topbar\{gap:8px[^}]*\}\s*\.topbar-badge\{display:none\}/.test(r) && /body\.con-sb \.uout\{display:none\}/.test(r), 'en el celular la barra superior muestra solo lo imprescindible');
}

seccion('27. Servicio contratado: paquetes, estados, hitos y solicitudes del cliente');
{
  const raiz19 = path.resolve(path.dirname(file), '..');
  const leer19 = (f) => fs.readFileSync(path.join(raiz19, f), 'utf8').replace(/\r\n/g, '\n');
  const sj = leer19('public/servicio.js'), aj = leer19('public/app.js'), ih = leer19('public/index.html'), ss = leer19('public/sesiones.js'), lj = leer19('public/lateral.js'), ng = leer19('public/nube.js'), np = leer19('public/nube-prueba.js'), rg = leer19('firestore.d360.rules'), cs = leer19('public/styles.css');
  const sb = sandbox;

  // ── catálogo: coincide con la oferta del sitio ──
  ok(SRV_ORD.join() === 'inicia,evalua,acompana,implementa' && Object.keys(SRV_P).sort().join() === 'acompana,combo,evalua,implementa,inicia', 'hay cinco paquetes: Inicia, Evalúa, Combo, Acompaña e Implementa');
  ok(SRV_P.inicia.n === 'D360° Inicia' && SRV_P.evalua.n === 'D360° Evalúa' && SRV_P.acompana.n === 'D360° Acompaña' && SRV_P.implementa.n === 'D360° Implementa' && /Combo D360° Inicia \+ Evalúa/.test(SRV_P.combo.n), 'los nombres son los del sitio');
  ok(Object.values(SRV_P).every((p) => p.n && p.tag && p.nivel >= 1 && p.nivel <= 4 && p.incl.length >= 2 && p.hitos.length >= 2 && p.hitos.every((h) => h.length === 2 && h[1].length > 15)), 'cada paquete tiene su descripción, su nivel y sus hitos');
  ok(SRV_P.inicia.nivel === 1 && SRV_P.evalua.nivel === 2 && SRV_P.combo.nivel === 2 && SRV_P.acompana.nivel === 3 && SRV_P.implementa.nivel === 4, 'los niveles van de 1 (Inicia) a 4 (Implementa); el Combo equivale a Evalúa');
  ok(/Plan de adecuación a 3 a 12 meses/.test(SRV_P.inicia.incl.join(' ')) && /Inventario de sistemas y tratamientos/.test(SRV_P.evalua.incl.join(' ')) && /Revisión de contratos con terceros/.test(SRV_P.evalua.incl.join(' ')) && /Requiere D360° Evalúa aprobado/.test(SRV_P.implementa.incl.join(' ')), 'el Inicia incluye el plan de adecuación (como dice el sitio) y el Evalúa agrega inventario y contratos con terceros; el Implementa requiere un Evalúa aprobado');
  ok(!/\bUF\b|\$\s?\d|CLP/.test(sj), 'la aplicación no muestra precios (viven en el sitio)');
  ok(SRV_SOLICITABLES.join() === 'evalua,acompana,implementa', 'el cliente solo puede pedir Evalúa, Acompaña o Implementa');
  ok(Object.keys(SRV_E).join() === 'propuesta,aceptada,activa,entregada' && SRV_ACT.join() === 'activa,entregada', 'los estados son propuesta, aceptada, activa y entregada; solo activa y entregada cuentan como contratado');

  // ── lo que viene de la base de datos nunca se usa tal cual ──
  const L = sb.srvLimpio;
  ok(L(null) === null && L({}) === null && L({ paquete: 'gratis' }) === null && L('x') === null && L([]) === null, 'un servicio vacío o con un paquete inventado se descarta');
  const bueno = L({ paquete: 'evalua', estado: 'activa', ref: { n: 'x'.repeat(200), u: 'https://drive.google.com/file/d/abc' }, hitos: { anticipo: 1790000000000, inventario: 1790100000000, inexistente: 5, informe: 'no' }, por: 'y'.repeat(200), en: 1790000000000 });
  ok(bueno.paquete === 'evalua' && bueno.estado === 'activa' && bueno.ref.n.length === 80 && bueno.ref.u === 'https://drive.google.com/file/d/abc' && bueno.por.length === 80 && Object.keys(bueno.hitos).sort().join() === 'anticipo,inventario', 'se limitan los largos y solo se conservan los hitos válidos del paquete, con fecha numérica');
  ok(L({ paquete: 'inicia', estado: 'pagado' }).estado === 'propuesta' && L({ paquete: 'inicia' }).estado === 'propuesta', 'un estado desconocido queda como propuesta');
  ok(['javascript:alert(1)', 'http://drive.google.com/x', 'https://a b.cl', 'data:text/html,x', 'https://', "https://x.cl/\"onclick=\"1", 'ftp://x.cl/a'].every((u) => L({ paquete: 'inicia', ref: { u } }).ref.u === ''), 'solo se acepta un enlace https sin espacios ni comillas (nada de javascript:, http: ni data:)');
  ok(L({ paquete: 'inicia', hitos: { anticipo: -5, kickoff: 0, dashboard: NaN } }).hitos && Object.keys(L({ paquete: 'inicia', hitos: { anticipo: -5, kickoff: 0, dashboard: NaN } }).hitos).length === 0, 'una fecha de hito inválida se descarta');
  const pubS = sb.srvPublico(bueno);
  ok(JSON.stringify(pubS) === '{"paquete":"evalua","estado":"activa"}' && sb.srvPublico(null) === null && sb.srvPublico({ paquete: 'x' }) === null, 'al cliente solo viaja el paquete y el estado (nunca el contrato, los hitos ni quién lo registró)');

  // ── qué tiene el cliente en cada caso ──
  const S = (paquete, estado) => ({ paquete, estado, ref: { n: '', u: '' }, hitos: {}, por: '', en: 0 });
  const inc = (x) => [...sb.srvIncluidos(x)].sort().join();
  ok(inc(null) === 'inicia' && inc(S('inicia', 'activa')) === 'inicia' && inc(S('evalua', 'propuesta')) === 'inicia' && inc(S('evalua', 'aceptada')) === 'inicia', 'sin contratar, en propuesta o solo aceptado, el cliente tiene el Inicia (esta evaluación)');
  ok(inc(S('evalua', 'activa')) === 'evalua,inicia' && inc(S('combo', 'activa')) === 'evalua,inicia' && inc(S('evalua', 'entregada')) === 'evalua,inicia', 'con un Evalúa o un Combo activo tiene Inicia y Evalúa');
  ok(inc(S('acompana', 'activa')) === 'acompana,evalua,inicia' && inc(S('implementa', 'activa')) === 'evalua,implementa,inicia', 'Acompaña e Implementa suponen un Evalúa aprobado');
  ok(sb.srvNivel(null) === 1 && sb.srvNivel(S('evalua', 'activa')) === 2 && sb.srvNivel(S('combo', 'activa')) === 2 && sb.srvNivel(S('acompana', 'activa')) === 3 && sb.srvNivel(S('implementa', 'activa')) === 4 && sb.srvNivel(S('implementa', 'propuesta')) === 1, 'el nivel activo va de 1 a 4 y una propuesta no sube el nivel');
  const E = (x, p) => sb.srvEstadoDe(x, p);
  ok(E(null, 'inicia') === 'incluido' && E(null, 'evalua') === 'disponible' && E(null, 'acompana') === 'requiere' && E(null, 'implementa') === 'requiere', 'sin contratar: Inicia incluido, Evalúa disponible, y Acompaña e Implementa requieren Evalúa');
  ok(E(S('evalua', 'propuesta'), 'evalua') === 'propuesta' && E(S('evalua', 'aceptada'), 'evalua') === 'aceptado' && E(S('evalua', 'activa'), 'evalua') === 'activo' && E(S('evalua', 'entregada'), 'evalua') === 'entregado' && E(S('combo', 'propuesta'), 'evalua') === 'propuesta', 'el estado del Evalúa sigue el estado registrado (también con el Combo)');
  ok(E(S('evalua', 'activa'), 'acompana') === 'disponible' && E(S('evalua', 'activa'), 'implementa') === 'disponible' && E(S('acompana', 'activa'), 'acompana') === 'activo', 'con el Evalúa activo, Acompaña e Implementa pasan a estar disponibles');

  // ── días hábiles ──
  const dh = sb.diasHabilesDespues, f = (y, m, d) => new Date(y, m - 1, d, 9).getTime(), dia = (ms) => new Date(ms).getDay();
  ok(new Date(dh(f(2026, 11, 20), 1)).getDate() === 23 && dia(dh(f(2026, 11, 20), 1)) === 1, 'un viernes más un día hábil es el lunes');
  ok(new Date(dh(f(2026, 11, 18), 5)).getDate() === 25 && dia(dh(f(2026, 11, 18), 5)) === 3, 'un miércoles más 5 días hábiles es el miércoles siguiente');
  ok(new Date(dh(f(2026, 11, 21), 1)).getDate() === 23 && new Date(dh(f(2026, 11, 22), 1)).getDate() === 23, 'desde un sábado o un domingo, el primer día hábil es el lunes');
  ok([1, 2, 3, 4, 5, 8, 12].every((n) => { const x = dia(dh(f(2026, 11, 17), n)); return x !== 0 && x !== 6; }), 'el resultado nunca cae en fin de semana');
  const ent = f(2026, 11, 17), V = (srv, ahora) => sb.srvVentana(srv, ahora);
  const sv = { ...S('inicia', 'activa'), hitos: { informe: ent } };
  const v0 = V(sv, f(2026, 11, 18));
  ok(v0 && v0.restan === 4 && !v0.vencida && new Date(v0.limite).getDate() === 24, 'entregado el martes 17, el plazo vence el martes 24 y al día siguiente quedan 4 días hábiles');
  ok(V(sv, f(2026, 11, 24)).restan === 0 && !V(sv, f(2026, 11, 24)).vencida && V(sv, f(2026, 11, 25)).vencida, 'el último día el plazo vence hoy; al día siguiente está vencido');
  ok(V(null, ent) === null && V(S('inicia', 'activa'), ent) === null && V({ ...S('evalua', 'activa'), hitos: { informe: ent } }, ent) === null && V({ ...S('combo', 'activa'), hitos: { informe: ent } }, ent) === null, 'la cuenta regresiva solo existe para un Inicia con el informe entregado');

  // ── el motor ──
  const e1 = new E2(); e1.cargar({ perfil: {}, respuestas: {}, servicio: { paquete: 'evalua', estado: 'aceptada', ref: { n: 'P-14', u: 'javascript:alert(1)' }, hitos: { anticipo: 1790000000000 } } });
  ok(e1.srv && e1.srv.paquete === 'evalua' && e1.srv.ref.u === '' && e1.srv.hitos.anticipo === 1790000000000, 'al cargar una sesión se normaliza el servicio (un enlace peligroso se descarta)');
  ok(Object.keys(e1.pub()).sort().join() === 'perfil,respuestas,servicio' && JSON.stringify(e1.pub().servicio) === '{"paquete":"evalua","estado":"aceptada"}', 'lo publicado lleva solo el paquete y el estado');
  ok(Object.keys(new E2().pub()).sort().join() === 'perfil,respuestas' && new E2().srv === null, 'sin servicio registrado, lo publicado no cambia');
  const e2 = new E2(); e2.srv = bueno; e2.rs(); ok(e2.srv === null, 'reiniciar el motor limpia el servicio');
  const e3 = new E2(); e3.cargar(JSON.parse(JSON.stringify(e1.pub()))); ok(e3.srv && e3.srv.paquete === 'evalua' && e3.srv.estado === 'aceptada', 'el cliente carga el servicio publicado');

  // ── pantalla: pestaña «Servicio» ──
  const gid = sb.document.getElementById; sb.document.getElementById = () => ({ ...el(), options: [] });
  sb.window.srvSol = [{ id: 'a', paquete: 'evalua', nombre: 'Marcela <b>Soto</b>', cargo: 'TI', creadoEn: 1790000000000 }];
  const hc = sb.srvPanelHtml(new E2(), 'cliente'), ha = sb.srvPanelHtml(new E2(), 'auditor');
  const ev = new E2(); ev.srv = S('evalua', 'activa'); const hev = sb.srvPanelHtml(ev, 'cliente'), hea = sb.srvPanelHtml(ev, 'auditor');
  sb.window.srvEnviadas = ['evalua']; const henv = sb.srvPanelHtml(new E2(), 'cliente'); sb.window.srvEnviadas = [];
  sb.document.getElementById = gid;
  ok(/D360° Inicia<\/strong> es el punto de partida/.test(hc) && /Nivel activo: <strong>1 de 4<\/strong>/.test(hc) && SRV_ORD.every((p) => hc.includes(SRV_P[p].n)), 'el cliente ve que el Inicia es el punto de partida, su nivel (1 de 4) y los cuatro servicios');
  ok((hc.match(/srvQuiero\('evalua'\)/g) || []).length === 1 && !/srvQuiero\('acompana'\)/.test(hc) && !/srvQuiero\('implementa'\)/.test(hc) && (hc.match(/Requiere D360° Evalúa/g) || []).length >= 2, 'sin Evalúa, el cliente solo puede pedir Evalúa; Acompaña e Implementa dicen que requieren Evalúa y no tienen botón');
  ok(/srvQuiero\('acompana'\)/.test(hev) && /srvQuiero\('implementa'\)/.test(hev) && !/srvQuiero\('evalua'\)/.test(hev) && /Nivel activo: <strong>2 de 4<\/strong>/.test(hev) && /Servicio registrado: <strong>D360° Evalúa<\/strong> · Activa/.test(hev), 'con el Evalúa activo, el cliente puede pedir Acompaña o Implementa, y ya no Evalúa');
  ok(/Solicitud enviada\. Su consultor se pondrá en contacto/.test(henv) && !/srvQuiero\('evalua'\)/.test(henv), 'después de pedir avanzar, el botón se reemplaza por la confirmación');
  ok(!/srvQuiero/.test(ha) && /srvDlg\(\)/.test(ha) && /Gestionar el servicio contratado/.test(ha) && /actualizar los resultados publicados/.test(ha), 'el consultor ve el botón para gestionar el servicio, sin los botones del cliente, y que el cliente lo ve al actualizar lo publicado');
  ok(/Solicitudes del cliente/.test(ha) && /Marcela &lt;b&gt;Soto&lt;\/b&gt;/.test(ha) && !/<b>Soto<\/b>/.test(ha) && /pidió avanzar con <strong>D360° Evalúa<\/strong>/.test(ha) && !/Solicitudes del cliente/.test(hc), 'el consultor ve las solicitudes del cliente (con el nombre escapado) y el cliente no');
  ok(/Los contenidos son los de la oferta de AlignData\. El detalle, los plazos y las condiciones constan en el contrato/.test(hc), 'el texto aclara que el contrato prevalece');

  // ── pantalla: ventana del consultor ──
  ok(/function srvHitosHtml\(p, hs\)/.test(sj) && sb.srvHitosHtml('combo', { anticipo: 1790000000000 }).split('<input type="checkbox"').length - 1 === SRV_P.combo.hitos.length && /srv-h-anticipo" checked/.test(sb.srvHitosHtml('combo', { anticipo: 1790000000000 })) && sb.srvHitosHtml('', {}) === '', 'el consultor ve un hito por cada tramo del paquete, marcando los cumplidos');
  const vh = sb.srvVentanaHtml({ ...S('inicia', 'activa'), hitos: { informe: Date.now() - 86400000 } });
  ok(/Descuento del Combo/.test(vh) && /5 días hábiles desde la entrega del informe del Inicia/.test(vh) && /no considera feriados/.test(vh) && sb.srvVentanaHtml(S('evalua', 'activa')) === '', 'la ventana del descuento del Combo se muestra solo para el Inicia con el informe entregado, y avisa que no considera feriados');
  const slot = { innerHTML: '' }; sb.document.getElementById = (i) => (i === 'srv-slot' ? slot : el()); const prev = en.srv; en.srv = L({ paquete: 'evalua', estado: 'propuesta', ref: { n: '<img src=x onerror=1>' } });
  sb.srvRender(); en.srv = prev; sb.document.getElementById = gid;
  ok(/no activa nada por sí solo/.test(slot.innerHTML) && !/<img src=x/.test(slot.innerHTML) && /&lt;img src=x/.test(slot.innerHTML) && SRV_ORD.concat(['combo']).every((p) => slot.innerHTML.includes(SRV_P[p].n)) && /type="url"/.test(slot.innerHTML) && /actualice los resultados publicados/.test(slot.innerHTML), 'el formulario aclara que adjuntar un contrato no activa nada, escapa lo que se escribe y ofrece todos los paquetes');
  ok(/El enlace debe empezar con https:\/\//.test(sj) && /en\.sv\(\); srvRender\(\)/.test(sj) && /if \(typeof en === 'undefined' \|\| en\.ro \|\| !en\.sid\) return;/.test(sj) && /por: us \? \(us\.nombre \|\| us\.email \|\| ''\) : ''/.test(sj), 'guardar valida el enlace, queda constancia de quién registró y solo se puede en una sesión propia y editable');

  // ── conexión con el resto ──
  ok(/<dialog class="dlg dlg-srv" id="dlg-srv" aria-labelledby="srv-dlg-t">/.test(ih) && /<script src="ruta\.js"><\/script>\s*<script src="servicio\.js"><\/script>/.test(ih), 'la página tiene el diálogo del servicio y carga servicio.js después de ruta.js');
  ok(/\['t10','handshake','Servicio',''\]/.test(aj) && /id="t10"/.test(aj) && /srvPanelHtml\(en,modo\)/.test(aj) && /modo==='auditor'\|\|modo==='cliente'/.test(aj), 'los resultados tienen la pestaña «Servicio» para el consultor y para el cliente');
  ok(/@media print\{#t10\{display:none!important\}\}/.test(cs), 'la pestaña no sale en el PDF');
  ok(/srvEtiqueta\(s\.servicio\)/.test(ss) && /window\.srvCtx = \(\) => \(\{ N, tk \}\)/.test(ss) && /window\.srvCtx = \(\) => \(\{ N, tk: act && act\.compartido && act\.compartido\.token \}\)/.test(ss), 'cada sesión del panel muestra su servicio y el cliente y el consultor conocen su enlace para las solicitudes');
  ok(/id: 'srv', ic: 'handshake', t: 'Servicio contratado', fn: \(\) => srvDlg\(\)/.test(lj) && /window\.srvSol \|\| \[\]\)\.length/.test(lj), 'el menú lateral tiene «Servicio contratado», con el número de solicitudes pendientes');
  ok(/servicio: en\.srv \|\| null/.test(ng) && /servicio: en\.srv \|\| null/.test(np) && ['solicitar', 'solicitudesEscuchar'].every((fn) => new RegExp('export (async )?function ' + fn + '[(]').test(ng) && new RegExp('export (async )?function ' + fn + '[(]').test(np)), 'el guardado incluye el servicio y la capa de datos (nube y prueba) tiene las solicitudes');
  ok(/function servicioPub\(d\)/.test(rg) && /match \/solicitudes\/\{sid\}/.test(rg) && /paquete in \['evalua', 'acompana', 'implementa'\]/.test(rg) && /allow get, list, delete: if esConsultor\(\);/.test(rg.slice(rg.indexOf('match /solicitudes/'))), 'las reglas permiten publicar solo el paquete y el estado, y que el cliente cree (nunca lea) solicitudes de Evalúa, Acompaña o Implementa');
  ok(/srvLimpio\(d\.servicio\)/.test(aj) && /srvPublico\(this\.srv\)/.test(aj), 'el motor normaliza el servicio al cargar y publica solo lo permitido');
  // los nombres de clase nuevos no chocan con los de antes
  const bloque = cs.slice(cs.indexOf('/* ── servicio contratado ── */')), antes = cs.slice(0, cs.indexOf('/* ── servicio contratado ── */'));
  const nuevas = [...new Set([...bloque.matchAll(/\.(srv-[\w-]+|sc-srv)/g)].map((m) => m[1]))];
  ok(nuevas.length > 15 && nuevas.every((c2) => !new RegExp('\\.' + c2.replace(/-/g, '\\-') + '(?![\\w-])').test(antes)), 'ninguno de los ' + nuevas.length + ' nombres de clase nuevos ya existía');
}

seccion('28. Eliminar sesiones (consultor) y salir de la reunión (invitado)');
{
  const raiz20 = path.resolve(path.dirname(file), '..');
  const leer20 = (f) => fs.readFileSync(path.join(raiz20, f), 'utf8').replace(/\r\n/g, '\n');
  const ss = leer20('public/sesiones.js'), vj = leer20('public/vivo.js'), ng = leer20('public/nube.js'), np = leer20('public/nube-prueba.js'), rg = leer20('firestore.d360.rules'), ih = leer20('public/index.html'), pj = leer20('public/pizarra.js'), cs = leer20('public/styles.css');

  // ── eliminar: lo que ve el consultor ──
  ok(/class=\"be be-del\" onclick=\"elimSes\('\$\{s\.id\}'\)\" aria-label=\"Eliminar la sesión de \$\{esc\(p\.nombre \|\| 'Sin nombre'\)\}\"><i data-lucide=\"trash-2\"><\/i>Eliminar<\/button>/.test(ss), 'cada sesión del panel tiene un botón «Eliminar» con nombre accesible (dice de qué empresa es)');
  ok(/<dialog class="dlg dlg-del" id="dlg-del" aria-labelledby="del-t">/.test(ih), 'la página tiene el diálogo de confirmación');
  ok(/Para confirmar, escriba el nombre de la empresa/.test(ss) && /id="del-go" disabled/.test(ss) && /norm\(\$\('del-n'\)\.value\) !== norm\(/.test(ss), 'para eliminar hay que escribir el nombre de la empresa: el botón sigue desactivado hasta que coincida');
  ok(/normalize\('NFC'\)\.trim\(\)\.replace\(\/\\s\+\/g, ' '\)\.toLowerCase\(\)/.test(ss), 'la comparación ignora mayúsculas, espacios de más y la forma de las tildes');
  ok(/No se puede deshacer\. Si necesita conservar algo, descargue antes el informe ejecutivo, el acta o el PDF/.test(ss) && /El enlace de resultados dejará de funcionar para el cliente/.test(ss) && /La reunión en vivo se cerrará/.test(ss) && /La pizarra, con sus comentarios, imágenes y archivos adjuntos/.test(ss), 'el diálogo dice qué se pierde: respuestas, pizarra y archivos, el enlace del cliente y la reunión en vivo, y que no se puede deshacer');
  ok(/No se pudo terminar de eliminar[\s\S]{0,120}La sesión sigue en la lista: puede reintentar/.test(ss) && /go\.innerHTML = '<i data-lucide="trash-2"><\/i>Reintentar'/.test(ss), 'si falla a mitad de camino, la sesión sigue en la lista y se puede reintentar');
  ok(/if \(act && act\.id === s\.id\) await window\.dash\(\);\s*\/\/[^\n]*\n\s*await N\.eliminarSesion\(s\.id, s\);/.test(ss), 'si la sesión estaba abierta, se cierra antes de borrar (se guarda lo pendiente y se sueltan las escuchas)');
  ok(/\.be-del\{color:var\(--lv0-ink\)\}/.test(cs) && /dialog\.dlg-del\{max-width:560px\}/.test(cs), 'el botón y el diálogo tienen su estilo');

  // ── eliminar: la capa de datos de la nube borra todo lo que depende de la sesión, y la sesión al final ──
  const fn = ng.slice(ng.indexOf('export async function eliminarSesion'), ng.indexOf('// ── el invitado sale'));
  const orden = ['rutaComp(tkC)', 'borrarSolicitudes(tkC)', "'compartidos', tkC", 'rutaVivo(tkV)', 'vivoPresentesLimpiar(tkV)', 'vivoRef(tkV)', 'rutaSes(sid)', "'sesiones', sid"].map((x) => fn.indexOf(x));
  ok(orden.every((x) => x > 0) && orden.every((x, i, a) => i === 0 || x > a[i - 1]), 'en la nube se borran primero la pizarra, las solicitudes y el enlace publicado, luego la reunión en vivo y su pizarra, luego la pizarra de la sesión y, al final, la sesión');
  ok(/const borrarTodoPz = async/.test(ng) && /borrarPartes\(amb, ruta\[1\]/.test(ng), 'los archivos adjuntos (guardados en partes) se borran junto con cada comentario');
  ok(/Si algo falla a mitad de camino, la sesión sigue existiendo y se puede reintentar/.test(ng), 'el diseño permite reintentar tras un fallo');
  ok(/allow get, list, delete: if esConsultor\(\);/.test(rg) && /match \/solicitudes\/\{sid\}/.test(rg), 'las reglas ya permiten al consultor borrar sesiones, pizarras, partes, enlaces, solicitudes y reuniones (no hizo falta cambiarlas)');

  // ── eliminar: prueba real de la versión de prueba (misma interfaz) ──
  {
    const url = (await import('node:url')).pathToFileURL(path.join(raiz20, 'public/nube-prueba.js')).href + '?t=' + Date.now();
    const antes = { w: globalThis.window, ls: globalThis.localStorage, ce: globalThis.CustomEvent }, mem = {};
    globalThis.window = { addEventListener() {}, dispatchEvent() {} }; globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
    globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    try {
      const M = await import(url), TC = 'C'.repeat(32), TV = 'V'.repeat(32), TC2 = 'D'.repeat(32), adj = [{ n: 'a.pdf', z: 10, p: 2 }];
      mem.d360mock = JSON.stringify({
        sesiones: { S1: { perfil: { nombre: 'Uno' }, compartido: { token: TC }, vivo: { token: TV } }, S2: { perfil: { nombre: 'Dos' }, compartido: { token: TC2 } } },
        compartidos: { [TC]: { solicitudes: { a: { nombre: 'M' } } }, [TC2]: { solicitudes: {} } }, vivo: { [TV]: { presentes: { p1: { n: 'A', t: 1 }, p2: { n: 'B', t: 1 } } } }, sesion: null,
        pz: { ses: { S1: { e1: { id: 'e1', adjuntos: adj, creadoEn: 1 } }, S2: { e9: { id: 'e9', adjuntos: adj, creadoEn: 1 } } }, comp: { [TC]: { e1: { id: 'e1', adjuntos: adj, creadoEn: 1 } }, [TC2]: { e9: { id: 'e9', adjuntos: adj, creadoEn: 1 } } }, vivo: { [TV]: { e1: { id: 'e1', adjuntos: adj, creadoEn: 1 } } },
          partes: { 'ses:S1:e1:0_0': 'x', 'ses:S1:e1:0_1': 'x', 'comp:C:e1:0_0': 'x', ['comp:' + TC + ':e1:0_0']: 'x', ['comp:' + TC + ':e1:0_1']: 'x', ['vivo:' + TV + ':e1:0_0']: 'x', ['vivo:' + TV + ':e1:0_1']: 'x', 'ses:S2:e9:0_0': 'otra', 'ses:S2:e9:0_1': 'otra', ['comp:' + TC2 + ':e9:0_0']: 'otra' } }
      });
      await M.eliminarSesion('S1', { compartido: { token: TC }, vivo: { token: TV } });
      const d = JSON.parse(mem.d360mock);
      ok(Object.keys(d.sesiones).join() === 'S2' && !(TC in d.compartidos) && (TC2 in d.compartidos) && !(TV in d.vivo), 'al eliminar una sesión desaparecen ella, su enlace publicado y su reunión en vivo, y las demás sesiones quedan intactas');
      ok(!('S1' in d.pz.ses) && !(TC in d.pz.comp) && !(TV in d.pz.vivo) && ('S2' in d.pz.ses) && (TC2 in d.pz.comp), 'desaparecen sus tres pizarras (sesión, publicada y en vivo) y las de otras sesiones no se tocan');
      ok(Object.keys(d.pz.partes).every((k) => !k.startsWith('ses:S1:') && !k.startsWith('comp:' + TC + ':') && !k.startsWith('vivo:' + TV + ':')) && Object.keys(d.pz.partes).filter((k) => k.includes(':e9:')).length === 3, 'se borran los archivos adjuntos de la sesión eliminada y se conservan los de las demás (3 partes)');
      await M.eliminarSesion('S1', { compartido: { token: TC }, vivo: { token: TV } });
      ok(Object.keys(JSON.parse(mem.d360mock).sesiones).join() === 'S2', 'eliminar de nuevo lo ya eliminado no falla (se puede reintentar)');
      // invitado: salir
      mem.d360mock = JSON.stringify({ sesiones: {}, compartidos: {}, vivo: { [TV]: { presentes: { p1: { n: 'A', t: 1 }, p2: { n: 'B', t: 1 } } } }, sesion: null, pz: { ses: {}, vivo: {}, comp: {}, partes: {} } });
      await M.vivoSalir(TV, 'p1'); await M.vivoSalir('X'.repeat(32), 'p9');
      ok(Object.keys(JSON.parse(mem.d360mock).vivo[TV].presentes).join() === 'p2', 'al salir, el invitado quita solo su presencia (y salir de un enlace inexistente no falla)');
    } finally { globalThis.window = antes.w; globalThis.localStorage = antes.ls; globalThis.CustomEvent = antes.ce; if (antes.w === undefined) delete globalThis.window; if (antes.ls === undefined) delete globalThis.localStorage; if (antes.ce === undefined) delete globalThis.CustomEvent; }
  }

  // ── invitado: salir de la reunión ──
  ok(/salir: true \}\);/.test(vj) && /window\.salir = async \(\) => \{/.test(vj), 'la barra superior del invitado tiene el botón «Salir»');
  ok(/salio = true; if \(hb\) \{ clearInterval\(hb\); hb = null; \} if \(apagar\) \{ apagar\(\); apagar = null; \}/.test(vj) && /const latir = \(\) => \{ if \(salio\) return;/.test(vj), 'al salir se detienen los avisos de presencia y las escuchas, y no se reanudan al volver a la pestaña');
  ok(/N\.vivoSalir\(tk, pid\)/.test(vj) && /PZ\.olvidar\(\)/.test(vj) && /PZS\.olvidar = function \(\) \{ PZS\.persona = null; try \{ localStorage\.removeItem\(LS\); \} catch/.test(pj), 'al salir se quita su presencia y su nombre del dispositivo');
  ok(/fin\('Salió de la reunión', 'Ya no figura como conectado y su nombre se quitó de este dispositivo\. Puede volver a entrar con el mismo enlace mientras la reunión siga abierta\.'\)/.test(vj) && /Volver a entrar/.test(vj), 'muestra un mensaje de despedida y la opción de volver a entrar con el mismo enlace');
  ok(/export async function vivoSalir\(tk, pid\)/.test(ng) && /export async function vivoSalir\(tk, pid\)/.test(np), 'la capa de datos (nube y prueba) tiene vivoSalir');
  ok(/allow delete: if esConsultor\(\) \|\| enlaceVigente\(\);/.test(rg.slice(rg.indexOf('match /presentes/'), rg.indexOf('// Pizarra en vivo'))), 'las reglas dejan al invitado quitar su presencia mientras el enlace esté vigente');
  ok(/Para salir de la reunión, use «Salir»\./.test(leer20('public/tour.js')), 'el tour del invitado dice cómo salir');
}

seccion('29. Backlog y tablero kanban del plan');
{
  const raiz21 = path.resolve(path.dirname(file), '..');
  const leer21 = (f) => fs.readFileSync(path.join(raiz21, f), 'utf8').replace(/\r\n/g, '\n');
  const tj = leer21('public/tablero.js'), aj = leer21('public/app.js'), ih = leer21('public/index.html'), lj = leer21('public/lateral.js'), ng = leer21('public/nube.js'), np = leer21('public/nube-prueba.js'), rg = leer21('firestore.d360.rules'), cs = leer21('public/styles.css'), tourj = leer21('public/tour.js');
  const sb = sandbox;
  const armar = (perfil, f) => { const e = new E2(); e.p = perfil; Q.filter((q) => !q.iS).forEach((q, i) => { e.a[q.id] = f(q, i); }); return e; };
  const mixto = (q, i) => (i * 7 + 1) % 4;
  const guardados = []; // el motor guarda al cambiar: se cuentan las llamadas
  const nuevo = (srv) => { const e = armar({ sector: 'salud', 'tamaño': '51-200' }, mixto); e.srv = srv || null; e.sv = () => { guardados.push(1); }; return e; };

  // ── datos ──
  ok(TAR_ORD.join() === 'backlog,por_hacer,en_curso,revision,hecha' && Object.keys(TAR_E).join() === TAR_ORD.join() && TAR_E.revision === 'En revisión' && TAR_E.hecha === 'Hecho', 'las columnas son Backlog, Por hacer, En curso, En revisión y Hecho');
  ok(TAR_MAX === 120 && TAR_NIVEL === 3 && /^\d+\.\d+$/.test(TAR_V), 'el tablero admite hasta 120 tareas y se activa desde el nivel 3 (Acompaña o Implementa)');

  // ── lo que viene de la base de datos nunca se usa tal cual ──
  const L = sb.tarLimpio;
  ok(Array.isArray(L(null)) && L(null).length === 0 && L('x').length === 0 && L({}).length === 0 && L([null, 5, 'x', {}, { id: '', t: 'a' }, { id: 'a1', t: '   ' }]).length === 0, 'una lista vacía, mal formada o con tareas sin id o sin título se descarta');
  const b1 = L([{ id: 'ab-c!1', t: '<b>Hacer</b>   algo\n importante', e: 'robada', ola: 9, qid: 'NO-EXISTE', r: 'x'.repeat(100), v: 'no', h: -3, n: 'n'.repeat(500), ev: { n: 'e'.repeat(200), u: 'javascript:alert(1)' }, c: 'x' }])[0];
  ok(b1.id === 'abc1' && b1.t === 'Hacer algo importante' && b1.e === 'backlog' && b1.ola === 4 && b1.qid === '' && b1.r.length === 60 && b1.v === 0 && b1.h === 0 && b1.n.length === 300 && b1.ev.n.length === 80 && b1.ev.u === '' && b1.c === 0, 'se limpian las etiquetas y los espacios, se limitan los largos y un estado, una etapa, una pregunta o un enlace inválidos se corrigen');
  ok(L([{ id: 'a', t: 'Uno' }, { id: 'a', t: 'Dos' }, { id: 'b', t: 'Tres' }]).map((t) => t.t).join() === 'Uno,Tres', 'un id repetido se descarta');
  ok(L(Array.from({ length: 200 }, (_, i) => ({ id: 'x' + i, t: 'T' + i }))).length === TAR_MAX, 'nunca hay más de 120 tareas');
  ok(L([{ id: 'a', t: 'x', e: 'en_curso', ola: 2, qid: 'GOB-05', ev: { u: 'https://drive.google.com/x' }, v: 1790000000000, h: 1790000100000 }])[0].qid === 'GOB-05' && L([{ id: 'a', t: 'x', ev: { u: 'https://drive.google.com/x' } }])[0].ev.u === 'https://drive.google.com/x', 'una pregunta real y un enlace https se conservan');
  const pubT = sb.tarPublico([{ id: 'a', t: 'x', e: 'hecha', ola: 1, qid: 'GOB-05', r: 'Ana', v: 5, h: 6, n: 'interna', ev: { n: 'Acta', u: 'https://x.cl/a' }, c: 9 }]);
  ok(JSON.stringify(Object.keys(pubT[0]).sort()) === JSON.stringify(['e', 'h', 'id', 'ola', 'qid', 'r', 't', 'v']), 'al cliente solo viaja el título, el estado, la etapa, el responsable y las fechas (nunca la nota interna ni la evidencia)');

  // ── backlog desde la hoja de ruta ──
  const e1 = nuevo(), rt = sb.ruta(e1), n1 = sb.tarDesdeRuta(e1);
  ok(n1.length === rt.items.length && n1.every((t, i) => t.qid === rt.items[i].q.id && t.ola === rt.items[i].ola && t.e === 'backlog' && /^[a-z0-9]{10}$/.test(t.id) && t.t.startsWith(t.qid + ' · ')), 'se crea una tarea por brecha, en el orden y la etapa de la hoja de ruta, todas en el backlog');
  ok(n1.every((t) => t.t.length <= 120 && !/</.test(t.t)) && new Set(n1.map((t) => t.id)).size === n1.length, 'los títulos son cortos y sin etiquetas, y cada tarea tiene un id propio');
  e1.tar = n1.slice(0, 5); const n2 = sb.tarDesdeRuta(e1);
  ok(n2.length === n1.length - 5 && n2.every((t) => !e1.tar.some((x) => x.qid === t.qid)), 'volver a generar solo agrega las brechas que no tienen tarea (no duplica ni pisa)');
  e1.tar = n1; ok(sb.tarDesdeRuta(e1).length === 0, 'con todas las tareas creadas, no hay nada que agregar');
  const mucho = nuevo(); mucho.tar = Array.from({ length: TAR_MAX - 2 }, (_, i) => ({ id: 'z' + i, t: 'T', e: 'backlog', ola: 1, qid: '', r: '', v: 0, h: 0, n: '', ev: { n: '', u: '' }, c: 0 })); ok(sb.tarDesdeRuta(mucho).length <= 2, 'la lista generada respeta el máximo de 120');

  // ── mover tareas ──
  const t0 = e1.tar[0], antesG = guardados.length;
  ok(sb.tarEstado(e1, t0.id, 'en_curso') && t0.e === 'en_curso' && t0.h === 0 && guardados.length === antesG + 1, 'mover una tarea cambia su estado y guarda');
  ok(sb.tarEstado(e1, t0.id, 'hecha') && t0.e === 'hecha' && t0.h > 0 && sb.tarEstado(e1, t0.id, 'revision') && t0.h === 0, 'completar una tarea registra la fecha y devolverla la quita');
  ok(!sb.tarEstado(e1, t0.id, 'inventado') && !sb.tarEstado(e1, 'noexiste', 'hecha') && !sb.tarEstado({ ...e1, ro: true, tar: e1.tar, sv() {} }, t0.id, 'hecha'), 'un estado inventado, una tarea inexistente o una sesión de solo lectura no cambian nada');
  ok(armar({}, mixto).p && (() => { const r = armar({ sector: 'salud' }, mixto); r.tar = []; return r.sc().g; })() === armar({ sector: 'salud' }, mixto).sc().g && (() => { const x = nuevo(); x.tar = n1.map((t) => ({ ...t, e: 'hecha', h: 1 })); return x.sc().g === nuevo().sc().g && JSON.stringify(x.a) === JSON.stringify(nuevo().a); })(), 'completar tareas NO cambia las respuestas ni el puntaje: el diagnóstico solo cambia al guardar una revisión');

  // ── resumen del avance ──
  const x = nuevo(); x.tar = n1.map((t) => ({ ...t })); x.tar[0].e = 'hecha'; x.tar[1].e = 'hecha'; x.tar[2].e = 'en_curso';
  const R = sb.tarResumen(x), gan = Object.fromEntries(sb.ruta(x).items.map((i) => [i.q.id, i.gain]));
  ok(R.total === n1.length && R.hechas === 2 && R.por.en_curso === 1 && R.por.backlog === n1.length - 3 && R.pct === Math.round(2 / n1.length * 100), 'el resumen cuenta las tareas por estado y el porcentaje hecho');
  ok(Math.abs(R.confirmable - (gan[x.tar[0].qid] + gan[x.tar[1].qid])) < 1e-9 && R.confirmable > 0, 'el resumen dice cuántos puntos sumarían las tareas hechas al confirmarlas en una revisión');
  ok(R.olas[1][1] + R.olas[2][1] + R.olas[3][1] + R.olas[4][1] === n1.length && R.olas[x.tar[0].ola][0] >= 1, 'el avance también se cuenta por etapa');
  const dia = (d) => new Date(2026, 10, d, 9).getTime();
  ok(sb.tarVencida({ v: dia(10), e: 'en_curso' }, dia(12)) && !sb.tarVencida({ v: dia(10), e: 'hecha' }, dia(12)) && !sb.tarVencida({ v: dia(12), e: 'en_curso' }, dia(12)) && !sb.tarVencida({ v: 0, e: 'en_curso' }, dia(12)) && sb.tarVencida({ v: dia(11), e: 'por_hacer' }, dia(12)), 'una tarea está vencida si su fecha pasó y no está hecha (el mismo día no cuenta)');

  // ── activación según el servicio ──
  const S = (paquete, estado) => ({ paquete, estado, ref: { n: '', u: '' }, hitos: {}, por: '', en: 0 });
  ok(!sb.tarActivo(nuevo()) && !sb.tarActivo(nuevo(S('inicia', 'activa'))) && !sb.tarActivo(nuevo(S('evalua', 'activa'))) && !sb.tarActivo(nuevo(S('combo', 'activa'))) && !sb.tarActivo(nuevo(S('acompana', 'propuesta'))) && !sb.tarActivo(nuevo(S('acompana', 'aceptada'))), 'sin servicio, con Inicia, Evalúa, Combo o un Acompaña que aún no está activo, el tablero no está activo');
  ok(sb.tarActivo(nuevo(S('acompana', 'activa'))) && sb.tarActivo(nuevo(S('implementa', 'activa'))) && sb.tarActivo(nuevo(S('acompana', 'entregada'))), 'con Acompaña o Implementa activos, el tablero se activa');

  // ── pantalla ──
  const gid = sb.document.getElementById; sb.document.getElementById = () => ({ ...el(), options: [] });
  const vacio = nuevo(), hVacioA = sb.tarHtml(vacio, 'auditor'), hVacioC = sb.tarHtml(vacio, 'cliente');
  const conT = nuevo(); conT.tar = n1.map((t) => ({ ...t })); const hBackA = sb.tarHtml(conT, 'auditor'), hBackC = sb.tarHtml(conT, 'cliente');
  const act = nuevo(S('acompana', 'activa')); act.tar = n1.map((t) => ({ ...t })); act.tar[0].e = 'en_curso'; act.tar[0].r = 'Ana <i>Soto</i>'; act.tar[0].v = Date.now() - 5 * 86400000; act.tar[1].e = 'hecha'; act.tar[1].h = Date.now(); act.tar[1].ev = { n: 'Acta', u: 'https://drive.google.com/file/d/x' }; act.tar[2].t = 'Tarea <script>x</script> rara'; act.tar[2].n = 'NOTA-INTERNA-SECRETA';
  const hTabA = sb.tarHtml(act, 'auditor'), hTabC = sb.tarHtml(act, 'cliente');
  sb.document.getElementById = gid;
  ok(/Crear el backlog desde la hoja de ruta \(\d+\)/.test(hVacioA) && /onclick="tarGenerar\(\)"/.test(hVacioA) && /Aún no hay tareas/.test(hVacioA), 'el consultor ve el botón para crear el backlog desde la hoja de ruta, con cuántas tareas traería');
  ok(/Su consultor aún no publicó el plan de trabajo como tareas/.test(hVacioC) && !/tarGenerar/.test(hVacioC), 'el cliente, sin tareas, ve que su consultor aún no las publicó y no tiene botones');
  ok(/El plan de adecuación como <strong>backlog<\/strong>, ordenado por etapas/.test(hBackC) && /se activa con <strong>D360° Acompaña<\/strong> o <strong>D360° Implementa<\/strong>/.test(hBackC) && !/kb-tablero/.test(hBackC) && /Etapa 1 · Hacer primero/.test(hBackC) && !/tarEditar|tarMover|draggable/.test(hBackC), 'sin Acompaña o Implementa, el cliente ve el backlog por etapas (solo lectura) y que el tablero se activa con esos servicios');
  ok(/Agregar al backlog las brechas nuevas|Crear el backlog/.test(hBackA) && /srvDlg\(\)/.test(hBackA) && !/kb-tablero/.test(hBackA) && /tarEditar\('/.test(hBackA) && !/tarMover/.test(hBackA), 'sin el servicio, el consultor ve el backlog editable, el acceso para registrar el servicio y ningún selector de estado');
  ok(/kb-tablero/.test(hTabA) && TAR_ORD.every((k) => hTabA.includes('data-e="' + k + '"') && hTabC.includes('data-e="' + k + '"')) && (hTabA.match(/draggable="true"/g) || []).length === n1.length && (hTabA.match(/onchange="tarMover\(/g) || []).length === n1.length, 'con el servicio activo se ven las cinco columnas y el consultor puede arrastrar cada tarea o cambiar su estado con un selector');
  ok(!/draggable|tarMover|tarEditar|tarGenerar|tarNueva/.test(hTabC) && /actualizado por su consultor/.test(hTabC), 'el cliente ve el tablero sin poder mover ni editar nada');
  ok(/Ana &lt;i&gt;Soto&lt;\/i&gt;/.test(hTabA) && !/<i>Soto<\/i>/.test(hTabA) && /Tarea &lt;script&gt;x&lt;\/script&gt; rara|Tarea  rara|Tarea x rara/.test(hTabA) && !/<script>x/.test(hTabA), 'lo que escribe el consultor se escapa y se limpia antes de mostrarse');
  ok(/vencida/.test(hTabA) && /1 tarea vencida/.test(hTabA) && /kb-ven/.test(hTabA), 'una tarea vencida se marca y se cuenta');
  ok(/Las tareas hechas podrían sumar <strong>\+/.test(hTabA) && /el puntaje solo cambia al guardar una revisión/.test(hTabA) && !/Las tareas hechas podrían sumar/.test(hTabC), 'el consultor ve cuántos puntos sumarían las tareas hechas y que el puntaje solo cambia con una revisión; el cliente no ve ese cálculo');
  ok(/Completar una tarea registra el avance, pero no cambia la respuesta de la pregunta ni el puntaje/.test(hTabA) && /Completar una tarea no cambia el puntaje/.test(sb.tarHtml(conT, 'cliente')), 'ambas vistas aclaran que completar una tarea no cambia el puntaje');
  ok(!/NOTA-INTERNA-SECRETA/.test(hTabC) && !/drive\.google\.com\/file\/d\/x/.test(sb.tarHtml(Object.assign(nuevo(S('acompana', 'activa')), { tar: sb.tarLimpio(sb.tarPublico(act.tar)) }), 'cliente')), 'el cliente nunca ve la nota interna ni el enlace de evidencia (no viajan en lo publicado)');
  ok(/<a href="https:\/\/drive\.google\.com\/file\/d\/x" target="_blank" rel="noopener noreferrer"/.test(hTabA), 'la evidencia del consultor es un enlace https que se abre en otra pestaña sin dar acceso a la página');

  // ── el motor y la conexión con el resto ──
  const eC = new E2(); eC.cargar({ perfil: {}, respuestas: {}, tareas: [{ id: 'q1', t: 'Una tarea', e: 'hecha', ola: 1 }, { id: 5 }, null] });
  ok(eC.tar.length === 1 && eC.tar[0].e === 'hecha' && new E2().tar.length === 0, 'al cargar una sesión se normalizan las tareas y un motor nuevo no trae ninguna');
  const eP = nuevo(); eP.tar = n1.map((t) => ({ ...t, n: 'secreta' }));
  ok(Object.keys(eP.pub()).sort().join() === 'perfil,respuestas,tareas' && eP.pub().tareas.every((t) => !('n' in t) && !('ev' in t)) && Object.keys(nuevo().pub()).sort().join() === 'perfil,respuestas', 'lo publicado lleva las tareas sin notas ni evidencia, y sin tareas no cambia');
  const eR = new E2(); eR.tar = [{ id: 'a' }]; eR.rs(); ok(eR.tar.length === 0, 'reiniciar el motor limpia las tareas');
  ok(/\['t11','kanban','Tablero',\(en\.tar\|\|\[\]\)\.length\|\|''\]/.test(aj) && /id="t11"/.test(aj) && /tarHtml\(en,modo\)/.test(aj) && /tarLimpio\(d\.tareas\)/.test(aj) && /tarPublico\(this\.tar\)/.test(aj), 'los resultados tienen la pestaña «Tablero» para el consultor y el cliente');
  ok(/<dialog class="dlg dlg-tarea" id="dlg-tarea" aria-labelledby="tarea-t">/.test(ih) && /<script src="servicio\.js"><\/script>\s*<script src="tablero\.js"><\/script>/.test(ih), 'la página tiene el diálogo de la tarea y carga tablero.js después de servicio.js');
  ok(/id: 'tab', ic: 'kanban', t: 'Tablero', fn: \(\) => irRes\('t11'\)/.test(lj) && /!\['t8', 't9', 't11'\]\.includes\(tabActual\(\)\)/.test(lj), 'el menú lateral tiene «Tablero» con el avance (hechas/total)');
  ok(/tareas: en\.tar && en\.tar\.length \? en\.tar : null/.test(ng) && /tareas: en\.tar && en\.tar\.length \? en\.tar : null/.test(np), 'el guardado automático incluye las tareas (en la nube y en el modo de prueba)');
  ok(/function tareasPub\(d\)/.test(rg) && /d\.tareas is list && d\.tareas\.size\(\) <= 120/.test(rg) && /'servicio', 'tareas', 'consultor'/.test(rg), 'las reglas permiten publicar hasta 120 tareas');
  ok(/@media print\{#t11\{display:none!important\}\}/.test(cs) && /\.kb-grid\{min-width:960px/.test(cs) && /\.kb-tablero\{max-height:min\(78dvh,880px\);overflow:auto/.test(cs) && /@media\(max-width:760px\)\{[^]*\.kb-row\{grid-template-columns:1fr/.test(cs), 'el tablero no sale en el PDF, en pantallas anchas se ven las cinco columnas y en celular se apilan');
  ok(/id="tar-t" maxlength="120"/.test(tj) && /id="tar-eu" type="url"/.test(tj) && /El enlace debe empezar con https:\/\//.test(tj) && /Nota interna <span class="opc">\(no la ve el cliente\)/.test(tj) && /confirm\('¿Eliminar esta tarea\? No se puede deshacer\.'\)/.test(tj), 'el formulario valida el título y el enlace, avisa que la nota es interna y confirma antes de eliminar');
  ok(/El estado se puede cambiar cuando el servicio contratado sea D360° Acompaña o Implementa/.test(tj) && /<select id="tar-e"\$\{act \? '' : ' disabled'\}>/.test(tj), 'sin el servicio activo, el estado de la tarea no se puede cambiar');
  ok(/dragstart/.test(tj) && /dragover/.test(tj) && /drop/.test(tj) && /aria-label="Estado de la tarea/.test(tj), 'se puede arrastrar entre columnas y, para el teclado y los lectores de pantalla, usar el selector de estado');
  ok(/#tab-t11/.test(tourj) && /Tablero del plan/.test(tourj), 'los tours mencionan el tablero');
  // los nombres de clase nuevos no chocan con los de antes
  const mk = '/* ── tablero del plan (estilo Jira: columnas por estado y un carril por etapa) ── */', bloque = cs.slice(cs.indexOf(mk)), previo = cs.slice(0, cs.indexOf(mk));
  const nuevas = [...new Set([...bloque.matchAll(/\.(kb-[\w-]+)/g)].map((m2) => m2[1]))];
  ok(nuevas.length > 25 && nuevas.every((c2) => !new RegExp('\\.' + c2.replace(/-/g, '\\-') + '(?![\\w-])').test(previo)), 'ninguno de los ' + nuevas.length + ' nombres de clase nuevos ya existía');

  // ── tablero estilo Jira: columnas por estado, un carril por etapa, tarjetas compactas y filtros ──
  const jk_reset = () => { kbFil.q = ''; kbFil.o = 0; kbFil.r = ''; kbFil.v = false; kbFil.a = 'ola'; for (const k of Object.keys(kbCerr)) delete kbCerr[k]; };
  jk_reset();
  const jk_zA = sb.tarZona(act, 'auditor'), jk_zC = sb.tarZona(act, 'cliente');
  const jk_olasHay = [...new Set(act.tar.map((t) => t.ola))];
  ok((jk_zA.match(/class="kb-lane/g) || []).length === jk_olasHay.length && jk_olasHay.every((o) => jk_zA.includes('>Etapa ' + o + '</span>') && new RegExp('Etapa ' + o + '</span><span class="kb-lnom">' + OLAS[o - 1].t).test(jk_zA)), 'hay un carril por cada etapa que tiene tareas, con su nombre y su plazo');
  ok((jk_zA.match(/class="kb-hd /g) || []).length === 5 && TAR_ORD.every((k) => jk_zA.includes('kb-hd-' + k)) && (jk_zA.match(/class="kb-col /g) || []).length === 5 * jk_olasHay.length, 'las cinco columnas (Backlog, Por hacer, En curso, En revisión y Hecho) se ven a la vez, una vez por etapa');
  ok(jk_olasHay.every((o) => { const all = act.tar.filter((t) => t.ola === o); return new RegExp(all.filter((t) => t.e === 'hecha').length + ' de ' + all.length + ' hechas').test(jk_zA); }), 'cada carril muestra cuántas tareas de la etapa están hechas');
  ok(jk_olasHay.every((o) => jk_zA.includes('data-o="' + o + '"')) && (jk_zA.match(/class="kb-add"/g) || []).length === jk_olasHay.length && !/kb-add|tarNueva/.test(jk_zC), 'el consultor puede crear una tarea en el backlog de cada etapa; el cliente no');
  ok(!/tarMover|tarSig|draggable|tarEditar|data-edit/.test(jk_zC) && (jk_zC.match(/<article class="kb-t /g) || []).length === act.tar.length, 'el cliente ve todas las tarjetas pero no puede moverlas ni editarlas');
  const tj0 = act.tar[0], jk_c0 = sb.kbTarjeta(tj0, 'auditor', true);
  ok(jk_c0.includes('<span class="kb-key"') && jk_c0.includes('>' + tj0.qid + '</span>') && !new RegExp('class="kb-tit"[^>]*>' + tj0.qid + ' ·').test(jk_c0) && />AS<\/span>/.test(jk_c0), 'la tarjeta muestra la clave de la pregunta aparte (sin repetirla en el título) y el avatar con las iniciales del responsable');
  ok(/onclick="tarSig\('[^']+',-1\)"/.test(jk_c0) && /onclick="tarSig\('[^']+',1\)"/.test(jk_c0) && /class="kb-mb"[^>]*aria-label="Mover «/.test(jk_c0) && /onchange="tarMover\(/.test(jk_c0), 'cada tarjeta tiene flechas para pasarla a la columna anterior o siguiente, con nombre accesible, y su selector de estado');
  ok(/disabled/.test(sb.kbTarjeta({ ...tj0, e: 'backlog' }, 'auditor', true).split('tarSig')[1]) && /disabled/.test(sb.kbTarjeta({ ...tj0, e: 'hecha' }, 'auditor', true).split('tarSig')[2]), 'la flecha de la primera columna no retrocede y la de la última no avanza');
  ok(sb.kbIni('Ana Soto') === 'AS' && sb.kbIni('carlos') === 'C' && sb.kbIni('') === '?' && sb.kbIni('  María   José  López') === 'MJ' && sb.kbHue('Ana') === sb.kbHue('Ana') && sb.kbHue('Ana') !== sb.kbHue('Luis'), 'las iniciales y el color del avatar salen del nombre del responsable');
  const jk_dosR = act.tar.map((t, i) => ({ ...t, r: i % 3 === 0 ? 'Ana Soto' : i % 3 === 1 ? 'Luis Pérez' : '' })); const jk_eR = nuevo(S('acompana', 'activa')); jk_eR.tar = jk_dosR;
  kbFil.o = 2; const jk_f2 = sb.tarZona(jk_eR, 'auditor'); const jk_n2 = jk_dosR.filter((t) => t.ola === 2).length;
  ok((jk_f2.match(/<article class="kb-t /g) || []).length === jk_n2 && !/>Etapa 1<\/span>/.test(jk_f2) && new RegExp('Mostrando ' + jk_n2 + ' de ' + jk_dosR.length + ' tareas').test(jk_f2) && /Quitar filtros/.test(jk_f2), 'filtrar por etapa deja solo esa etapa y dice cuántas tareas se muestran');
  jk_reset(); kbFil.r = 'Ana Soto'; const jk_fr = sb.tarZona(jk_eR, 'cliente');
  ok((jk_fr.match(/<article class="kb-t /g) || []).length === jk_dosR.filter((t) => t.r === 'Ana Soto').length, 'filtrar por responsable deja solo sus tareas');
  jk_reset(); kbFil.r = '__'; ok((sb.tarZona(jk_eR, 'cliente').match(/<article class="kb-t /g) || []).length === jk_dosR.filter((t) => !t.r).length, '«Sin asignar» deja las tareas sin responsable');
  jk_reset(); kbFil.v = true; ok((sb.tarZona(act, 'auditor').match(/<article class="kb-t /g) || []).length === act.tar.filter((t) => sb.tarVencida(t)).length, '«Solo vencidas» deja las tareas con la fecha pasada');
  jk_reset(); kbFil.q = tj0.qid.toLowerCase(); const jk_fq = sb.tarZona(act, 'auditor');
  ok((jk_fq.match(/<article class="kb-t /g) || []).length >= 1 && jk_fq.includes('data-id="' + tj0.id + '"'), 'la búsqueda encuentra una tarea por su clave');
  jk_reset(); kbFil.q = 'zzzz-no-existe'; ok(/Ninguna tarea coincide con los filtros/.test(sb.tarZona(act, 'auditor')) && !/class="kb-tablero"/.test(sb.tarZona(act, 'auditor')), 'sin coincidencias lo dice y ofrece quitar los filtros');
  jk_reset(); kbFil.a = 'plano'; const jk_fp = sb.tarZona(act, 'auditor');
  ok(!/class="kb-lane/.test(jk_fp) && (jk_fp.match(/class="kb-col /g) || []).length === 5 && (jk_fp.match(/<article class="kb-t /g) || []).length === act.tar.length && !/data-o=/.test(jk_fp), 'sin agrupar, hay una sola fila con las cinco columnas');
  jk_reset(); kbCerr[1] = true; const jk_fc = sb.tarZona(act, 'auditor');
  ok(/aria-expanded="false"/.test(jk_fc) && (jk_fc.match(/<article class="kb-t /g) || []).length === act.tar.filter((t) => t.ola !== 1).length, 'un carril plegado oculta sus tarjetas y lo indica (aria-expanded)');
  jk_reset();
  const qg = Q.find((q) => q.id === 'GOB-05'), metaG = qg.op.find((o) => o.v === 3).l;
  ok(sb.kbTit({ qid: 'GOB-05', t: 'GOB-05 · ' + metaG }).t === qg.q && sb.kbTit({ qid: 'GOB-05', t: 'GOB-05 · ' + metaG }).sub === metaG && sb.kbTit({ qid: 'GOB-05', t: 'Nombrar al delegado esta semana' }).t === 'Nombrar al delegado esta semana' && sb.kbTit({ qid: '', t: 'Tarea propia' }).sub === '', 'una tarea generada muestra la pregunta como título y la meta debajo; si el consultor cambió el título, se respeta el suyo');
  ok(/function tarSig\(id, dir\)/.test(tj) && /function tarFiltro\(k, v\)/.test(tj) && /function tarLimpiar\(\)/.test(tj) && /function tarLane\(o\)/.test(tj) && /tarNueva\(ola\)/.test(tj) && /ola: \[1, 2, 3, 4\]\.includes\(\+ola\)/.test(tj), 'las acciones del tablero (flechas, filtros, plegar y crear en una etapa) existen');
  ok(/const destino = \(ev\) =>/.test(tj) && /c\.dataset\.o === carril/.test(tj) && /t\.e !== c\.dataset\.e/.test(tj) && /\.kb-t\[data-edit\]/.test(tj), 'una tarjeta solo se suelta en las columnas de su propia etapa, no cambia nada si se suelta donde estaba y pulsarla la abre para editarla');
  ok(/id="kb-zona"/.test(sb.tarHtml(act, 'auditor')) && /oninput="tarFiltro\('q',this\.value\)"/.test(sb.tarHtml(act, 'auditor')) && /function tarZonaRefrescar\(\)/.test(tj), 'al escribir en la búsqueda solo se redibuja el tablero (no se pierde el foco)');
}

seccion('30. Icono «¿por qué?» junto al riesgo, salida del diálogo de nombre y barra de pestañas');
{
  const raiz22 = path.resolve(path.dirname(file), '..');
  const leer22 = (f) => fs.readFileSync(path.join(raiz22, f), 'utf8').replace(/\r\n/g, '\n');
  const pj = leer22('public/porque.js'), aj = leer22('public/app.js'), ih = leer22('public/index.html'), cs = leer22('public/styles.css'), pz = leer22('public/pizarra.js'), vj = leer22('public/vivo.js');
  const sb = sandbox, guarda = { a: en.a, p: en.p };
  const poner = (f) => { en.a = {}; en.p = { sector: 'salud', 'tamaño': '51-200' }; Q.filter((q) => !q.iS).forEach((q, i) => { en.a[q.id] = f(q, i); }); return en.sc(); };

  // ── las reglas del icono son las mismas que las del modelo ──
  const estados = [() => 0, (q, i) => (i * 7 + 1) % 4, () => 3, (q, i) => (i % 5 === 0 ? 3 : 1), (q, i) => (i % 3)];
  ok(estados.every((f) => { const sc = poner(f); return en.pl().every((it) => sb.pqTramoDim(it.s).n.toUpperCase() === it.rk) && D.every((d) => (sc.d[d.id] >= 80) === (sb.pqTramoDim(sc.d[d.id]) === null)); }), 'el riesgo que explica el icono (crítico hasta 30 %, alto hasta 55 %, medio hasta 79 %) es el mismo que calcula el plan en todos los puntajes');
  ok([0, 30, 31, 55, 56, 79].map((x) => sb.pqTramoDim(x).n).join() === 'Crítico,Crítico,Alto,Alto,Medio,Medio' && sb.pqTramoDim(80) === null && sb.pqTramoDim(100) === null, 'los límites son 30, 31, 55, 56, 79 y 80');

  // ── explicación de una dimensión ──
  const sc1 = poner((q, i) => (i * 7 + 1) % 4), peor = D.map((d) => ({ d, s: sc1.d[d.id] })).sort((a, b) => a.s - b.s)[0], tr = sb.pqTramoDim(peor.s), x1 = sb.pqDim(peor.d.id);
  ok(x1 && x1.t === '¿Por qué «Riesgo ' + tr.n.toLowerCase() + '»?' && x1.h.includes('<strong>' + peor.s + '%</strong>') && x1.h.includes(peor.d.n) && /el objetivo es 80%/.test(x1.h), 'explica una dimensión con su puntaje, el objetivo y su nombre (' + peor.d.n + ' ' + peor.s + '%)');
  ok(x1.h.split('class="pq-ahora"').length === 2 && /Crítico<\/strong> 30% o menos/.test(x1.h) && /Alto<\/strong> de 31% a 55%/.test(x1.h) && /Medio<\/strong> de 56% a 79%/.test(x1.h), 'muestra la escala de riesgo y marca en cuál está la dimensión');
  ok(new RegExp('Para salir de «' + tr.n.toLowerCase() + '» debe llegar al menos a <strong>' + (tr.h === 79 ? 80 : tr.h + 1) + '%</strong>').test(x1.h), 'dice cuánto falta para salir de ese riesgo');
  const pe = sb.pqPesan(peor.d.id, 3);
  ok(pe.length > 0 && pe.length <= 3 && pe.every((q) => q.dm === peor.d.id && en.a[q.id] < 3 && x1.h.includes('<strong>' + q.id + '</strong>')) && pe.every((q, i, a) => i === 0 || (3 - en.a[a[i - 1].id]) * (a[i - 1].w || 1) >= (3 - en.a[q.id]) * (q.w || 1)), 'lista las respuestas que más bajan ese puntaje, de la que más pesa a la que menos');
  poner(() => 3); const xa = sb.pqDim(D[0].id);
  ok(xa && /alcanza el objetivo/.test(xa.h) && xa.t.includes('no es una brecha'), 'una dimensión sobre 80 % explica que no es una brecha');
  ok(sb.pqDim('no-existe') === null && sb.pqContenido('otra', 'x') === null && sb.pqAlerta('NO-EXISTE') === null && sb.pqSem(999) === null, 'un icono sin datos no abre nada');

  // ── nivel de madurez ──
  const sc2 = poner((q, i) => (i * 7 + 1) % 4), mt2 = en.ml(sc2.g), n2 = sb.pqNivel();
  ok(n2.t === '¿Por qué Nivel ' + mt2.n + ' — ' + mt2.nm + '?' && n2.h.includes('<strong>' + sc2.g + '%</strong>') && (n2.h.match(/<li/g) || []).length === 5 && n2.h.split('aria-current="true"').length === 2 && /meta de referencia es el <strong>nivel 3<\/strong>/.test(n2.h), 'el nivel muestra el puntaje, las cinco bandas con la actual marcada y la meta (nivel 3)');
  ok(estados.every((f) => { const g = poner(f).g, m = en.ml(g), h = sb.pqNivel().h; return h.includes('Nivel ' + m.n + ' · ' + m.nm) && new RegExp('riesgo ' + m.ri + ' <em>← su empresa').test(h); }), 'la banda marcada y su riesgo coinciden con el nivel que calcula el modelo');
  poner((q, i) => (i * 7 + 1) % 4);
  ok(/Sin esos ajustes sería \d+%/.test(sb.pqNivel().h) === (en.sc().g !== en.sc().gb), 'si hay ajustes por rubro y tamaño, el puntaje sin ajustes se muestra');

  // ── alerta crítica y semáforo ──
  poner(() => 0);
  const fl0 = en.fl(), al = fl0.length ? sb.pqAlerta(fl0[0].id) : null, qa = fl0.length ? Q.find((q) => q.id === fl0[0].id) : null;
  ok(fl0.length > 5 && al && al.t === '¿Por qué es una alerta crítica?' && al.h.includes(fl0[0].id) && al.h.includes(sb.pqEsc(qa.cx)) && /no cambia el puntaje/.test(al.h) && /Deja de ser alerta si la respuesta pasa a/.test(al.h), 'la alerta crítica cita la pregunta, la respuesta, por qué importa y cómo deja de serlo');
  poner(() => 0); delete en.a['GOB-05'];
  ok(sb.pqAlerta('GOB-05') === null, 'una pregunta sin responder no tiene alerta que explicar');
  ok(estados.every((f) => { poner(f); return en.cl2().every((c, i) => { const x = sb.pqSem(i); return x && x.t === '¿Por qué «' + c.lb + '»?' && x.h.includes(sb.pqEsc(c.ob)); }); }), 'cada obligación del semáforo se explica con su estado y su promedio');
  en.a = {}; ok(sb.pqSem(0).h.includes('aún no tiene preguntas respondidas'), 'una obligación sin respuestas lo dice');
  en.a = guarda.a; en.p = guarda.p;

  // ── seguridad: nada del contenido entra sin escapar ──
  ok(!/\$\{(q|d|c|o)\.(q|n|cx|ar|ob|l|id)\}/.test(pj.replace(/pqEsc\([^)]*\)/g, '')), 'el texto de preguntas, dimensiones y respuestas siempre pasa por el escapado');

  // ── conexión: dónde aparece el icono ──
  ok(/PQ\('dim',b\.d\.id,/.test(aj) && /PQ\('dim',it\.d\.id,/.test(aj) && /PQ\('sem',ci,/.test(aj) && /PQ\('alerta',f\.id,/.test(aj) && (aj.match(/PQ\('nivel'/g) || []).length === 2, 'el icono está en las brechas, el plan, el semáforo, las alertas críticas y el nivel (dos veces)');
  ok(/<dialog class="dlg dlg-pq" id="dlg-pq" aria-labelledby="pq-t">/.test(ih) && /id="pq-c"/.test(ih) && ih.indexOf('src="tablero.js"') < ih.indexOf('src="porque.js"') && /aria-haspopup="dialog" aria-label=/.test(pj), 'el recuadro tiene título accesible y el icono avisa que abre un diálogo');
  ok(/\.pq-i\{/.test(cs) && /@media print\{\.pq-i,\.dlg-pq\{display:none!important\}\}/.test(cs) && !/class="pq-i"/.test(aj), 'el icono tiene estilo y no sale en los PDF');
  const previo2 = cs.slice(0, cs.indexOf('/* ── icono «¿por qué?»')); ok(previo2.length > 1000 && !/\.pq-/.test(previo2), 'ninguna clase pq- existía antes');

  // ── el diálogo «¿Quién participa?» siempre tiene salida ──
  ok(/id="nom-x" aria-label="Cerrar">×<\/button>/.test(ih) && !/id="nom-x"[^>]*hidden/.test(ih) && /id="nom-c2">Ahora no<\/button>/.test(ih) && /id="nom-s" hidden>[^]*Salir de la reunión/.test(ih), 'el diálogo del nombre tiene ×, «Ahora no» y, en la reunión en vivo, «Salir de la reunión»');
  ok(/d\.oncancel = \(e\) => \{ e\.preventDefault\(\); cerrar\(\); \};/.test(pz) && !/if \(!puedeCerrar\) e\.preventDefault\(\)/.test(pz) && /x\.onclick = cerrar; ahora\.onclick = cerrar;/.test(pz) && /sal\.onclick = \(\) => \{[^}]*window\.salir\(\);/.test(pz), 'Esc, × y «Ahora no» cierran sin pedir el nombre, y «Salir de la reunión» sale');
  ok(/const enVivo = window\.vivoInvitado === true && typeof window\.salir === 'function' && !\(PZS\.persona && PZS\.persona\.n\);/.test(pz) && /window\.vivoInvitado = true;/.test(vj) && /sal\.hidden = !enVivo; ahora\.hidden = enVivo;/.test(pz), '«Salir de la reunión» solo aparece en la reunión en vivo, para quien aún no ha dado su nombre');
  ok(/const barra = \(\) => \{ if \(salio\) return; usuarioBarra\(/.test(vj), 'si el invitado sale desde el diálogo, la barra superior no reaparece');

  // ── barra de pestañas ──
  ok(/function tbVer\(b\)/.test(aj) && /document\.getElementById\(b\.dataset\.t\)\.classList\.add\('active'\);tbVer\(b\)\}/.test(aj) && /bar\.scrollBy\(\{left:/.test(aj), 'al activar una pestaña se trae a la vista (ya no queda cortada en el borde)');
  ok(/\.tb\.mas-der\{/.test(cs) && /\.tb\.mas-izq\{/.test(cs) && /function tbBordes\(bar\)/.test(aj), 'los bordes se difuminan cuando hay más pestañas ocultas');
}

seccion('31. Guía previa a la sesión (enlace público para el cliente)');
{
  const raiz23 = path.resolve(path.dirname(file), '..');
  const leer23 = (f) => fs.readFileSync(path.join(raiz23, f), 'utf8').replace(/\r\n/g, '\n');
  const gj = leer23('public/guia.js'), ih = leer23('public/index.html'), sj = leer23('public/sesiones.js'), lj = leer23('public/lateral.js'), cs = leer23('public/styles.css'), rg = leer23('firestore.d360.rules');
  const sb = sandbox, h = sb.guiaHtml();
  const bases = Q.filter((q) => !q.iS), prof = Q.filter((q) => q.iS);

  // ── contenido: sale del cuestionario vigente ──
  ok((h.match(/<section class="gp-dim"/g) || []).length === D.length && D.every((d) => h.includes(sb.pqEsc(d.n))), 'la guía tiene un bloque por cada uno de los ' + D.length + ' temas, con su nombre');
  ok(bases.every((q) => h.includes(sb.pqEsc(q.q) + '</h5>')) && (h.match(/<article class="gp-pq">/g) || []).length === bases.length, 'muestra las ' + bases.length + ' preguntas del cuestionario, agrupadas por tema');
  ok(prof.every((q) => !h.includes(sb.pqEsc(q.q))), 'no lista las preguntas de profundización (aparecen solo si una respuesta sale baja)');
  ok(bases.every((q) => q.op.every((o) => h.includes('<strong>' + sb.pqEsc(o.l) + '</strong>') && h.includes(sb.pqEsc((q.ex.find((e) => e.v === o.v) || {}).t))) && h.includes('<p>' + sb.pqEsc(q.cx) + '</p>')) && (h.match(/¿Por qué se pregunta esto\?/g) || []).length === bases.length && (h.match(/Ejemplos de cada nivel de respuesta/g) || []).length === bases.length, 'cada pregunta lleva «¿por qué se pregunta esto?» y los ejemplos de cada nivel de respuesta, como en el cuestionario');
  ok(/no son una respuesta que haya que elegir, y el consultor confirma cada respuesta con la evidencia/.test(h), 'avisa que los ejemplos no son una respuesta que elegir y que el consultor confirma con evidencia');
  ok(bases.every((q) => h.includes('<strong>Puede ir preparando:</strong> ' + sb.pqEsc(q.ev))), 'incluye, por pregunta, qué conviene ir preparando («cómo comprobarlo»)');
  ok(D.every((d) => h.includes('Conviene que participe:')) && (h.match(/Conviene que participe:/g) || []).length === D.length && /<table>/.test(h) && D.every((d, i) => h.includes((i + 1) + '. ' + sb.pqEsc(d.n))), 'dice quién conviene que participe en cada tema y lo resume en una tabla');
  ok(D.every((d) => { const p = prof.filter((q) => q.dm === d.id).length; return !p || (p === 1 ? /una pregunta adicional/.test(h) : true); }) && /entra en vigencia el 1 de diciembre de 2026/.test(h) && /no constituye una auditoría ni asesoría legal/.test(h), 'avisa de las preguntas adicionales, la fecha de vigencia de la ley y que no es auditoría ni asesoría legal');
  ok(/class="ref"|data-a=/.test(h), 'la base legal de cada tema abre el texto de la ley');
  ok(!/<script|onerror=|javascript:/i.test(h) && !/Participa como|Resultado|Puntaje global/.test(h), 'la guía no lleva scripts ni datos de ninguna sesión');
  const todasDim = [...gj.matchAll(/^\s+([a-z]+): \{ tema:/gm)].map((m) => m[1]);
  ok(D.every((d) => todasDim.includes(d.id)) && todasDim.length === D.length, 'todos los temas tienen su descripción y a quién convocar');

  // ── enlace público, sin sesión ni Firebase ──
  ok(/return location\.origin \+ location\.pathname \+ '\?guia=1';/.test(gj) && /\/\(\^\|\[\?&\]\)guia=\/\.test\(location\.search\)/.test(gj), 'el enlace es la misma página con ?guia=1 y se reconoce al abrirla');
  ok(/if \(P\.has\('guia'\) \|\| P\.has\('glosario'\)\) return;/.test(sj) && sj.indexOf("P.has('guia')") < sj.indexOf("import((MOCK"), 'con ?guia=1 la aplicación no pide ingreso ni conecta con Firebase');
  ok(/guiaN = await import\(MOCK \? '\.\/nube-prueba\.js' : '\.\/nube\.js'\);/.test(gj) && /guiaN\.iniciar\(\{ persistente: false, conCuenta: true \}\)/.test(gj) && !/gstatic\.com\/firebasejs/.test(gj), 'la guía usa la misma capa de datos que la aplicación (con cuenta, sin guardar nada en el equipo)');
  // ── acceso privado ──
  ok(/if \(!u\) \{ if \(!\(enlace && enlace\.pedirCorreo\)\) guiaLogin\(/.test(gj) && /a = await guiaN\.guiaMiAcceso\(u\.email\)/.test(gj) && /if \(!a\.ok\) return guiaSinAcceso\(u\);/.test(gj) && gj.indexOf('guiaSinAcceso(u);') < gj.indexOf('guiaPantalla(guiaHtml(u))'), 'sin ingreso o sin autorización la guía no se dibuja: solo se pide el ingreso con Google o se dice que la cuenta no tiene acceso');
  ok(/\$\{guiaPedirAcceso\(\)\} También puede ingresar con otra cuenta/.test(gj) && /Usar otra cuenta/.test(gj) && /guiaSalirSesion/.test(gj), 'quien no está autorizado lo ve claro, se le dice a quién pedir acceso y puede probar con otra cuenta o salir');
  ok(/const GUIA_CONTACTOS = \['patricio\.oliva@aligndata\.cl', 'carlos\.jerez@aligndata\.cl', 'ricardo\.carmona@aligndata\.cl'\];/.test(gj) && /Para solicitar acceso, escriba a /.test(gj), 'quien no está registrado debe pedir acceso a Patricio, Carlos o Ricardo');
  ok(/e && e\.code === 'guia\/no-registrado' \? 'Ese correo no está autorizado, por lo que no se envió ningún correo\. ' \+ guiaPedirAcceso\(\)/.test(gj), 'si el correo no está registrado lo dice y aclara que no se envió ningún correo');
  ok(/Limitación conocida: el banco de preguntas sigue estando en el código público/.test(gj), 'queda escrito que el control decide quién ve la guía, no oculta el código de la aplicación');
  ok(/match \/guia_acceso\/\{correo\}/.test(rg) && /allow list: if esConsultor\(\);/.test(rg.slice(rg.indexOf('match /guia_acceso/'), rg.indexOf('match /sesiones/{id}'))) && /request\.auth\.token\.email\.lower\(\) == correo/.test(rg) && /request\.resource\.data\.por == request\.auth\.token\.email/.test(rg), 'las reglas dejan a cada persona leer solo su acceso y solo a los consultores autorizar, listar y quitar');
  const fnsG = ['guiaMiAcceso', 'guiaSalir', 'guiaAccesoEscuchar', 'guiaAccesoAgregar', 'guiaAccesoQuitar'];
  ok(fnsG.every((x) => new RegExp('export (async )?function ' + x + '\\(').test(leer23('public/nube.js')) && new RegExp('export (async )?function ' + x + '\\(').test(leer23('public/nube-prueba.js'))) && /iniciar\(\{ persistente, conCuenta \}\)/.test(leer23('public/nube.js')), 'la nube y la versión de prueba tienen las mismas funciones de acceso a la guía');
  // prueba real de la versión de prueba: un consultor autoriza y una persona entra o no
  {
    const url = (await import('node:url')).pathToFileURL(path.join(raiz23, 'public/nube-prueba.js')).href;
    const antes = { w: globalThis.window, ls: globalThis.localStorage, ce: globalThis.CustomEvent, lo: globalThis.location }, mem = {};
    globalThis.window = { addEventListener() {}, dispatchEvent() {} }; globalThis.CustomEvent = class {};
    globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    try {
      globalThis.location = { search: '' };
      const C = await import(url + '?c=' + Date.now());
      ok((await C.guiaMiAcceso('cualquiera@x.cl')).rol === 'consultor', 'sin ?yo= la versión de prueba actúa como consultor');
      await C.guiaAccesoAgregar({ correo: ' Ana@Empresa.cl ', n: 'Ana Pérez', e: 'Contabilízate' });
      let lista = null; const off = C.guiaAccesoEscuchar((l) => { lista = l; }); off();
      ok(lista && lista.length === 1 && lista[0].correo === 'ana@empresa.cl' && lista[0].n === 'Ana Pérez' && lista[0].e === 'Contabilízate', 'el consultor autoriza a una persona (el correo se guarda en minúsculas y sin espacios)');
      globalThis.location = { search: '?yo=Ana@Empresa.cl' };
      const I = await import(url + '?i=' + Date.now());
      const a1 = await I.guiaMiAcceso('Ana@Empresa.cl'), a2 = await (async () => { globalThis.location = { search: '?yo=otra@x.cl' }; const J = await import(url + '?j=' + Date.now()); return J.guiaMiAcceso('otra@x.cl'); })();
      ok(a1.ok && a1.rol === 'invitado' && a1.n === 'Ana Pérez' && !a2.ok, 'la persona autorizada entra como invitada y quien no está en la lista no entra');
      await C.guiaAccesoQuitar('ANA@empresa.cl');
      globalThis.location = { search: '?yo=ana@empresa.cl' };
      ok(!(await (await import(url + '?k=' + Date.now())).guiaMiAcceso('ana@empresa.cl')).ok, 'al quitarla, la persona pierde el acceso');
    } finally { globalThis.window = antes.w; globalThis.localStorage = antes.ls; globalThis.CustomEvent = antes.ce; globalThis.location = antes.lo; if (antes.w === undefined) delete globalThis.window; if (antes.ls === undefined) delete globalThis.localStorage; if (antes.ce === undefined) delete globalThis.CustomEvent; if (antes.lo === undefined) delete globalThis.location; }
  }
  // ── ingreso sin cuenta Google: enlace al correo ──
  ok(/export async function guiaEnviarEnlace\(email\)/.test(leer23('public/nube.js')) && /A\.sendSignInLinkToEmail\(auth, correo, \{ url: location\.origin \+ location\.pathname \+ '\?guia=1', handleCodeInApp: true \}\)/.test(leer23('public/nube.js')) && /A\.isSignInWithEmailLink\(auth, location\.href\)/.test(leer23('public/nube.js')) && /A\.signInWithEmailLink\(auth, correo, location\.href\)/.test(leer23('public/nube.js')) && /pedirCorreo: true/.test(leer23('public/nube.js')), 'la nube envía un enlace al correo y completa el ingreso al abrirlo (pidiendo el correo si se abre en otro equipo)');
  ok(['guiaEnviarEnlace', 'guiaCompletarEnlace'].every((x) => new RegExp('export (async )?function ' + x + '\\(').test(leer23('public/nube.js')) && new RegExp('export (async )?function ' + x + '\\(').test(leer23('public/nube-prueba.js'))), 'la versión de prueba tiene las mismas funciones del ingreso por enlace');
  ok(/Ingresar con Google/.test(gj) && /¿No tiene cuenta de Google\? Reciba un enlace de acceso en su correo/.test(gj) && /id="gp-em" type="email"/.test(gj) && /window\.guiaEnlaceCorreo = async/.test(gj) && /auth\/operation-not-allowed/.test(gj) && /revise la carpeta de correo no deseado/.test(gj) && /Confirme su correo/.test(gj) && /window\.guiaConfirmar = async/.test(gj), 'la pantalla de ingreso ofrece Google o un enlace al correo, avisa si el ingreso por correo no está habilitado y pide confirmar el correo si se abre en otro equipo');
  ok(/class="gp-acc">\$\{acc\}<\/div>/.test(gj) && !/<p class="gp-acc">/.test(gj), 'el formulario de ingreso no queda dentro de un párrafo');
  ok(/El enlace no sirve \(ya se usó o venció\)\. Pida uno nuevo\./.test(gj), 'si el enlace del correo ya se usó o venció, lo dice');
  // ── freno a copiar e imprimir para las personas del cliente ──
  ok(/function guiaProteger\(si\)/.test(gj) && /guiaProteger\(a\.rol === 'invitado'\)/.test(gj) && /guiaN\.alCambiarUsuario\(async \(u\) => \{\n    guiaProteger\(false\);/.test(gj), 'el freno se activa solo para las personas invitadas (no para los consultores) y se quita al salir o cambiar de cuenta');
  ok(['contextmenu', 'copy', 'cut', 'dragstart', 'selectstart', 'keydown'].every((t) => gj.includes("['" + t + "'")) && /\['c', 'x', 'a', 'p', 's', 'u'\]/.test(gj) && /e\.target\.closest\('input,textarea'\)\) return;/.test(gj), 'bloquea el menú del clic derecho, copiar, cortar, arrastrar, seleccionar y los atajos de copiar, seleccionar todo, imprimir, guardar y ver código (sin molestar a los campos de texto)');
  ok(/body\.gp-protegida \.gp,body\.gp-protegida \.gp \*\{-webkit-user-select:none;user-select:none/.test(cs) && /@media print\{body\.gp-protegida \.screen\{display:none!important\}body\.gp-protegida::before\{content:'Esta guía es confidencial: no se puede imprimir ni guardar como PDF\.'/.test(cs), 'no se puede seleccionar el texto y al imprimir o guardar como PDF solo sale un aviso de confidencialidad');
  ok(/Es un freno, NO una garantía: no impide capturas de pantalla ni fotos/.test(gj), 'queda escrito que es un freno y no una garantía');
  // ── no se envía nada a quien no está registrado ──
  {
    const ng = leer23('public/nube.js'), np2 = leer23('public/nube-prueba.js');
    ok(/if \(!\(await guiaCorreoRegistrado\(correo\)\)\) \{ const e = new Error\('correo no registrado'\); e\.code = 'guia\/no-registrado'; throw e; \}/.test(ng) && ng.indexOf("e.code = 'guia/no-registrado'") < ng.indexOf('A.sendSignInLinkToEmail(auth, correo'), 'antes de enviar el enlace se comprueba que el correo esté registrado: si no lo está, no se envía nada');
    ok(/const hashCorreo = async \(c\) =>/.test(ng) && /crypto\.subtle\.digest\('SHA-256'/.test(ng) && /await F\.setDoc\(F\.doc\(db, 'guia_registro', await hashCorreo\(correo\)\)/.test(ng) && /await F\.deleteDoc\(F\.doc\(db, 'guia_registro', await hashCorreo\(correo\)\)\)/.test(ng) && /export async function guiaAccesoSincronizar\(lista\)/.test(ng), 'al autorizar se marca el correo como registrado (por su hash), al quitarlo se desmarca, y las personas ya autorizadas se marcan solas');
    ok(['guiaCorreoRegistrado', 'guiaAccesoSincronizar'].every((x) => new RegExp('export (async )?function ' + x + '\\(').test(ng) && new RegExp('export (async )?function ' + x + '\\(').test(np2)), 'la nube y la versión de prueba tienen las mismas funciones de la comprobación');
    const rg2 = rg.slice(rg.indexOf('match /guia_registro/'), rg.indexOf('match /sesiones/{id}'));
    ok(/allow get: if h\.matches\('\^\[0-9a-f\]\{64\}\$'\);/.test(rg2) && /allow list: if false;/.test(rg2) && /allow create, update: if esConsultor\(\)/.test(rg2) && /allow delete: if esConsultor\(\);/.test(rg2), 'las reglas dejan preguntar por un correo concreto (su hash) pero no listar, y solo los consultores marcan y desmarcan');
    // el hash del navegador coincide con SHA-256 de verdad
    const nodeHash = (await import('node:crypto')).createHash('sha256').update('ana@empresa.cl').digest('hex');
    const navHash = Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode('ana@empresa.cl'))), (b) => b.toString(16).padStart(2, '0')).join('');
    ok(nodeHash === navHash && nodeHash.length === 64 && /^[0-9a-f]{64}$/.test(nodeHash), 'el nombre del documento es el SHA-256 del correo (64 caracteres hexadecimales)');
    // prueba real de la versión de prueba: a quien no está registrado no se le envía nada; al registrado sí
    const url = (await import('node:url')).pathToFileURL(path.join(raiz23, 'public/nube-prueba.js')).href;
    const antes2 = { w: globalThis.window, ls: globalThis.localStorage, ce: globalThis.CustomEvent, lo: globalThis.location }, mem2 = {};
    globalThis.window = { addEventListener() {}, dispatchEvent() {} }; globalThis.CustomEvent = class {};
    globalThis.localStorage = { getItem: (k) => (k in mem2 ? mem2[k] : null), setItem: (k, v) => { mem2[k] = String(v); }, removeItem: (k) => { delete mem2[k]; } };
    try {
      globalThis.location = { search: '?yo=intruso@otra.cl' };
      const M = await import(url + '?r=' + Date.now());
      let codigo = null; try { await M.guiaEnviarEnlace('intruso@otra.cl'); } catch (e) { codigo = e.code; }
      ok(codigo === 'guia/no-registrado' && !(await M.guiaMiAcceso('intruso@otra.cl')).ok, 'a un correo no registrado no se le envía el enlace ni se le da acceso');
      globalThis.location = { search: '' };
      const K2 = await import(url + '?s=' + Date.now());
      await K2.guiaAccesoAgregar({ correo: 'Valeria.Ferrada@Contabilizate.cl', n: 'Valeria', e: 'Contabilízate' });
      ok(await K2.guiaCorreoRegistrado(' valeria.ferrada@contabilizate.cl ') && !(await K2.guiaCorreoRegistrado('otra@x.cl')), 'un correo registrado se reconoce (sin importar mayúsculas ni espacios) y uno que no lo está, no');
    } finally { globalThis.window = antes2.w; globalThis.localStorage = antes2.ls; globalThis.CustomEvent = antes2.ce; globalThis.location = antes2.lo; if (antes2.w === undefined) delete globalThis.window; if (antes2.ls === undefined) delete globalThis.localStorage; if (antes2.ce === undefined) delete globalThis.CustomEvent; if (antes2.lo === undefined) delete globalThis.location; }
  }
  ok(/id="gg-f"/.test(ih) && /onsubmit="guiaAgregar\(event\)"/.test(ih) && /id="gg-lista"/.test(ih) && /function guiaAgregar\(ev\)/.test(gj) && /Nube\.guiaAccesoQuitar\(b\.dataset\.c\)/.test(gj) && /ingrese con su cuenta de Google/.test(gj), 'el diálogo del consultor tiene la lista de personas autorizadas (agregar y quitar) y el mensaje de WhatsApp avisa que se ingresa con Google');
  ok(/<div id="sg" class="screen"><div id="gp-c"><\/div><\/div>/.test(ih) && ih.indexOf('src="porque.js"') < ih.indexOf('src="guia.js"') && ih.indexOf('src="guia.js"') > ih.indexOf('src="app.js"'), 'la página tiene su pantalla y carga guia.js después de la aplicación (se dibuja al terminar de cargar, por encima de la pantalla de espera)');
  ok(/body\.guia \.topbar,body\.guia \.nvbar,body\.guia #sb/.test(cs), 'la guía se ve limpia, sin la barra de la aplicación ni el menú');

  // ── el consultor: solo el enlace, para mandarlo por WhatsApp u otro medio ──
  ok(/id: 'gui', ic: 'book-open-check', t: 'Guía previa para el cliente', fn: \(\) => guiaDlg\(\)/.test(lj), 'el menú del consultor tiene «Guía previa para el cliente»');
  ok(/id="dlg-guia"/.test(ih) && /id="gg-url" readonly/.test(ih) && /onclick="guiaCopiar\(\)"/.test(ih) && /id="gg-wa"/.test(ih) && !/textarea|Texto sugerido|Guardar como PDF/.test(ih.slice(ih.indexOf('id="dlg-guia"'), ih.indexOf('</dialog>', ih.indexOf('id="dlg-guia"')))), 'el diálogo da el enlace, un botón para copiarlo y otro para enviarlo por WhatsApp (sin textos de correo)');
  ok(/'https:\/\/wa\.me\/\?text=' \+ encodeURIComponent\(guiaMensaje\(\)\)/.test(gj) && /function guiaMensaje\(\)/.test(gj) && /navigator\.clipboard\.writeText/.test(gj), 'WhatsApp se abre con un mensaje corto y el enlace; copiar usa el portapapeles');
  const previo3 = cs.slice(0, cs.indexOf('/* ── guía previa a la sesión (guia.js) ── */'));
  ok(previo3.length > 1000 && !/\.gp-|\.gg-/.test(previo3), 'ninguna clase gp- o gg- existía antes');
}

seccion('32. Pizarra: escritura en vivo (se ve lo que alguien escribe antes de publicarlo)');
{
  const raiz24 = path.resolve(path.dirname(file), '..');
  const leer24 = (f) => fs.readFileSync(path.join(raiz24, f), 'utf8').replace(/\r\n/g, '\n');
  const pz = leer24('public/pizarra.js'), ng = leer24('public/nube.js'), np = leer24('public/nube-prueba.js'), rg = leer24('firestore.d360.rules'), cs = leer24('public/styles.css'), sj = leer24('public/sesiones.js');
  const sb = sandbox, B = sb.pzBorradorOk;

  // ── lo que llega de la base de datos nunca se usa tal cual ──
  const bien = { a: 'Marcela Rojas', r: 'cliente', c: 'Gerente', q: 'GOB-05', x: 'Estamos revisando' };
  ok(B(bien) && B(bien).a === 'Marcela Rojas' && B(bien).r === 'cliente' && B(bien).c === 'Gerente' && B(bien).q === 'GOB-05' && B(bien).x === 'Estamos revisando', 'un borrador válido se acepta tal cual');
  ok(B(null) === null && B('x') === null && B({ ...bien, x: '' }) === null && B({ ...bien, x: '   \n ' }) === null && B({ ...bien, a: '' }) === null && B({ ...bien, q: '' }) === null && B({ q: 'GOB-05', x: 'hola' }) === null, 'sin nombre, sin pregunta o sin texto no hay nada que mostrar');
  const largo = B({ ...bien, a: 'N'.repeat(100), c: 'C'.repeat(100), q: 'Q'.repeat(60), x: 'x'.repeat(5000) });
  ok(largo.a.length === 60 && largo.c.length === 60 && largo.q.length === 40 && largo.x.length === 2000, 'se recortan el nombre (60), el cargo (60), la pregunta (40) y el texto (2.000)');
  ok(B({ ...bien, r: 'admin' }).r === 'cliente' && B({ ...bien, r: 'consultor' }).r === 'consultor' && B({ ...bien, c: 5 }).c === '' && B({ ...bien, a: '  Ana   Soto ' }).a === 'Ana Soto', 'un rol raro se trata como cliente, un cargo que no es texto se ignora y se limpian los espacios');

  // ── la tarjeta «escribiendo…» ──
  const f1 = sb.pzFantasma(B(bien), false), f2 = sb.pzFantasma(B({ ...bien, r: 'consultor' }), true), f3 = sb.pzFantasma(B({ ...bien, q: 'general' }), true);
  ok(/class="pz-e pz-fan pz-cli"/.test(f1) && /Marcela Rojas/.test(f1) && /Gerente/.test(f1) && />escribiendo<i class="pz-pts"/.test(f1) && /Estamos revisando/.test(f1) && !/>en GOB-05</.test(f1), 'la tarjeta muestra quién escribe, su cargo, «escribiendo…» y el borrador (en el hilo de la pregunta no repite la pregunta)');
  ok(/pz-fan pz-con/.test(f2) && />Consultor</.test(f2) && />en GOB-05</.test(f2) && />en la pizarra general</.test(f3), 'en la pizarra general dice en qué pregunta escribe, y distingue al consultor');
  const xss = sb.pzFantasma(B({ ...bien, a: '<img src=x onerror=alert(1)>', x: '<script>alert(2)</script>', q: '"><b>' }), true);
  ok(!/<img|<script/.test(xss) && /&lt;script&gt;/.test(xss) && /&quot;&gt;&lt;b&gt;/.test(xss), 'nada de lo que escriben los demás se dibuja sin escapar');

  // ── cómo se comparte ──
  ok(/PZS\.pid = nuevoId\(\);/.test(pz) && /Math\.max\(250, 900 - \(ahora\(\) - ultEnvio\)\)/.test(pz) && /enviado\.x === x && enviado\.q === q/.test(pz), 'cada dispositivo comparte su borrador con un pequeño retardo (no en cada tecla) y no repite lo ya enviado');
  ok(/t - llegada\[b\.id\]\.t < 25000/.test(pz) && /setInterval\(\(\) => \{ if \(PZS\.borradores\.length\) pintarBorradores\(\); \}, 4000\)/.test(pz) && /d\.id === PZS\.pid/.test(pz), 'el borrador desaparece a los 25 s sin cambios (con la hora de este equipo) y uno no ve el suyo');
  ok(/ta\.addEventListener\('input', \(\) => \{ borr\.texto = ta\.value; mostrarError\(''\); PZS\.emitirBorrador\(clv, ta\.value\); \}\)/.test(pz) && /ta\.addEventListener\('blur'/.test(pz) && /document\.activeElement !== ta\) PZS\.quitarBorrador\(\)/.test(pz) && /ta\.value = ''; PZS\.quitarBorrador\(\);/.test(pz) && /addEventListener\('pagehide', \(\) => PZS\.quitarBorrador\(\)\)/.test(pz), 'se comparte al escribir y se quita al publicar, al dejar el cuadro unos segundos o al cerrar la página');
  ok(/if \(!x\.trim\(\)\) return PZS\.quitarBorrador\(\);/.test(pz) && /const a = autor\(\); if \(!a\.autor\) return;/.test(pz), 'si se borra el texto se quita el borrador, y el cliente que aún no escribió su nombre no comparte nada');
  ok(/PZS\.rol === 'consultor' \? \(PZS\.vivoTk && typeof en !== 'undefined' && en\.viv \? PZS\.vivoTk : null\)/.test(pz) && /escucharEscribiendo\(tk\);\n  \};\n  \/\*\* Cliente en sus resultados/.test(pz) && /pararEscribiendo\(\);\n    if \(!tk \|\| !PZS\.N/.test(pz), 'solo funciona dentro de una reunión en vivo (consultor e invitados) y se detiene al cerrarla');
  ok(/fantasmas\(\) \{/.test(pz) && /op\.todas \|\| b\.q === qid/.test(pz) && /vista\.pintar\(\); vista\.fantasmas\(\);/.test(pz) && /classList\.add\('pz-nuevo'\)/.test(pz) && /classList\.toggle\('pz-hay', hay\)/.test(pz), 'el hilo de cada pregunta muestra solo los borradores de esa pregunta, la general muestra todos, los comentarios nuevos se destacan y el botón Pizarra avisa');
  ok(/Lo que se escribe aquí lo ven todos los participantes, incluso mientras lo escriben/.test(pz), 'el aviso de la pizarra dice que los demás ven lo que se escribe mientras se escribe');

  // ── datos y reglas ──
  const fns = ['pzEscribiendo', 'pzEscribiendoQuitar', 'pzEscribiendoEscuchar', 'pzEscribiendoLimpiar'];
  ok(fns.every((f) => new RegExp('export (async )?function ' + f + '\\(').test(ng) && new RegExp('export (async )?function ' + f + '\\(').test(np)), 'la nube y la versión de prueba tienen las mismas funciones de escritura en vivo');
  ok(/pzEscribiendoLimpiar\(tkV\)/.test(ng) && /N\.pzEscribiendoLimpiar\(en\.viv\.token\)/.test(sj), 'al terminar la reunión y al eliminar la sesión se borran los borradores');
  const bl = rg.slice(rg.indexOf('match /escribiendo/{pid}'), rg.indexOf('// Pizarra en vivo: mientras'));
  ok(/allow get, list: if esConsultor\(\) \|\| enlaceVigente\(\);/.test(bl) && /hasOnly\(\['a', 'r', 'c', 'q', 'x', 't'\]\)/.test(bl) && /x\.size\(\) <= 2000/.test(bl) && /\(request\.resource\.data\.r == 'cliente' \|\| esConsultor\(\)\)/.test(bl) && /request\.resource\.data\.t == request\.time/.test(bl) && /allow delete: if esConsultor\(\) \|\| enlaceVigente\(\);/.test(bl), 'las reglas dejan leer y escribir su borrador a quien está en la reunión (nadie puede hacerse pasar por consultor) y limitan los campos y los tamaños');
  ok(/\.pz-fan\{opacity:\.82/.test(cs) && /prefers-reduced-motion:reduce\)\{\.pz-fan,\.pz-nuevo,\.pz-pts b,\.pz-hay::after\{animation:none\}/.test(cs) && /@media print\{\.pz-fans\{display:none!important\}\}/.test(cs), 'las animaciones respetan «reducir movimiento» y los borradores no salen en los PDF');
}

seccion('33. Glosario de protección de datos (un enlace, pestañas y palabras subrayadas en el cuestionario)');
{
  const raiz33 = path.resolve(path.dirname(file), '..');
  const leer33 = (f) => fs.readFileSync(path.join(raiz33, f), 'utf8').replace(/\r\n/g, '\n');
  const gj = leer33('public/glosario.js'), ih = leer33('public/index.html'), sj = leer33('public/sesiones.js'), lj = leer33('public/lateral.js'), cs = leer33('public/styles.css'), aj = leer33('public/app.js'), vj = leer33('public/vivo.js'), gu = leer33('public/guia.js'), pj = leer33('public/porque.js');
  const wl = {}; vm.runInNewContext(leer33('public/ley-texto.js'), { window: wl }); const L = wl.LEY;
  const sb = sandbox;
  const lugar = { origin: 'https://d360-assessment.web.app', pathname: '/' };
  const cuerpo = gj.slice(0, gj.indexOf('\nif (typeof location !== \'undefined\' && typeof document'));
  const G = new Function('location', 'refLey', cuerpo + `
return { GLOSARIO, GLO_CATS, gloNorm, gloParrafos, gloResumen, gloLista, gloPintarFicha, gloPintarTabs, gloPintarLista, glosarioBtn, glosarioEnlace, glosarioMensaje, glosarioHtml,
  estado: (c, b, s) => { gloCat = c; gloBusca = b; gloSel = s; },
  marcar: (txt) => { gloArmar(); gloRe.lastIndex = 0; const out = []; let m; while ((m = gloRe.exec(txt))) out.push(gloIdx[m.findIndex((x, k) => k > 0 && x !== undefined) - 1] + ':' + m[0]); return out; } };`)(lugar, sb.refLey);
  const T = G.GLOSARIO, ids = T.map((t) => t.id), cats = G.GLO_CATS.map((c) => c.id);
  const t = (id) => T.find((x) => x.id === id);

  // ── contenido ──
  ok(T.length >= 80 && new Set(ids).size === ids.length && ids.every((i) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(i)), 'el glosario tiene al menos 80 términos, cada uno con un identificador único');
  ok(T.every((x) => x.t && x.n && cats.includes(x.c) && x.d && x.d.length >= 40), 'cada término tiene nombre, nombre corto, tema y una explicación en palabras simples');
  ok(G.GLO_CATS.every((c) => T.some((x) => x.c === c.id)), 'todos los temas del glosario tienen al menos un término');
  ok(T.filter((x) => x.c !== 'd360').every((x) => x.l && x.ej), 'los términos de la ley (no los del D360°) dicen qué dice la ley y traen un ejemplo');
  ok(T.every((x) => (x.rel || []).every((r) => ids.includes(r) && r !== x.id)), 'los «ver también» llevan a términos que existen');
  ok(T.every((x) => ['t', 'n', 's', 'd', 'l', 'ej'].every((c) => !x[c] || !/[<>&"]/.test(x[c]))), 'los textos del glosario no llevan caracteres que se confundan con HTML (la ley se dibuja sin escapar)');
  ok(T.every((x) => !x.bp || /relación|no (usa|define|menciona)|no lo exige/i.test(x.l || '')), 'lo que la ley no define lleva la marca y su texto lo aclara');
  ok(T.every((x) => !('q' in x)), 'ya no hay enlaces sueltos por pregunta ni por término: el glosario se comparte completo');

  // ── cada artículo y letra citada existe en el texto oficial ──
  const malos = [];
  for (const x of T) {
    if (!x.l) continue;
    for (const c of sb.citasLey(x.l)) {
      for (const it of c.items) {
        const a = L.a[it.a];
        if (!a) { malos.push(x.id + ': art. ' + it.a); continue; }
        for (const y of it.l) if (!a.p.some((p) => p.startsWith(y + ') '))) malos.push(x.id + ': art. ' + it.a + ' ' + y + ')');
      }
    }
  }
  ok(malos.length === 0, 'todos los artículos y letras que cita el glosario existen en el texto oficial de la ley' + (malos.length ? ' (fallan: ' + malos.join(', ') + ')' : ''));
  ok(T.filter((x) => x.l).every((x) => sb.leyTokens(x.l).length >= 1 || x.bp), 'cada «qué dice la ley» cita al menos un artículo');

  // ── DPO ──
  const dpo = t('dpo');
  ok(dpo && T.indexOf(dpo) === 0 && /^DPO · DPD$/.test(dpo.s) && /«DPD» es su sigla en español y «DPO», en inglés \(Data Protection Officer\)/.test(dpo.d) && /delegado de protección de datos personales/.test(dpo.d), 'el DPO es el primer término y explica que la ley lo llama «delegado de protección de datos personales»');
  ok(/voluntario/.test(dpo.l) && /«podrá»/.test(dpo.l) && /art\. 50/.test(dpo.l) && /micro, pequeñas y medianas empresas/.test(dpo.l) && /art\. 50 a\) a h\)/.test(dpo.l) && /art\. 49 a\)/.test(dpo.l) && /estricto secreto/.test(dpo.l), 'el DPO se explica como lo dice la ley: voluntario, lo designa la máxima autoridad, las pymes pueden asumirlo, funciones a) a h), secreto y art. 49');
  const art50 = L.a['50'].p.join(' ');
  ok(/podrá designar un delegado/.test(art50) && /micro, pequeñas y medianas empresas, el dueño o sus máximas autoridades podrán asumir personalmente/.test(art50) && /estricto secreto/.test(art50), 'lo que el glosario dice del DPO coincide con el art. 50 del texto oficial');

  // ── cifras y reglas que el glosario repite ──
  const inf = t('infracciones').l;
  ok(/5\.000 UTM/.test(inf) && /10\.000 UTM/.test(inf) && /20\.000 UTM/.test(inf) && /tres veces/.test(inf) && /amonestación escrita/.test(inf), 'las multas (5.000, 10.000 y 20.000 UTM, amonestación y hasta el triple por reincidencia) coinciden con el art. 35');
  const a35 = L.a['35'].p.join(' ');
  ok(/hasta 5\.000 unidades tributarias mensuales/.test(a35) && /hasta 10\.000 unidades tributarias mensuales/.test(a35) && /hasta 20\.000 unidades tributarias mensuales/.test(a35) && /hasta tres veces el monto/.test(a35), 'el art. 35 del texto oficial dice lo mismo');
  ok(/30 días corridos/.test(t('plazo-respuesta').l) && /otros 30 días corridos/.test(t('plazo-respuesta').l) && /30 días hábiles/.test(t('plazo-respuesta').l) && /dos días hábiles/.test(t('bloqueo').l), 'los plazos (30 días corridos prorrogables por otros 30, reclamo en 30 días hábiles, bloqueo en 2 días hábiles) coinciden con el art. 11');
  const a11 = L.a['11'].p.join(' ');
  ok(/treinta días corridos/.test(a11) && /treinta días hábiles/.test(a11) && /dos días hábiles/.test(a11), 'el art. 11 del texto oficial dice lo mismo');
  ok(/sin dilaciones indebidas/.test(t('vulneracion').l) && /no fija un plazo en horas/.test(t('vulneracion').l) && /sin dilaciones indebidas/.test(L.a['14 sexies'].p.join(' ')), 'la vulneración de seguridad se reporta «sin dilaciones indebidas», sin inventar un plazo en horas');
  ok(/14 años|catorce/.test(t('ninos').l) && /16 años/.test(t('ninos').l) && /menores de catorce años/.test(L.a['16 quáter'].p.join(' ')) && /dieciséis años/.test(L.a['16 quáter'].p.join(' ')), 'las edades de los niños y adolescentes (14 y 16 años) coinciden con el art. 16 quáter');
  ok(/ARCOP/.test(t('arcop').s) && /no aparece en la ley/.test(t('arcop').d) && /seis derechos/.test(t('arcop').l), '«ARCOP» se explica como sigla de uso común y se aclara que son seis derechos');
  const a41 = L.a['41'].p.join(' '), a40 = L.a['40'].p.join(' '), a38 = L.a['38'].p.join(' '), a52 = L.a['52'].p.join(' '), a42 = L.a['42'].p.join(' ');
  ok(/treinta días hábiles/.test(a41) && /seis meses/.test(a41) && /quince días hábiles/.test(a41) && /tres días hábiles/.test(a41) && /30 días hábiles/.test(t('reclamo-agencia').l) && /seis meses/.test(t('reclamo-agencia').l) && /15 días hábiles/.test(t('reclamo-agencia').l) && /tres días hábiles/.test(t('reclamo-agencia').l), 'el reclamo ante la Agencia (30 días hábiles, seis meses, 15 días hábiles para impugnar, 3 días hábiles para el bloqueo) coincide con el art. 41');
  ok(/cuatro años/.test(a40) && /tres años/.test(a40) && /cuatro años/.test(t('prescripcion').l) && /tres años/.test(t('prescripcion').l) && /cinco años/.test(t('prescripcion').l) && /cinco años/.test(L.a['47'].p.join(' ')), 'la prescripción (4 años las acciones, 3 las sanciones, 5 las civiles) coincide con los arts. 40 y 47');
  ok(/veinticuatro meses/.test(a38) && /treinta días/.test(a38) && /24 meses/.test(t('sanciones-accesorias').l) && /30 días/.test(t('sanciones-accesorias').l), 'la suspensión de operaciones (24 meses, hasta 30 días) coincide con el art. 38');
  ok(/tres años/.test(a52) && /tres años/.test(t('certificacion').d), 'la certificación dura tres años, como dice el art. 52');
  ok(/quince días hábiles/.test(a42) && /15 días hábiles/.test(t('sancionatorio').l), 'los descargos son en 15 días hábiles, como dice el art. 42');
  ok(/cinco años/.test(L.a['18'].p.join(' ')) && /cinco años/.test(t('datos-financieros').l) && /cinco años/.test(L.a['39'].p.join(' ')) && /cinco años/.test(t('registro-sanciones').l), 'los cinco años de las deudas (art. 18) y del registro público (art. 39) coinciden con la ley');

  // ── términos propios del D360°: deben coincidir con la aplicación ──
  ok(D.every((d) => t('d360').d.includes(d.n)), 'el término D360° nombra las ocho dimensiones tal como están en la aplicación');
  ok(/if\(s<=20\)return\{n:0,nm:'Inexistente'/.test(aj) && /if\(s<=40\)return\{n:1,nm:'Reactivo'/.test(aj) && /if\(s<=60\)return\{n:2,nm:'Parcial'/.test(aj) && /if\(s<=80\)return\{n:3,nm:'Gestionado'/.test(aj) && /Inexistente \(0 a 20\), Reactivo \(21 a 40\), Parcial \(41 a 60\), Gestionado \(61 a 80\) y Optimizado \(81 a 100\)/.test(t('madurez').d), 'los niveles de madurez del glosario son los que calcula la aplicación');
  ok(/h: 30, n: 'Crítico'/.test(pj) && /h: 55, n: 'Alto'/.test(pj) && /h: 79, n: 'Medio'/.test(pj) && /PQ_OBJ = 80/.test(pj) && /crítico \(hasta 30\), alto \(31 a 55\) y medio \(56 a 79\)/.test(t('nivel-riesgo').d), 'los tramos de riesgo del glosario son los que usa la aplicación');
  ok(OLAS.every((o) => t('hoja-de-ruta').d.includes('«' + o.t + '»')), 'las cuatro etapas de la hoja de ruta se nombran como en la aplicación');
  ok(/No cambia el puntaje/.test(t('alerta-critica').d) && /Una alerta no cambia el puntaje/.test(pj), 'la alerta crítica se explica como en la aplicación: no cambia el puntaje');

  // ── búsqueda y párrafos ──
  ok(G.gloNorm('Delegación ÁÉÍÓÚ Ñandú') === 'delegacion aeiou nandu', 'la búsqueda ignora tildes y mayúsculas');
  ok(T.every((x) => !x.l || G.gloParrafos(x.l).join(' ') === x.l && G.gloParrafos(x.l).every((p) => /^[A-ZÁÉÍÓÚÑ«]/.test(p))), 'al partir los textos largos en párrafos no se pierde nada ni se corta un «art. N»');
  ok(T.every((x) => { const r = G.gloResumen(x.d); return r.length > 20 && x.d.startsWith(r); }), 'el resumen del globito es el comienzo de la explicación, sin cortar una oración');

  // ── palabras del cuestionario (subrayado punteado) ──
  ok(T.every((x) => (x.m || []).every((p) => { try { new RegExp(p.replace(/~/g, '\\p{L}*'), 'iu'); } catch (e) { return false; } return !/\((?!\?:)/.test(p.replace(/\\\(/g, '')); })), 'todos los patrones de palabras compilan y ninguno tiene grupos que desordenen la búsqueda');
  const hay = (txt, id, palabra) => G.marcar(txt).some((x) => x.startsWith(id + ':') && (!palabra || x.toLowerCase().endsWith(':' + palabra.toLowerCase())));
  ok(hay('¿Tiene designado un DPO o un delegado de protección de datos?', 'dpo', 'DPO') && hay('Sin delegado de protección de datos personales', 'dpo'), 'se reconoce «DPO» y «delegado de protección de datos»');
  ok(hay('Trata datos personales sensibles', 'dato-sensible') && !hay('Trata datos personales sensibles', 'dato-personal'), '«datos personales sensibles» es del término sensible, no del de dato personal');
  ok(hay('Pide el consentimiento y la base legal', 'consentimiento') && hay('Pide el consentimiento y la base legal', 'licitud', 'base legal') && hay('la transferencia internacional de datos', 'transferencia'), 'se reconocen consentimiento, base legal y transferencia internacional');
  ok(hay('contratos que exigen autorización para subcontratar', 'subencargado', 'subcontratar') && hay('se suprimen o devuelven los datos', 'supresion', 'suprimen') && hay('el cifrado y las copias de seguridad', 'respaldo') && hay('cifrado', 'cifrado'), 'se reconocen terminaciones distintas (subcontratar, suprimen, cifrado)');
  ok(G.marcar('Los perfiles de acceso de cada persona').length === 0 && G.marcar('guarda respaldo de la respuesta y certificados de asistencia').length === 0 && G.marcar('una agenda de reuniones y un procedimiento interno').length === 0, 'no se marcan palabras que solo se parecen: perfiles de acceso, respaldo de una respuesta, certificados de asistencia');
  ok(hay('la huella digital y un otro país o una unidad tributaria mensual', 'biometrico') && hay('la huella digital y un otro país o una unidad tributaria mensual', 'transferencia') && hay('la huella digital y un otro país o una unidad tributaria mensual', 'utm') && hay('datos de deudas o de historial financiero, bancario o comercial', 'datos-financieros') && hay('¿Cuenta con DPA y cláusulas de protección de datos?', 'atd', 'DPA') && hay('evaluación de impacto (EIPD)', 'eipd'), 'se reconocen las siglas y expresiones del cuestionario (deudas, DPA, EIPD)');
  ok(/if \(visto\.has\(id\)\) continue;\s+visto\.add\(id\);/.test(gj) && /GLO_SALTAR = '\.gl-w, button, a, input, textarea, select, script, style, svg, \.ref, \[data-nogl\]'/.test(gj), 'cada término se subraya una sola vez por pantalla y no se tocan botones, enlaces, campos ni citas de la ley');
  ok(/s\.className = 'gl-w'; s\.tabIndex = 0;/.test(gj) && /\.gl-w\{position:relative;z-index:2;border-bottom:1\.5px dotted var\(--brand-ink\);cursor:help\}/.test(cs) && /\.gl-tip\{position:fixed;/.test(cs), 'la palabra tiene subrayado punteado, se puede enfocar con el teclado y el globito flota sobre la pantalla');
  ok(/document\.addEventListener\('mouseover'/.test(gj) && /document\.addEventListener\('focusin'/.test(gj) && /e\.key === 'Escape'/.test(gj) && /gloToque/.test(gj) && /e\.preventDefault\(\); if \(gloTipEl && !gloTipEl\.hidden && gloTipDe === s\)/.test(gj), 'el significado aparece al pasar el cursor, al enfocar con el teclado y al tocar en el celular (sin elegir la respuesta), y se cierra con Escape');
  ok(/Ver en el glosario →/.test(gj) && /href="\?glosario=1#\$\{t\.id\}" target="_blank" rel="noopener"/.test(gj), 'el globito enlaza al término en el glosario, en otra pestaña');
  ok(/if\(typeof glosarioMarcarPregunta==='function'\)glosarioMarcarPregunta\(document\.getElementById\('qa'\)\)/.test(aj) && /glosarioMarcarPregunta\(\$\('sv-q'\)\)/.test(vj) && /glosarioMarcarGuia\(c\)/.test(gu), 'se subrayan las palabras en la pregunta del consultor, en la reunión en vivo y en la guía previa');
  ok(/todos\('\.qt, \.qs'\), todos\('\.opts'\), \.\.\.todos\('\.lp'\)/.test(gj), 'en la pregunta se leen primero el título y el subtítulo, luego las respuestas y al final los recuadros «por qué»');

  // ── siglas en español: DPD y MPI ──
  const mpi = t('programa-cumplimiento');
  ok(hay('Sin DPD designado', 'dpo', 'DPD') && hay('Sin DPO designado', 'dpo', 'DPO') && hay('Tiene un MPI vigente', 'programa-cumplimiento', 'MPI') && hay('un modelo de prevención de infracciones', 'programa-cumplimiento'), 'DPD y MPI se reconocen en el cuestionario, igual que DPO y «modelo de prevención»');
  ok(mpi.s === 'MPI' && /«MPI»/.test(mpi.d) && /Modelo de prevención de infracciones/.test(mpi.t) && /modelo de prevención de infracciones/i.test(L.a['49'].t), 'el MPI se explica como el «modelo de prevención de infracciones» de la ley (arts. 48 y 49)');
  G.estado('', 'dpd', ''); const bdpd = G.gloLista().some((x) => x.id === 'dpo'); G.estado('', 'mpi', ''); ok(bdpd && G.gloLista().some((x) => x.id === 'programa-cumplimiento'), 'buscar «dpd» encuentra al delegado y «mpi» al modelo de prevención'); G.estado('', '', '');

  // ── enlace único y mensaje ──
  ok(G.glosarioEnlace() === 'https://d360-assessment.web.app/?glosario=1', 'hay un solo enlace: ?glosario=1');
  ok(/glosario de protección de datos/.test(G.glosarioMensaje()) && G.glosarioMensaje().endsWith('?glosario=1') && !/#/.test(G.glosarioMensaje()), 'el mensaje para compartir termina con el enlace único');
  ok(/href="\?glosario=1" target="_blank" rel="noopener">Glosario<\/a>/.test(G.glosarioBtn()) && !/#/.test(G.glosarioBtn()), 'en la pregunta hay un enlace «Glosario» al glosario completo, no a términos sueltos');
  ok(/<i data-lucide="info"><\/i> ¿Por qué se pregunta esto\?<\/button>\$\{typeof glosarioBtn==='function'\?glosarioBtn\(\):''\}/.test(aj) && /¿Por qué se pregunta esto\?<\/button>\$\{typeof glosarioBtn === 'function' \? glosarioBtn\(\) : ''\}/.test(vj), 'el enlace al glosario aparece en la pregunta, tanto para el consultor como en la reunión en vivo');

  // ── pestañas, lista y ficha ──
  const html = G.glosarioHtml();
  ok(/id="gl-tabs" role="tablist"/.test(html) && /id="gl-lista"/.test(html) && /id="gl-ficha"/.test(html) && /id="gl-q"/.test(html) && /id="gl-cp-todo"/.test(html) && !/gl-cp"/.test(html + gj), 'la página tiene pestañas, lista, ficha, buscador y un único botón para copiar el enlace');
  G.estado('', '', '');
  const todos = G.gloLista();
  ok(todos.length === T.length && todos.every((x, i) => i === 0 || todos[i - 1].t.localeCompare(x.t, 'es') <= 0), 'en «Todos» se ven todos los términos por orden alfabético');
  G.estado('roles', '', '');
  ok(G.gloLista().length === T.filter((x) => x.c === 'roles').length && G.gloLista()[0].id === 'dpo', 'cada pestaña muestra solo los términos de su tema, y en «Quién es quién» el DPO va primero');
  G.estado('roles', 'consentimiento', '');
  ok(G.gloLista().some((x) => x.id === 'consentimiento') && G.gloLista().every((x) => /consentimiento/.test(G.gloNorm([x.t, x.n, x.s, x.k, x.d].join(' ')))), 'al buscar se ven los términos de todos los temas que coinciden');
  G.estado('', 'dpo', '');
  const bd = G.gloLista().some((x) => x.id === 'dpo'); G.estado('', 'dpia', '');
  ok(bd && G.gloLista().some((x) => x.id === 'eipd'), 'buscar «dpo» encuentra el delegado, y «dpia» encuentra la evaluación de impacto');
  G.estado('', 'xyzzyx', ''); ok(G.gloLista().length === 0, 'una búsqueda sin coincidencias no muestra términos'); G.estado('', '', '');
  const ficha = G.gloPintarFicha(dpo);
  ok(/<h2 id="gl-ft" tabindex="-1">Delegado de protección de datos personales/.test(ficha) && /Qué dice la ley/.test(ficha) && /<button type="button" class="ref" data-a="50"/.test(ficha) && /Ejemplo/.test(ficha) && /data-ir="programa-cumplimiento"/.test(ficha) && /id="gl-volver"/.test(ficha), 'la ficha muestra la explicación, qué dice la ley con artículos que abren el texto oficial, el ejemplo, términos relacionados y el botón para volver');
  ok(/aria-selected="true"/.test((G.estado('roles', '', ''), G.gloPintarTabs())) && (G.gloPintarTabs().match(/role="tab"/g) || []).length === G.GLO_CATS.length + 1, 'hay una pestaña por tema más «Todos», y la elegida está marcada'); G.estado('', '', '');
  ok(/matchMedia\('\(max-width: 760px\)'\)/.test(gj) && /gl-ver-ficha/.test(gj) && /@media\(max-width:760px\)\{[\s\S]*\.gl-cuerpo:not\(\.gl-ver-ficha\) \.gl-ficha\{display:none\}/.test(cs), 'en el celular se ve la lista y, al elegir un término, la ficha con un botón para volver');
  ok(/ArrowRight/.test(gj) && /role="tab"/.test(gj) && /aria-controls="gl-cuerpo"/.test(gj), 'las pestañas se pueden recorrer con las flechas del teclado');

  // ── es público y no usa la nube ──
  ok(!/nube\.js|firebase|import\(|localStorage/i.test(gj.replace(/\/\*[\s\S]*?\*\//, '')), 'el glosario es público: no usa la nube, no pide ingreso ni guarda nada');
  ok(/if \(P\.has\('guia'\) \|\| P\.has\('glosario'\)\) return;/.test(sj), 'con ?glosario=1 la aplicación no arranca la sesión ni Firebase');
  ok(/<div id="sgl" class="screen"><div id="gl-c"><\/div><\/div>/.test(ih) && /<script src="glosario\.js"><\/script>/.test(ih) && ih.indexOf('porque.js') < ih.indexOf('glosario.js') && ih.indexOf('glosario.js') < ih.indexOf('guia.js'), 'la pantalla del glosario existe y su script se carga después de app.js y antes de guia.js');
  ok(/document\.body\.classList\.add\('cliente', 'guia', 'glosario'\)/.test(gj) && /body\.guia \.topbar/.test(cs) && /html:has\(body\.glosario\)\{scroll-padding-top:12px\}/.test(cs), 'la página del glosario oculta el menú y las barras del consultor');

  // ── acceso del consultor ──
  ok(/\{ id: 'glo', ic: 'book-text', t: 'Glosario para compartir', fn: \(\) => glosarioDlg\(\)/.test(lj), 'el menú del consultor tiene «Glosario para compartir»');
  ok(/id="dlg-glo"/.test(ih) && /id="glo-url" readonly/.test(ih) && /onclick="glosarioCopiar\(\)"/.test(ih) && /id="glo-wa"/.test(ih) && /id="glo-abrir"/.test(ih) && !/id="glo-t"/.test(ih), 'el diálogo tiene un solo enlace para copiar, enviar por WhatsApp o abrir, sin elegir términos');
  ok(/function glosarioDlg\(\)/.test(gj) && /function glosarioCopiar\(\)/.test(gj) && /https:\/\/wa\.me\/\?text=' \+ encodeURIComponent\(glosarioMensaje\(\)\)/.test(gj), 'el diálogo arma el enlace y el mensaje de WhatsApp');
  ok(/El <a href="\?glosario=1" target="_blank" rel="noopener">glosario de protección de datos<\/a> los explica/.test(gu), 'la guía previa enlaza al glosario');
}

seccion('34. Revisión del 24-10-2026: preguntas de Gobierno, cierre de dimensión y puntaje en sesión');
{
  const raiz34 = path.resolve(path.dirname(file), '..');
  const leer34 = (f) => fs.readFileSync(path.join(raiz34, f), 'utf8').replace(/\r\n/g, '\n');
  const aj = leer34('public/app.js'), vj = leer34('public/vivo.js'), pj = leer34('public/pizarra.js'), cs = leer34('public/styles.css'), rj = leer34('public/ruta.js');
  const wl = {}; vm.runInNewContext(leer34('public/ley-texto.js'), { window: wl }); const L = wl.LEY;
  const sb = sandbox, gob = Q.filter((q) => q.dm === 'gobernanza' && !q.iS).sort((a, b) => a.o - b.o);
  const esc34 = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const q = (id) => Q.find((x) => x.id === id);

  // ── orden y contenido de Gobierno y liderazgo ──
  ok(gob.map((x) => x.id).join() === 'GOB-01,GOB-02,GOB-03,GOB-04,GOB-05,GOB-06,GOB-07', 'Gobierno se ordena de lo general a lo específico: modelo de prevención (MPI), política, estructura, responsable/encargado, DPO, revisión anual y presupuesto al final');
  ok(!q('GOB-01b') && !('cd' in q('GOB-05')) && !JSON.stringify(CL).includes('GOB-01b') && !/GOB-01b/.test(rj), 'GOB-01b se eliminó por completo: pregunta, disparador, semáforo y tabla de esfuerzo');
  const op3 = q('GOB-05').op[3], ex3 = q('GOB-05').ex[3];
  ok(/autonomía, facultades y recursos/.test(op3.d) && /cuenta con la autonomía, las facultades y los recursos necesarios para desempeñar sus funciones conforme a la ley/.test(ex3.t) && /autonomía respecto de la administración/.test(q('GOB-05').cx), 'la alternativa más madura del DPO incluye autonomía, facultades y recursos, con su fundamento en el art. 50');
  ok(/autonomía respecto de la administración/.test(L.a['50'].p.join(' ')) && /recursos materiales necesarios/.test(L.a['50'].p.join(' ')), 'el art. 50 del texto oficial dice lo mismo');
  ok(!/comité/.test(q('GOB-03').s) && /La ley no exige un comité/.test(q('GOB-03').cx), 'la estructura de gobierno ya no repite «comité» en el subtítulo y el «por qué» aclara que la ley no lo exige');
  ok(/modelo de prevención de infracciones \(MPI, art\. 49\)/.test(q('GOB-02').cx) && /Arts\. 14 ter a\) y 49/.test(q('GOB-02').ar), 'la política de tratamiento se relaciona con el modelo de prevención (MPI)');

  // ── preguntas nuevas ──
  for (const [id, art, ref] of [['GOB-04', ['2', '15 bis'], /responsable.*encargad/i], ['GOB-01', ['3', '48', '49'], /prevenir infracciones/]]) {
    const n = q(id);
    ok(n && n.dm === 'gobernanza' && !n.iS && n.op.length === 4 && n.ex.length === 4 && n.op.every((o, i) => o.v === i && o.l && o.d) && n.ex.every((e, i) => e.v === i && e.t) && n.ev && ref.test(n.q) && Array.isArray(n.fl) && n.fl.length === 0 && n.w > 0, id + ' tiene pregunta, cuatro niveles con descripción y ejemplo, evidencia y peso');
    ok(art.every((a) => sb.leyTokens(n.ar + ' ' + n.cx).includes(a) && L.a[a]) && sb.leyTokens(n.ar).every((a) => L.a[a] || /-/.test(a)), id + ' cita artículos que existen en el texto oficial (' + art.join(', ') + ')');
    ok(id in EF && JSON.stringify(CL).includes(id) && A.gobernanza.ac.length >= 7, id + ' tiene esfuerzo para la hoja de ruta y figura en el semáforo y en el plan de acción');
  }
  ok(/Arts\. 2 n\), 2 x\) y 15 bis/.test(q('GOB-04').ar) && /art\. 2 x/.test(q('GOB-04').cx) && /Tratamiento de datos a través de un tercero mandatario o encargado/.test(L.a['15 bis'].t), 'la pregunta de responsable y encargado se apoya en los arts. 2 n), 2 x) y 15 bis');
  ok(/prevenir la comisión de las infracciones/.test(L.a['48'].p.join(' ')) && /sin que sea obligatorio contar con un departamento especializado/.test(q('GOB-01').cx), 'la pregunta de prevención de infracciones se apoya en el art. 48 y aclara que no se exige un departamento especializado');
  ok(/"48": \{/.test(leer34('public/ley-ejemplos.js')), 'el recuadro de la ley explica y da un ejemplo del art. 48');

  // ── el acta no adelanta el puntaje global mientras el cuestionario está en curso ──
  { const parcial = new E2(); parcial.ans('GOB-02', 1); sb.window.PZ = { entries: [] };
    const dp = sb.docActa(parcial), pg = parcial.pg();
    ok(dp.includes('El cuestionario está en curso (1 de ' + pg.t + ' preguntas respondidas): el puntaje y el nivel global se calculan al terminarlo') && !/puntaje \d+%/.test(dp) && !/índice \d/.test(dp), 'con el cuestionario a medias, el acta no muestra el puntaje ni el nivel global');
    const completa = new E2(); for (const x of completa.ga()) completa.a[x.id] = 2;
    const dc = sb.docActa(completa);
    ok(/Nivel \d \(/.test(dc) && /puntaje \d+%/.test(dc), 'con el cuestionario completo, el acta sí muestra el resultado');
    delete sb.window.PZ; }

  // ── la guía previa y el cuestionario tienen las mismas preguntas y el mismo orden ──
  { const guiaH = sb.guiaHtml(), orden = new E2().ga(), pos = orden.map((x) => guiaH.indexOf('<h5 class="gp-pq-t"><span class="gp-pq-n">' + (orden.filter((y) => y.dm === x.dm).indexOf(x) + 1) + '</span>' + esc34(x.q) + '</h5>'));
    ok(orden.length === Q.filter((x) => !x.iS).length && pos.every((p) => p > 0) && pos.every((p, i) => i === 0 || p > pos[i - 1]), 'la guía previa lista todas las preguntas base del cuestionario, en el mismo orden (las de profundización solo aparecen en la sesión si la respuesta es baja)'); }

  // ── Ciclo de vida del dato y cierre de dimensión (reunión del 25-10) ──
  const r1 = q('REG-01'), r2 = q('REG-02'), textoR = (x) => JSON.stringify(x);
  ok(!/inventario vivo/i.test(textoR(r1)) && /Inventario con proceso de actualización permanente/.test(r1.op[3].d) && /Un inventario con proceso de actualización permanente indica/.test(r1.ex[3].t), '«inventario vivo» se reemplazó por «inventario con proceso de actualización permanente»');
  ok(/no genera por sí sola una sanción automática, pero es una buena práctica crítica/.test(r1.cx) && /arts\. 4 a 11/.test(r1.cx) && /art\. 14 ter/.test(r1.cx), 'el inventario se explica como buena práctica crítica (sin sanción automática por sí solo) para responder a los derechos de las personas');
  const r3 = q('REG-03');
  ok(/períodos de conservación/.test(r2.q) && !/anonimiz/.test(r2.q) && /finalidades y las obligaciones legales/.test(r2.q) && /elimina o anonimiza/.test(r3.q) && /anonimizarse/.test(r3.cx) && /irreversible/.test(r3.cx) && /suprimidos o anonimizados/.test(L.a['3'].p.join(' ')), 'la retención son dos preguntas: cómo se fijan y aplican los períodos de conservación (REG-02) y qué se hace al vencer el plazo, eliminar o anonimizar (REG-03), según el art. 3 c)');
  ok(/class="cd-esc" role="img"/.test(aj) && /\[10,30,50,70,90\]\.map/.test(aj) && /\.cd-esc span\.on\{/.test(cs), 'el cierre de dimensión muestra la escala de madurez con el nivel de esa dimensión marcado');

  // ── puntaje: ya no se muestra el porcentaje del nivel durante la sesión ──
  ok(/document\.getElementById\('pnv-s'\)\.textContent='';/.test(aj) && /pintarNivel\(n,'Esta dimensión · Nivel '\+n\+' — '\+lv\.nm,'',/.test(aj), 'durante las preguntas el nivel se muestra sin porcentaje');
  ok(/lv=hay\?en\.ml\(sc\.d\[dm\]\):null/.test(aj) && /hay=!!dm&&en\.ga\(\)\.some\(x=>x\.dm===dm&&en\.a\[x\.id\]!==undefined\)/.test(aj) && !/lv=hay\?en\.ml\(sc\.g\)/.test(aj.slice(aj.indexOf('function nivelVivo'), aj.indexOf('function nivelVivo') + 900)), 'mientras se responde, el nivel es el de la dimensión en curso (y solo si ya tiene respuestas), no el global');
  ok(/ant=nvDim===dm\?nvLive:null/.test(aj), 'al cambiar de dimensión no se avisa «subió de nivel» comparando con otra dimensión');

  // ── cierre de dimensión ──
  const f1 = /function cierreDimNecesario\(qid,n\)\{[^\n]*\}/.exec(aj);
  ok(f1, 'existe la función que decide cuándo corresponde el cierre de dimensión');
  if (f1) {
    const cierre = new Function('Q', 'D', 'en', f1[0] + '; return cierreDimNecesario;');
    const eC = new E2(); const gobTodas = eC.ga().filter((x) => x.dm === 'gobernanza');
    for (const x of gobTodas) eC.a[x.id] = 2;
    const ultima = gobTodas.sort((a, b) => a.o - b.o)[gobTodas.length - 1], primeraOtra = eC.ga().find((x) => x.dm === 'registro');
    ok(cierre(Q, D, eC)(ultima.id, primeraOtra) === 'gobernanza', 'al terminar todas las preguntas de una dimensión y pasar a la siguiente, corresponde el cierre');
    ok(cierre(Q, D, eC)('GOB-02', gobTodas.find((x) => x.id === 'GOB-03')) === null, 'dentro de la misma dimensión no hay cierre');
    delete eC.a['GOB-07'];
    ok(cierre(Q, D, eC)('GOB-06', primeraOtra) === null, 'si queda una pregunta sin responder en la dimensión, no se cierra');
    eC.a['GOB-07'] = 2;
    ok(cierre(Q, D, eC)(primeraOtra.id, gobTodas[0]) === null, 'al volver a una dimensión anterior no hay cierre');
  }
  ok(/function gn\(qid\)\{[^\n]*cierreDimNecesario\(qid,n\);if\(dm\)cierreDim\(dm,n\);else rq\(n\.id\)/.test(aj), 'al responder, «Siguiente» muestra el cierre de dimensión cuando corresponde');
  ok(/Dimensión \$\{i\} de \$\{D\.length\} completada/.test(aj) && /Nivel alcanzado en esta dimensión: <strong>\$\{esc\(lv\.nm\)\}<\/strong>/.test(aj) && /Puntaje de la dimensión: <strong>\$\{sc\}%<\/strong>/.test(aj) && /¿Está conforme con las respuestas de esta dimensión\? ¿Seguimos\?/.test(aj) && /Revisar las respuestas/.test(aj) && /Continuar con \$\{esc\(d2\.n\)\}/.test(aj), 'el cierre muestra la dimensión completada, su nivel (sin porcentaje), la pregunta «¿Seguimos?» y los botones para revisar o continuar');
  const cuerpoCierre = aj.slice(aj.indexOf('function cierreDimHtml('), aj.indexOf('lucide.createIcons();const t=document.getElementById(\'cd-t\')'));
  ok(!/sc\.g|\.gb\b/.test(cuerpoCierre) && /\.d\[dmId\]/.test(cuerpoCierre), 'el cierre muestra el puntaje de la dimensión que se termina, pero nunca el puntaje global');
  // el invitado de la reunión en vivo ve el mismo panel de fin de dimensión (sin botones)
  const vjv = leer34('public/vivo.js');
  ok(/cierreQid=mias\[mias\.length-1\]\.id;vivoPush\('cierre'\)/.test(aj) && /f=fase\|\|\(cierreQid&&act\?'cierre'/.test(aj) && /f==='cierre'\?cierreQid/.test(aj), 'el consultor publica la fase «cierre» en la reunión en vivo (y los guardados no la pisan)');
  ok(/d\.fase === 'cierre'/.test(vjv) && /cierreDimHtml\(e, q\.dm, n,/.test(vjv) && /Su consultor está confirmando las respuestas de esta dimensión/.test(vjv), 'el invitado ve el panel de fin de dimensión, con aviso de que su consultor está confirmando');
  ok(!/cd-act/.test(vjv) && /function cierreDimHtml\(e,dmId,n,pie\)/.test(aj), 'el panel del invitado no trae los botones de revisar ni continuar: los maneja el consultor');
  ok(/function resultadosListos\(\)\{const p=en\.pg\(\);return p\.t>0&&p\.d===p\.t\}/.test(aj) && /function sr\(\)\{if\(!en\.ro&&!resultadosListos\(\)\)\{const n=en\.nx\(\);if\(n\)\{ss\('s2'\);rq\(n\.id\);return\}\}ss\('s3'\);/.test(aj), 'los resultados solo se abren con el cuestionario completo: si faltan preguntas, se vuelve a las preguntas');
  const lj34 = leer34('public/lateral.js');
  ok(['res', 'hoja', 'tab', 'evo', 'inf', 'pdf'].every((id) => new RegExp("id: '" + id + "'[^\\n]*off: \\(\\) => !completa\\(\\)").test(lj34)) && /id: 'act'[^\n]*off: \(\) => !respondidas\(\)/.test(lj34) && /if \(!completa\(\)\) return;/.test(lj34), 'en el menú, Resultados, Hoja de ruta, Tablero, Evolución, Informe y PDF se habilitan solo con el cuestionario completo; el acta puede sacarse antes'); 
  ok(/dimAnt && dimAnt !== q\.dm/.test(vj) && /Pasamos a <strong>\$\{esc\(dm2\.n\)\}<\/strong>/.test(vj), 'en la reunión en vivo, el cliente ve un aviso al pasar a otra dimensión');
  ok(/\.qc\.cd\{/.test(cs) && /\.cd-aviso\{/.test(cs) && /prefers-reduced-motion:reduce\)\{\.cd-aviso\{animation:none\}/.test(cs), 'los estilos del cierre y del aviso existen y respetan «reducir movimiento»');

  // ── pegar imágenes ──
  ok(/function archivosPegados\(cd\)/.test(pj) && /cd\.items/.test(pj) && /it\.getAsFile\(\)/.test(pj) && /\[\.\.\.\(cd\.files \|\| \[\]\)\]/.test(pj) && /const fs = archivosPegados\(cd\)/.test(pj), 'al pegar se leen los archivos de «items» (capturas de pantalla) y, si no, de «files»');
}

seccion('35. Códigos correlativos de Gobierno y traducción de lo guardado con los códigos antiguos');
{
  const raiz35 = path.resolve(path.dirname(file), '..');
  const leer35 = (f) => fs.readFileSync(path.join(raiz35, f), 'utf8').replace(/\r\n/g, '\n');
  const sj = leer35('public/sesiones.js'), nj = leer35('public/nube.js'), npj = leer35('public/nube-prueba.js'), aj = leer35('public/app.js');
  const sb = sandbox;

  // ── códigos nuevos ──
  const gobIds = Q.filter((q) => q.dm === 'gobernanza').sort((a, b) => a.o - b.o).map((q) => q.id);
  ok(gobIds.join() === 'GOB-01,GOB-02,GOB-03,GOB-04,GOB-05,GOB-06,GOB-07', 'los códigos de Gobierno son correlativos y siguen el orden en que se hacen las preguntas (GOB-01 a GOB-07)');
  ok(new Set(Q.map((q) => q.id)).size === Q.length && !Q.some((q) => q.id === 'GOB-08' || q.id === 'GOB-01b') && Q.find((q) => q.id === 'CUL-06').dm === 'cultura', 'no hay códigos repetidos ni sobrantes; la capacitación quedó en Cultura como CUL-06');
  ok(Q.find((q) => q.id === 'GOB-01').q.includes('prevenir infracciones') && Q.find((q) => q.id === 'GOB-04').q.includes('responsable') && Q.find((q) => q.id === 'GOB-05').q.includes('delegado de protección de datos') && Q.find((q) => q.id === 'GOB-03').q.includes('estructura de gobierno') && Q.find((q) => q.id === 'GOB-07').q.includes('presupuesto'), 'cada código nuevo corresponde a la pregunta correcta (GOB-01 modelo de prevención … GOB-05 DPO … GOB-07 presupuesto)');

  // ── tabla de traducción ──
  const nuevoOk = (id) => id === null || Q.some((q) => q.id === id);
  const eAnt = ['GOB-08', 'GOB-02', 'GOB-04', 'GOB-07', 'GOB-01', 'GOB-05', 'GOB-06', 'GOB-03', 'GOB-01b'].map((k) => [k, sb.idNuevo(k)]), ant = Object.fromEntries(eAnt);
  ok(eAnt.every(([, n]) => nuevoOk(n)) && ant['GOB-01'] === 'GOB-05' && ant['GOB-08'] === 'GOB-01' && ant['GOB-03'] === 'CUL-06' && ant['GOB-01b'] === null && /const IDS_ANT=\{'GOB-08':'GOB-01','GOB-02':'GOB-02','GOB-04':'GOB-03','GOB-07':'GOB-04','GOB-01':'GOB-05','GOB-05':'GOB-06','GOB-06':'GOB-07','GOB-03':'CUL-06','GOB-01b':null\}/.test(aj), 'la tabla de códigos antiguos lleva cada pregunta a su código nuevo (el DPO era GOB-01 y hoy es GOB-05; GOB-01b ya no existe)');
  ok(new Set(eAnt.map(([, n]) => n).filter(Boolean)).size === eAnt.filter(([, n]) => n).length, 'dos códigos antiguos nunca van al mismo código nuevo');
  ok(sb.idNuevo('GOB-01') === 'GOB-05' && sb.idNuevo('REG-01') === 'REG-01' && sb.idNuevo('general') === 'general', 'solo cambian los códigos de la tabla; el resto queda igual');
  ok(JSON.stringify(sb.mapaIds({ 'GOB-01': 3, 'GOB-01b': 2, 'GOB-08': 1, 'REG-01': 0 })) === JSON.stringify({ 'GOB-05': 3, 'GOB-01': 1, 'REG-01': 0 }), 'al traducir las respuestas el DPO pasa a GOB-05, el modelo de prevención a GOB-01 y la pregunta eliminada se descarta');

  // ── cuándo se traduce: solo lo guardado con los códigos antiguos ──
  ok(sb.esAntiguo({ version: 'd360v3' }) && sb.esAntiguo({ version: 'd360v3', esquema: 2 }) && sb.esAntiguo({ version: 'd360v4' }) && !sb.esAntiguo({ version: 'd360v3', esquema: 3 }) && !sb.esAntiguo({ version: 'd360v5' }) && !sb.esAntiguo({ respuestas: {} }) && !sb.esAntiguo(null), 'se traduce una sesión de esquema 1 o 2 y un resultado publicado d360v3 o d360v4; no lo ya nuevo (esquema 3, d360v5) ni lo que no declara versión');
  const viejo = { version: 'd360v3', perfil: { nombre: 'Acme' }, respuestas: { 'GOB-01': 3, 'GOB-03': 2, 'GOB-04': 1, 'GOB-01b': 0, 'REG-01': 2 }, notas: { 'GOB-02': 'una nota' },
    revisiones: [{ id: 'r1', e: 'x', f: 1790000000000, a: { 'GOB-01': 0, 'GOB-01b': 1 } }],
    tareas: [{ id: 't1', t: 'GOB-05 · Revisión anual documentada', e: 'backlog', ola: 1, qid: 'GOB-05', r: '', v: 0, h: 0, n: '', ev: { n: '', u: '' }, c: 1 }, { id: 't2', t: 'GOB-01b · algo', e: 'backlog', ola: 2, qid: 'GOB-01b', r: '', v: 0, h: 0, n: '', ev: { n: '', u: '' }, c: 1 }] };
  const eV = new E2().cargar(viejo);
  ok(eV.migrado === true && eV.a['GOB-05'] === 3 && eV.a['CUL-06'] === 2 && eV.a['GOB-03'] === 1 && eV.a['REG-01'] === 2 && !('GOB-01b' in eV.a) && !('GOB-08' in eV.a) && eV.a['GOB-01'] === undefined, 'al abrir una sesión antigua, las respuestas pasan a los códigos nuevos (la del DPO a GOB-05, la capacitación a CUL-06)');
  ok(eV.n['GOB-02'] === 'una nota' && eV.rv[0].a['GOB-05'] === 0 && !('GOB-01b' in eV.rv[0].a), 'las notas y las revisiones guardadas también se traducen');
  ok(eV.tar.length === 2 && eV.tar[0].qid === 'GOB-06' && eV.tar[0].t === 'GOB-06 · Revisión anual documentada' && eV.tar[1].qid === '', 'las tareas del tablero siguen apuntando a su pregunta (GOB-05 → GOB-06, con su título) y la de una pregunta eliminada queda sin pregunta');
  const eN = new E2().cargar({ version: 'd360v3', esquema: 3, respuestas: { 'GOB-01': 3 } });
  ok(eN.migrado === false && eN.a['GOB-01'] === 3, 'una sesión ya con códigos nuevos no se vuelve a traducir');
  ok(JSON.stringify(new E2().cargar({ ...eV.pub(), version: 'd360v5' }).a) === JSON.stringify(eV.a), 'lo publicado con los códigos nuevos (version d360v5) se abre tal cual');

  // ── dónde se marca y dónde se aplica ──
  ok(/esquema: 3, compartido: null/.test(nj) && /datos: \{ esquema: 3, respuestas/.test(nj) && /version: 'd360v5' \}\);/.test(nj) && /esquema: 3, compartido: null/.test(npj) && /datos: \{ esquema: 3, respuestas/.test(npj) && /version: 'd360v5' \}/.test(npj), 'las sesiones nuevas y cada guardado llevan «esquema 3», y lo publicado queda como version d360v5 (en la nube y en el modo de prueba)');
  ok(/export async function pzMigrarIds\(sid, mapear, esq\)/.test(nj) && /x\.qidEsq === esq/.test(nj) && /qid: mapear\(x\.qid\) \|\| 'general', qidAnt: x\.qidAnt !== undefined \? x\.qidAnt : x\.qid, qidEsq: esq/.test(nj) && /export async function pzMigrarIds\(sid, mapear, esq\)/.test(npj) && /e\.qidEsq === esq/.test(npj), 'los comentarios de la pizarra pasan al código nuevo guardando el original (qidAnt) y el esquema (qidEsq), así que repetirlo no los cambia dos veces');
  ok(/if \(en\.migrado\) \{[\s\S]*await N\.pzMigrarIds\(id, \(q\) => idNuevo\(q, en\.migradoDesde\), esquemaActual\(\)\); en\.sv\(\); if \(N\.vaciarYa\) await N\.vaciarYa\(\); en\.migrado = false;[\s\S]*throw new Error\('migración'\)/.test(sj) && sj.indexOf('N.pzMigrarIds(id, (q) => idNuevo(q, en.migradoDesde)') < sj.indexOf('await migrarNotas(d, id); vivoOn();'), 'al abrir una sesión antigua se pasan primero sus comentarios, luego se marca la sesión y recién después se migran las notas; si falla, avisa y no pierde nada');
  ok(/if \(en\.migrado\) pz = pz\.map\(\(x\) => \(\{ \.\.\.x, qid: idNuevo\(x\.qid, en\.migradoDesde\) \|\| 'general' \}\)\)/.test(sj), 'el cliente que abre un resultado publicado con códigos antiguos ve también sus comentarios con los códigos nuevos');
  ok(/esq:ESQUEMA/.test(aj) && /const de=d\.esq\|\|1,ant=de<ESQUEMA;this\.a=ant\?mapaIds\(d\.a,de\)/.test(aj), 'la sesión guardada en este navegador (sin cuenta) también se traduce una sola vez');

  // ── esquema 3 (28-10): REG-02 se dividió y Registro corrió un lugar ──
  const e2 = new E2().cargar({ version: 'd360v3', esquema: 2, respuestas: { 'GOB-01': 3, 'REG-02': 1, 'REG-03': 2, 'REG-04': 3, 'REG-05': 0, 'REG-06': 2 }, notas: { 'REG-06': 'mapa' } });
  ok(e2.migrado === true && e2.migradoDesde === 2 && e2.a['GOB-01'] === 3 && e2.a['REG-02'] === 1 && e2.a['REG-03'] === undefined && e2.a['REG-04'] === 2 && e2.a['REG-05'] === 3 && e2.a['REG-06'] === 0 && e2.a['REG-07'] === 2 && e2.n['REG-07'] === 'mapa', 'una sesión de esquema 2 pasa REG-03 a REG-06 a REG-04 a REG-07, deja REG-02 y la nueva REG-03 sin responder, y no toca Gobierno');
  const e1 = new E2().cargar({ version: 'd360v3', respuestas: { 'GOB-01': 3, 'REG-03': 2, 'REG-06': 1 } });
  ok(e1.migradoDesde === 1 && e1.a['GOB-05'] === 3 && e1.a['REG-04'] === 2 && e1.a['REG-07'] === 1, 'una sesión de esquema 1 recorre los dos pasos (Gobierno y luego Registro)');
  ok(sb.idNuevo('REG-03', 2) === 'REG-04' && sb.idNuevo('REG-03', 3) === 'REG-03' && sb.idNuevo('GOB-01', 2) === 'GOB-01' && sb.idNuevo('GOB-01', 1) === 'GOB-05' && sb.idNuevo('GOB-01b', 1) === null && sb.idNuevo('TER-06', 2) === 'TER-06', 'idNuevo traduce solo los pasos que le faltan a lo guardado');
  const e5 = new E2().cargar({ ...e2.pub(), version: 'd360v5' });
  ok(e5.migrado === false && JSON.stringify(e5.a) === JSON.stringify(e2.a), 'lo publicado como d360v5 se abre tal cual; un d360v4 se traduce');
  ok(new E2().cargar({ version: 'd360v4', respuestas: { 'REG-03': 1 } }).a['REG-04'] === 1, 'un resultado publicado d360v4 (esquema 2) se traduce al abrirlo');

  // ── preguntas de la revisión del 28-10 ──
  const qq = (id) => Q.find((x) => x.id === id);
  const regIds = Q.filter((x) => x.dm === 'registro' && !x.iS).sort((a, b) => a.o - b.o).map((x) => x.id), terIds = Q.filter((x) => x.dm === 'terceros' && !x.iS).sort((a, b) => a.o - b.o).map((x) => x.id);
  ok(regIds.join() === 'REG-01,REG-02,REG-03,REG-04,REG-05,REG-06,REG-07' && terIds.join() === 'TER-01,TER-02,TER-03,TER-04,TER-05,TER-06', 'Registro y Terceros tienen códigos correlativos (REG-01 a REG-07 y TER-01 a TER-06)');
  ok(/cuando actúa como encargada o contrata a terceros/.test(qq('TER-01').q) && qq('TER-01').op.length === 4 && /ambos roles/.test(qq('TER-01').op[3].l) && /como responsable, no como encargada/.test(qq('TER-01').op[1].l) && /como encargada, no como responsable/.test(qq('TER-01').op[2].l), 'TER-01 evalúa los contratos de encargo en los dos roles, con los cuatro niveles propuestos por Ale');
  ok(/terceros encargados del tratamiento/.test(qq('TER-02').q) && /14 bis, 14 quinquies y 15 bis/.test(qq('TER-02').ar), 'TER-02 verifica las medidas de seguridad de los encargados (arts. 14 bis, 14 quinquies y 15 bis)');
  ok(/certificado|acta|confirmación/.test(qq('TER-05').cx) && /no fija un formato/.test(qq('TER-05').cx) && /certificado, acta o confirmación archivada/.test(qq('TER-05').ev), 'TER-05 explica qué es la constancia (certificado, acta o confirmación archivada) y que la ley no fija formato');
  const t6 = qq('TER-06');
  ok(t6 && t6.dm === 'terceros' && /delega total o parcialmente/.test(t6.q) && /autorización específica y por escrito/.test(t6.q) && t6.ar === 'Art. 15 bis' && t6.op.length === 4 && t6.ex.length === 4 && t6.w === 1.1 && t6.fl.includes(0) && !t6.iS, 'TER-06 (subcontratación) está en el banco, con sus cuatro niveles y ejemplos, peso 1,1 y alerta si sale en 0');
  ok(!/subcontratar/.test(qq('TER-01b').q) && /TER-06/.test(qq('TER-01b').s), 'TER-01b ya no pregunta por subcontratar: eso lo cubre TER-06');
  ok(/no incluye a los proveedores/.test(qq('REG-04').s) && /15 bis/.test(qq('REG-04').ar) && /criterio preliminar/.test(qq('REG-04').cx), 'REG-04 (cesiones) distingue la cesión del encargo (arts. 15 y 15 bis) y deja marcado el criterio preliminar');
  ok(/lista del art\. 14 ter/.test(qq('REG-05').ev) && /período de conservación/.test(qq('REG-05').ev) && /decisiones automatizadas/.test(qq('REG-05').ev), 'REG-05 trae a mano la lista del art. 14 ter en la evidencia');
  ok(/exactos = /.test(qq('REG-06').cx) && /pertinentes = /.test(qq('REG-06').cx), 'REG-06 explica cada palabra del principio de calidad antes de preguntar');
  ok(/nube/.test(qq('REG-07').s) && /no convierte a ese proveedor en responsable/.test(qq('REG-07').cx) && /subcontratación/.test(qq('REG-07').cx), 'REG-07 aclara quién es responsable cuando el dato está en la nube');
  ok(/naturaleza, alcance, contexto, tecnología utilizada o fines/.test(qq('RIE-01').cx) && /naturaleza, alcance, contexto, tecnología utilizada o fines/.test(qq('RIE-05').cx), 'la evaluación de impacto precisa el criterio general del art. 15 ter (naturaleza, alcance, contexto, tecnología o fines)');
  ok(/DS 662/.test(qq('GOB-01').cx) && /DS 662/.test(qq('GOB-05').cx) && /N° 6/.test(qq('GOB-05').cx) && /DS 662/.test(qq('GOB-07').cx), 'Gobierno cita lo que precisa el DS 662 (sin usar «art.», para que no se enlace a la ley por error)');
  const EFj = fs.readFileSync(path.join(raiz35, 'public/ruta.js'), 'utf8');
  ok(['REG-03', 'REG-07', 'TER-06'].every((k) => new RegExp("'" + k + "': \\d").test(EFj)), 'la hoja de ruta tiene el esfuerzo de los códigos nuevos');
  const mx = aj.slice(aj.indexOf('const CL=['), aj.indexOf('];', aj.indexOf('const CL=[')));
  ok(/"qs":\["REG-02","REG-03"\]/.test(mx) && /"TER-06"/.test(mx) && /"qs":\["REG-01","REG-07"\]/.test(mx) && !/"qs":\["REG-04","LEG-02"\]/.test(mx), 'la matriz de obligaciones usa los códigos nuevos de Registro e incluye TER-06');
}

seccion('36. Informe ejecutivo y acta: PDF y Word, participantes y formato del informe');
{
  const raiz36 = path.resolve(path.dirname(file), '..');
  const l36 = (f) => fs.readFileSync(path.join(raiz36, 'public', f), 'utf8');
  const ih36 = l36('index.html'), rj36 = l36('ruta.js'), wj36 = l36('word.js'), lj36 = l36('lateral.js'), aj36 = l36('app.js'), nj36 = l36('nube.js'), npj36 = l36('nube-prueba.js');
  const dia = (a, m, d) => new Date(a, m - 1, d, 12).getTime();
  const corre = (js) => vm.runInContext(js, sandbox);
  vm.runInContext("modo='auditor'", sandbox);

  // participantes: la misma persona no sale dos veces (ni con distinto rol) y la ficha aporta al contacto del cliente
  corre("window.PZ = { entries: [{ autor: 'Karen Otárola', rol: 'cliente' }, { autor: 'Patricio', rol: 'cliente' }, { autor: 'Patricio Oliva Ramírez', rol: 'consultor' }, { autor: 'Carlos Jerez', rol: 'consultor' }, { autor: 'Carlos Jerez Barrientos', rol: 'consultor' }] }; en.rs(); en.sp({ nombre: 'Empresa X', contacto: 'Valeria Ferrada' });");
  const pd = JSON.parse(corre('JSON.stringify(partDerivar(en))'));
  ok(pd.cli.map((p) => p.n).join('|') === 'Karen Otárola|Valeria Ferrada', 'participantes del cliente: los de la pizarra más el contacto de la ficha, sin repetir');
  ok(pd.con.map((p) => p.n).join('|') === 'Patricio Oliva Ramírez|Carlos Jerez Barrientos', '«Patricio» y «Carlos Jerez» se unen con su nombre completo y quedan como consultores (no como cliente)');

  // la lista editada por el consultor manda sobre la derivada; una lista vacía o inválida se ignora
  corre("en.part = { cli: [{ n: 'Karen Otárola', c: 'Contadora Auditora' }], con: [{ n: 'Ale Yevilaf', c: '' }] }");
  ok(corre("partLista(en).con[0].n") === 'Ale Yevilaf' && corre("partLista(en).cli[0].c") === 'Contadora Auditora', 'la lista de participantes editada se usa en lugar de la derivada');
  corre("en.part = { cli: [], con: [] }");
  ok(corre("partLista(en).cli.length") === 2, 'una lista editada vacía vuelve a la derivada de la pizarra');
  ok(corre("partLimpio({ cli: [{ n: 'x'.repeat(200) }], con: [] }).cli[0].n.length") === 80 && corre("partLimpio('x')") === null, 'los participantes se acotan a 80 letras y se descarta lo que no tiene la forma esperada');

  // formato del informe: fuentes, participantes, escala, marco normativo y servicios
  corre("window.PZ = { entries: [{ autor: 'Karen Otárola', rol: 'cliente', qid: 'general', texto: 'x', creadoEn: 1 }] }; en.rs(); en.sp({ nombre: 'Empresa X', sector: 'legal', 'tamaño': '1-10' }); for (const q of Q) en.a[q.id] = 1;");
  corre(`en.fechas = { ini: ${dia(2026, 10, 29)}, fin: ${dia(2026, 11, 9)} }; en.part = { cli: [{ n: 'Karen Otárola', c: '' }, { n: 'Valeria Ferrada', c: '' }], con: [{ n: 'Patricio Oliva', c: '' }, { n: 'Ricardo Carmona', c: '' }, { n: 'Carlos Jerez', c: '' }] };`);
  const hi = corre('docInforme(en)');
  const txt = hi.replace(/<[^>]+>/g, '');
  ok(/Fuentes: cuestionario D360° respondido entre el 29 de octubre y el 9 de noviembre de 2026, comentarios registrados en la pizarra de la reunión y acta del \d+ de \w+ de 2026\./.test(txt), 'Fuentes: fechas del cuestionario, pizarra y fecha del acta');
  ok(txt.includes('Participantes: Karen Otárola y Valeria Ferrada (Empresa X); Patricio Oliva, Ricardo Carmona y Carlos Jerez (AlignData).'), 'Participantes: por empresa y por AlignData, con «y» antes del último');
  ok(/Escala: cada respuesta se califica de 0 a 3[^.]*índice de 0 a 4[^.]*puntaje global por 25[^.]*nivel 3 \(Gestionado, de 61% a 80%\)\./.test(txt), 'Escala: respuestas de 0 a 3, índice de 0 a 4 y meta en el nivel 3 (61% a 80%), como en la metodología');
  ok(txt.includes('Marco normativo: Ley N° 19.628, modificada por la Ley N° 21.719, y Decreto N° 662 de 2026, que reglamenta los modelos de prevención de infracciones.'), 'Marco normativo: Ley 19.628 modificada por la 21.719 y DS 662');
  ok(hi.indexOf('Fuentes:') > hi.indexOf('<h2>Resumen</h2>') && hi.indexOf('Fuentes:') < hi.indexOf('<h2>Resultado por dimensión</h2>'), 'las notas van entre el resumen y los resultados');
  ok(txt.includes('En forma adicional se sugiere repetir el diagnóstico a los 3, 6 y 12 meses') && !/pestaña Método/.test(txt), 'Próximos pasos sugiere repetir el diagnóstico «en forma adicional» y el alcance no remite a la pestaña Método');
  ok(/<h2>Servicios que puede entregar AlignData para asegurar el cumplimiento y optimizar tiempos<\/h2>/.test(hi) && hi.indexOf('<h2>Servicios que') > hi.indexOf('<h2>Próximos pasos</h2>') && hi.indexOf('<h2>Servicios que') < hi.indexOf('<footer'), 'el informe cierra con los servicios que AlignData puede entregar, después de los próximos pasos');
  ok(/<h3>D360° Evalúa /.test(hi) && /<h3>Portal ARCOP /.test(hi) && !/D360° Acompaña/.test(hi) && !/D360° Implementa/.test(hi) && !/<h3>D360° Inicia /.test(hi) && !/Combo/.test(hi), 'los servicios que se ofrecen son D360° Evalúa (del catálogo de paquetes) y el Portal ARCOP (acuerdo del 11-11-2026)');
  ok(hi.indexOf('<h3>D360° Evalúa ') < hi.indexOf('<h3>Portal ARCOP '), 'primero Evalúa y después el Portal');
  corre("en.srv = { paquete: 'evalua', estado: 'activa' }");
  const hs = corre('docInforme(en)');
  ok(!/<h3>D360° Evalúa /.test(hs) && /<h3>Portal ARCOP /.test(hs), 'si el cliente ya tiene Evalúa activo, solo se ofrece el Portal');
  corre("en.srv = { paquete: 'implementa', estado: 'activa' }");
  ok(!/<h2>Servicios que/.test(corre('docInforme(en)')), 'si ya tiene Implementa (que incluye el Portal), no se ofrece nada y no queda un título vacío');
  corre("en.srv = null");
  const ha = corre('docActa(en)');
  ok(/<h2>Participantes<\/h2>[\s\S]*Karen Otárola — Cliente[\s\S]*Patricio Oliva — Consultor AlignData/.test(ha), 'el acta usa la misma lista de participantes');
  ok(!/\$\{|undefined|NaN|\[object/.test(hi + ha), 'el informe y el acta no dejan restos de plantilla');

  // descarga: diálogo con PDF y Word, y el Word se arma con el mismo HTML que el PDF
  ok(/<dialog class="dlg dlg-doc" id="dlg-doc"/.test(ih36) && /<div id="doc-slot"><\/div>/.test(ih36), 'la página tiene el diálogo de descarga de documentos');
  ok(/<script src="ley\.js"><\/script>\s*<script src="word\.js"><\/script>\s*<script src="lateral\.js">/.test(ih36), 'word.js se carga antes del menú lateral');
  ok(/id="dd-pdf"/.test(rj36) && /id="dd-word"/.test(rj36) && /Descargar PDF/.test(rj36) && /Descargar Word/.test(rj36) && /window\.descargarWord\(t === 'acta' \? docActa\(en\) : t === 'tecnico' \? docTecnico\(en\) : docInforme\(en\)/.test(rj36) && /docDlg\('tecnico'\)/.test(lj36), 'el diálogo ofrece PDF y Word del informe ejecutivo, el acta y el informe técnico');
  ok(/docDlg\('informe'\)/.test(lj36) && /docDlg\('acta'\)/.test(lj36) && !/imprimirDoc\(/.test(lj36), 'el menú abre el diálogo de descarga en vez de imprimir directo');
  ok(/window\.docxBlob = /.test(wj36) && /window\.descargarWord = /.test(wj36) && /0x04034b50/.test(wj36) && /word\/document\.xml/.test(wj36) && /word\/numbering\.xml/.test(wj36) && /word\/footer1\.xml/.test(wj36), 'word.js arma un .docx real (ZIP con documento, estilos, numeración y pie con el número de página)');
  ok(/Segoe UI/.test(wj36) && /00705D/.test(wj36) && /EAF0EE/.test(wj36) && /D9E1DF/.test(wj36) && /w:w="12240" w:h="15840"/.test(wj36) && /w:left="624"/.test(wj36), 'el Word copia el diseño de impresión: Segoe UI, verde 00705D, tabla con encabezado EAF0EE, líneas D9E1DF, carta con márgenes de 11 mm');
  ok(/<i style="width:\$\{s\}%;background:\$\{l\.c\}">/.test(rj36) && /conBarra/.test(wj36), 'las barras de puntaje del PDF pasan al Word con su largo y color');
  ok(!/\bimport\b|require\(|https?:\/\//.test(wj36.replace(/https?:\/\/(schemas\.openxmlformats\.org|purl\.org|www\.w3\.org)[^"'\s<]*/g, '')), 'word.js no depende de librerías ni de servidores externos (solo nombra los espacios de nombres XML de Word)');
  ok(/participantes: en\.part \|\| null/.test(nj36) && /participantes: en\.part \|\| null/.test(npj36) && /this\.part=typeof partLimpio==='function'\?partLimpio\(d\.participantes\):null/.test(aj36), 'los participantes se guardan con la sesión (nube y modo de prueba) y se leen al abrirla');

  // gráficos del informe: «Cinco etapas hasta el cierre» y «Metodología D360°» (como en el ejemplo del equipo)
  corre("window.PZ = { entries: [] }; en.rs(); en.sp({ nombre: 'Empresa X', sector: 'legal', 'tamaño': '1-10' }); for (const q of Q) en.a[q.id] = 1; en.part = null; en.etp = null; en.srv = null;");
  const g1 = corre('docInforme(en)');
  ok(/<h2>Cinco etapas hasta el cierre<\/h2><div class="dc-et">/.test(g1) && (g1.match(/<div class="dc-e[ "]/g) || []).length === 5, 'el informe muestra las cinco etapas hasta el cierre');
  ok(['Kick-off', 'Talleres de assessment', 'Análisis y revisión legal', 'Entregables', 'Presentación a la gerencia'].every((t) => g1.includes('<h4>' + t + '</h4>')), 'las etapas se llaman Kick-off, Talleres de assessment, Análisis y revisión legal, Entregables y Presentación a la gerencia');
  ok((g1.match(/class="dc-e dc-ok"/g) || []).length === 3 && !/<small>/.test(g1.slice(g1.indexOf('dc-et'), g1.indexOf('Metodología'))), 'con el cuestionario completo, las tres primeras etapas salen hechas y sin fechas si no se cargaron');
  corre("en.etp = etpLimpio({ e: '2026-11-12', p: '2026-11-19' })");
  const g2 = corre('docInforme(en)');
  ok(g2.includes('<small>Jueves 12 de Nov</small>') && g2.includes('<small>Jueves 19 de Nov</small>'), 'las fechas previstas salen en Entregables y Presentación a la gerencia («Jueves 12 de Nov»)');
  ok(corre("etpFecha('2026-02-30')") === '' && corre("etpLimpio({ e: 'x', p: '2026-13-01' })") === null && corre("etpLimpio('x')") === null, 'las fechas inválidas se descartan');
  corre("en.etp = null; en.a['GOB-01'] = undefined; delete en.a['GOB-01'];");
  ok(!/class="dc-e dc-ok"/.test(corre('docInforme(en)')), 'con el cuestionario incompleto, ninguna etapa sale como hecha');
  corre("for (const q of Q) en.a[q.id] = 1;");
  ok(/<h2>Metodología D360°: ocho dimensiones, una escala de 0 a 4<\/h2><div class="dc-mt">/.test(g1) && (g1.match(/class="dc-m8"/g) || []).length === 8, 'el informe explica la metodología con las ocho dimensiones');
  ok(['Gobierno y liderazgo', 'Gestión de terceros', 'Seguridad tecnológica', 'Ciclo de vida del dato', 'Gestión de riesgos', 'Derechos del titular', 'Cumplimiento normativo', 'Cultura y formación'].every((d) => g1.includes('<h4>' + d + '</h4>')), 'las dimensiones llevan los mismos nombres que las tablas del informe');
  ok(/<span class="s0"><b>0<\/b> Inexistente<\/span><span class="s1"><b>1<\/b> Reactivo<\/span><span class="s2"><b>2<\/b> Parcial<\/span><span class="s3"><b>3<\/b> Gestionado<\/span><span class="s4"><b>4<\/b> Optimizado<\/span>/.test(g1), 'la escala de 0 a 4 usa los mismos niveles que el puntaje (Inexistente, Reactivo, Parcial, Gestionado, Optimizado)');
  ok(g1.indexOf('Cinco etapas') > g1.indexOf('Marco normativo') && g1.indexOf('Metodología D360°') > g1.indexOf('Cinco etapas') && g1.indexOf('<h2>Resultado por dimensión</h2>') > g1.indexOf('Metodología D360°'), 'los gráficos van después de las notas y antes del resultado por dimensión, como en el ejemplo');
  ok(!/<div class="dc-et"/.test(corre('docActa(en)')), 'el acta no lleva los gráficos del informe');
  ok(/etapas: en\.etp \|\| null/.test(nj36) && /etapas: en\.etp \|\| null/.test(npj36) && /this\.etp=typeof etpLimpio==='function'\?etpLimpio\(d\.etapas\):null/.test(aj36), 'las fechas previstas se guardan con la sesión y se leen al abrirla');
  ok(/id="dd-ent"/.test(rj36) && /id="dd-pre"/.test(rj36) && /guardarFechas\(\)/.test(rj36), 'el diálogo de descarga permite cargar las dos fechas previstas');
  ok(/function tarjetas\(/.test(wj36) && /function escala\(/.test(wj36) && /92D050/.test(wj36) && /'dc-et'/.test(wj36) && /'dc-esc'/.test(wj36), 'word.js dibuja las tarjetas de etapas y dimensiones y la escala de niveles con color');

  // informe técnico (Informe D360°) en PDF y Word: sin la pizarra y con la respuesta de cada pregunta por dimensión (acuerdo del 11-11-2026)
  corre("window.PZ = { entries: [{ id: '1', autor: 'Karen Otárola', rol: 'cliente', qid: 'GOB-01', texto: 'COMENTARIO-DE-LA-PIZARRA', creadoEn: 1 }] }; en.rs(); en.sp({ nombre: 'Empresa X', sector: 'legal', 'tamaño': '1-10' }); for (const q of Q) en.a[q.id] = 1; en.part = null; en.etp = null; en.srv = null;");
  const ht = corre('docTecnico(en)');
  const sec = (ht.match(/<h2>[^<]*/g) || []).map((x) => x.slice(4));
  ok(sec.join('|') === 'Perfil por dimensión|Brechas de cumplimiento|Plan de acción priorizado|Semáforo Ley 21.719|Alertas críticas|Detalle de respuestas por dimensión', 'el informe técnico tiene perfil, brechas, plan de acción, semáforo, alertas y el detalle de respuestas por dimensión');
  ok(!ht.includes('COMENTARIO-DE-LA-PIZARRA') && !/Pizarra/i.test(ht), 'el informe técnico no lleva los comentarios de la pizarra (van solo en el acta)');
  ok(corre('docActa(en)').includes('COMENTARIO-DE-LA-PIZARRA'), 'el acta sí lleva los comentarios de la pizarra');
  ok((ht.match(/Respuesta: <strong>/g) || []).length === corre('en.ga().length'), 'el detalle muestra la respuesta elegida de cada pregunta del cuestionario');
  ok(D.every((d) => ht.includes('<h3>' + d.n + ' <span>')), 'el detalle de respuestas se agrupa por las ocho dimensiones');
  ok(/<tfoot><tr><th scope="row">Puntaje global<\/th>/.test(ht) && /<footer class="dc-p"><strong>Alcance\.<\/strong> Autoevaluación referencial/.test(ht), 'el informe técnico trae el puntaje global y el alcance');
  corre("delete en.a['GOB-01']");
  ok(corre('docTecnico(en)').includes('Sin respuesta registrada'), 'una pregunta sin respuesta se indica en el detalle');
  ok(/docDlg\('tecnico'\)/.test(lj36) && /t === 'tecnico' \? 'Informe D360 - '/.test(rj36) && /ESTADO = /.test(wj36), 'el informe técnico se descarga como «Informe D360 - …» en PDF y en Word, con el estado de cada obligación en color');

  // el PDF del informe técnico conserva el diseño de la pantalla de resultados (medidor, radar y tarjetas), sin la pizarra y con el detalle de respuestas
  ok(/function imprimirTecnico\(\) \{[\s\S]*?pdf\(\)/.test(rj36) && /tec \? imprimirTecnico\(\) : imprimirDoc\(t\)/.test(rj36), 'el PDF del informe técnico es la impresión de la pantalla de resultados (pdf()), no el documento simple');
  ok(/id="t12"/.test(aj36) && /respDimHtml\(en\)/.test(aj36) && aj36.indexOf('id="t12"') < aj36.indexOf('id="t6"'), 'la pantalla de resultados trae el detalle de respuestas (solo visible al imprimir), antes de la pizarra');
  // el Word del informe técnico lleva el medidor y el radar como imágenes (decisión del 11-11-2026)
  ok(/function imgHero\(/.test(rj36) && /function imgRadar\(/.test(rj36) && /\$\{imgHtml\(imgHero\(e\)\)\}/.test(rj36) && /\$\{imgHtml\(imgRadar\(e\), 470\)\}/.test(rj36), 'el informe técnico en Word lleva el medidor de la portada y el radar de las dimensiones');
  ok(/image\/png/.test(wj36) && /word\/media\/imagen/.test(wj36) && /<w:drawing><wp:inline/.test(wj36) && /rIdImg/.test(wj36), 'word.js incrusta las imágenes PNG como parte del .docx (tipo de contenido, relación y archivo)');
  ok(corre('docTecnico(en)').includes('Detalle de respuestas por dimensión') && !/NaN|undefined/.test(corre('docTecnico(en)')), 'si no hay dónde dibujar (sin lienzo), el informe técnico se arma igual, sin imágenes');
  corre("window.PZ = { entries: [] }; en.rs(); en.sp({ nombre: 'Empresa X', sector: 'legal', 'tamaño': '1-10' }); for (const q of Q) en.a[q.id] = 2;");
  const rd = corre('respDimHtml(en)');
  ok((rd.match(/class="rdd-h"/g) || []).length === D.length && (rd.match(/Respuesta: <strong>2 · /g) || []).length === corre('en.ga().length'), 'el detalle de respuestas del PDF tiene las ocho dimensiones y la respuesta de cada pregunta');
  corre("window.PZ = { entries: [] }; en.rs();");
}

seccion('37. Encuesta de satisfacción del cliente (D360° Inicia): anónima, con resumen para el consultor');
{
  const raiz37 = path.resolve(path.dirname(file), '..');
  const l37 = (f) => fs.readFileSync(path.join(raiz37, f), 'utf8').replace(/\r\n/g, '\n');
  const ej = l37('public/encuesta.js'), ih = l37('public/index.html'), sj = l37('public/sesiones.js'), nj = l37('public/nube.js'), npj = l37('public/nube-prueba.js');
  const rg = l37('firestore.d360.rules'), cs = l37('public/styles.css'), lj = l37('public/lateral.js'), aj = l37('public/app.js'), pr = l37('scripts/probar-reglas.mjs');
  vm.runInContext(ej + '\n;globalThis.__enc={ENC_V,ENC_SEC,ENC_Q,ENC_MAX,encLimpia,encResumen,encCsv,encContactoLimpio,encCsvContactos,ENC_INTERES};', sandbox);
  const { ENC_V, ENC_SEC, ENC_Q, ENC_MAX, encLimpia, encResumen, encCsv } = sandbox.__enc;

  // cuestionario: las tres etapas del proceso Inicia
  ok(ENC_Q.length === 16 && ENC_Q.map((q) => q.id).join() === Array.from({ length: 16 }, (_, i) => 'q' + (i + 1)).join(), 'el cuestionario tiene dieciséis preguntas (q1 a q16)');
  ok(ENC_SEC.map((s) => s.id).join() === 'kickoff,talleres,proceso,entrega' && ENC_SEC.every((s) => s.q.length >= 2) && ENC_SEC.find((x) => x.id === 'proceso').na === false, 'se evalúan kick-off, talleres de assessment, plazos y comunicación, y entrega de resultados (la etapa de plazos no tiene «No participé»)');
  ok(ENC_Q.every((q) => q.t.length > 20 && !/[<>]/.test(q.t)) && ENC_SEC.every((s) => !/[<>]/.test(s.t + s.s)), 'cada pregunta es una frase completa, sin marcas HTML');

  const txt = ENC_Q.map((q) => q.t).join('\n');
  ok(/conocimiento de la ley/.test(txt) && /8 dimensiones/.test(txt) && /sistema D360°/.test(txt), 'están las tres preguntas de Ricardo en los talleres (conocimiento de la ley, las 8 dimensiones y el sistema D360°)');
  ok(/cumplió los plazos/.test(txt) && /comunicación fue oportuna/.test(txt) && /aplicable con los recursos/.test(txt) && /próximos pasos/.test(txt) && /cumplir la Ley 21\.719/.test(txt), 'están las preguntas de Patricio (plazos, comunicación, hoja de ruta aplicable, próximos pasos y claridad sobre qué hacer)');
  ok(ENC_Q.find((q) => q.id === 'q16').e[0] === 'Nada claro' && ENC_Q.find((q) => q.id === 'q3').e[0] === 'Totalmente en desacuerdo', 'la pregunta de claridad tiene su propia escala (nada claro a muy claro)');
  // una respuesta solo lleva los campos de la encuesta, nunca datos de quien responde
  const lp = encLimpia({ sat: 4, nps: 9, q1: 5, q2: 6, q3: 0, q4: '4', q5: 3.5, q6: 3, c1: '  Muy claro  ', c2: 'x'.repeat(700), nombre: 'Ana', email: 'a@b.cl', uid: 'u1' });
  ok(lp && lp.v === ENC_V && lp.sat === 4 && lp.nps === 9 && lp.q1 === 5 && lp.q6 === 3, 'la respuesta válida conserva satisfacción, recomendación y las notas correctas');
  ok(!('q2' in lp) && !('q3' in lp) && !('q4' in lp) && !('q5' in lp), 'las notas fuera de 1 a 5, o que no son enteros, se descartan');
  ok(lp.c1 === 'Muy claro' && lp.c2.length === ENC_MAX, 'los comentarios se recortan y no pasan de 600 caracteres');
  ok(Object.keys(lp).every((k) => /^(v|sat|nps|q[1-9]|c[12])$/.test(k)), 'la respuesta es anónima: no lleva nombre, correo ni ningún otro dato');
  ok(encLimpia({ nps: 9 }) === null && encLimpia({ sat: 4 }) === null && encLimpia({ sat: 6, nps: 5 }) === null && encLimpia({ sat: 3, nps: 11 }) === null && encLimpia({ sat: 3, nps: -1 }) === null && encLimpia(null) === null && encLimpia({ sat: '4', nps: '9' }) === null, 'sin satisfacción y recomendación válidas, la respuesta no sirve');
  ok(!('c1' in encLimpia({ sat: 3, nps: 3, c1: '   ' })), 'un comentario en blanco se omite');

  // resumen para el consultor
  const L = [
    { sat: 5, nps: 10, q1: 5, q2: 4, q3: 5, q4: 5, q5: 4, q6: 5, q7: 5, q8: 4, q9: 5, q10: 5, q11: 5, q12: 4, q13: 5, q14: 4, q15: 5, q16: 4, c1: 'A', c2: 'B', t: 1000 },
    { sat: 3, nps: 7, q3: 3, q4: 4, q5: 3, q6: 3, q7: 4, q8: 4, q9: 3, q10: 3, q11: 4, q12: 3, c2: 'C', t: 3000 },
    { sat: 2, nps: 3, q3: 2, q4: 2, c1: 'D', t: 2000 }
  ];
  const r = encResumen(L), pq = (id) => r.preguntas.find((q) => q.id === id), et = (id) => r.etapas.find((e) => e.id === id);
  ok(r.n === 3 && r.sat.prom === 3.3 && r.sat.satisfechos === 33, 'el resumen calcula la satisfacción general (promedio y % de 4 o 5)');
  ok(r.nps.promotores === 1 && r.nps.pasivos === 1 && r.nps.detractores === 1 && r.nps.valor === 0, 'el NPS cuenta promotores (9-10), neutros (7-8) y detractores (0-6)');
  const lim = encResumen([6, 7, 8, 9].map((nps) => ({ sat: 3, nps })));
  ok(lim.nps.promotores === 1 && lim.nps.pasivos === 2 && lim.nps.detractores === 1, 'los límites del NPS: 6 es detractor, 7 y 8 neutros, 9 promotor');
  ok(encResumen([{ sat: 5, nps: 9 }, { sat: 5, nps: 10 }]).nps.valor === 100 && encResumen([{ sat: 1, nps: 0 }, { sat: 1, nps: 6 }]).nps.valor === -100, 'el NPS va de -100 a +100');
  ok(pq('q1').n === 1 && pq('q1').prom === 5 && pq('q3').n === 3 && pq('q3').prom === 3.3 && pq('q3').dist.join() === '0,1,1,0,1', 'el promedio y la distribución de cada pregunta ignoran a quien no la respondió');
  ok(et('kickoff').prom === 4.5 && et('kickoff').n === 2 && et('talleres').prom === 3.8 && et('proceso').prom === 4 && et('proceso').n === 4 && et('entrega').prom === 4.3 && et('entrega').n === 8, 'el promedio por etapa sale de las preguntas respondidas de esa etapa');
  ok(r.comentarios.length === 3 && r.comentarios[0].c2 === 'C' && r.comentarios[2].c1 === 'A', 'los comentarios salen con los más nuevos primero');
  const vacio = encResumen([]), invalido = encResumen([{ sat: 9, nps: 1 }]);
  ok(vacio.n === 0 && vacio.sat.prom === null && vacio.nps.valor === null && invalido.n === 0, 'sin respuestas válidas el resumen queda vacío, sin NaN');
  ok(encResumen([{ sat: 4, nps: 8, q1: 3 }]).etapas[3].prom === null && encResumen([{ sat: 4, nps: 8, q1: 3 }]).etapas[3].n === 0, 'una etapa en que nadie participó queda sin promedio');

  // descarga en CSV: sin identificadores y abre bien en Excel
  const csv = encCsv([{ sat: 4, nps: 9, q1: 5, c1: 'Dijo "bien"; ok\nlínea', t: Date.UTC(2026, 10, 17, 15, 30) }], 'Contabilízate');
  const cab = csv.slice(1).split('\r\n')[0].split(';');
  ok(csv.charCodeAt(0) === 0xfeff && cab.length === 2 + 2 + 16 + 2 && cab[0] === 'Fecha' && cab.includes('Lo más valioso') && cab.includes('Qué mejorar'), 'el CSV lleva BOM, separador «;» y una columna por pregunta y por comentario');
  ok(csv.includes('2026-11-17 15:30;Contabilízate;4;9;5;') && csv.includes('"Dijo ""bien""; ok\nlínea"'), 'el CSV escapa comillas, punto y coma y saltos de línea, y trae la fecha y la empresa');
  ok(cab.every((c) => !/(^|\W)(nombre|correo|email|uid)(\W|$)/i.test(c)), 'el CSV no trae nombre, correo ni identificador de quien respondió');

  // reglas: respuesta anónima, solo se crea con la encuesta abierta
  ok(/match \/encuestas\/\{token\} \{\s+allow get: if true;\s+allow list: if false;/.test(rg) && /request\.resource\.data\.tipo == 'inicia360'/.test(rg) && /token\.size\(\) == 32/.test(rg), 'la ficha de la encuesta se lee con el token, no se lista y solo la crea el consultor');
  ok(/allow create: if esIdPz\(rid\)\s+&& get\(\/databases\/\$\(database\)\/documents\/encuestas\/\$\(token\)\)\.data\.abierta == true\s+&& respuestaEnc\(request\.resource\.data\);/.test(rg) && /allow get, list, delete: if esConsultor\(\);\s+allow update: if false;/.test(rg), 'una respuesta se crea sin cuenta solo con la encuesta abierta; únicamente el consultor la lee o la borra y nadie la edita');
  const campos = /function respuestaEnc\(d\) \{\s+return d\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/.exec(rg);
  ok(campos && campos[1].replace(/['\s]/g, '') === 'v,t,sat,nps,' + Array.from({ length: 16 }, (_, i) => 'q' + (i + 1)).join() + ',c1,c2', 'las reglas solo admiten esos campos en una respuesta: ninguno identifica a quien responde');
  ok(/d\.sat is int && d\.sat >= 1 && d\.sat <= 5/.test(rg) && /d\.nps is int && d\.nps >= 0 && d\.nps <= 10/.test(rg) && /d\[k\] >= 1 && d\[k\] <= 5/.test(rg) && /d\[k\]\.size\(\) >= 1 && d\[k\]\.size\(\) <= 600/.test(rg) && /d\.t == request\.time/.test(rg) && /d\.v == 2/.test(rg) && /nota5\(d, 'q16'\)/.test(rg), 'las reglas acotan las notas (1-5), la recomendación (0-10), los comentarios (600) y la hora la pone el servidor');
  ok((pr.match(/^c\('respuesta: /gm) || []).length >= 30 && (pr.match(/^c\('encuesta: /gm) || []).length >= 8 && /encuesta: 'E'\.repeat\(32\)/.test(pr), 'probar-reglas.mjs prueba el comportamiento de las reglas de la encuesta (ejecutar con sesión de Firebase antes de publicarlas)');

  // contacto opcional (otros servicios o testimonio): aparte de las respuestas
  const { encContactoLimpio, encCsvContactos, ENC_INTERES } = sandbox.__enc;
  const ct = encContactoLimpio({ nombre: '  Ana   Pérez ', cargo: 'Gerente', correo: ' ANA@Empresa.CL ', interes: ['portal', 'otra', 'evalua'], testimonio: true, sat: 5, nps: 10, q1: 5, c1: 'x' });
  ok(ct && ct.nombre === 'Ana Pérez' && ct.correo === 'ana@empresa.cl' && ct.cargo === 'Gerente' && ct.interes.join() === 'portal,evalua' && ct.testimonio === true, 'el contacto limpia el nombre y el correo y solo admite los servicios de la lista');
  ok(Object.keys(ct).every((k) => /^(nombre|cargo|correo|interes|testimonio)$/.test(k)), 'el contacto nunca lleva datos de las respuestas (satisfacción, notas ni comentarios)');
  ok(encContactoLimpio({ nombre: 'Ana', correo: 'ana@x.cl' }) === null && encContactoLimpio({ nombre: 'Ana', correo: 'ana@x.cl', interes: [], testimonio: false }) === null && encContactoLimpio({ nombre: '', correo: 'ana@x.cl', testimonio: true }) === null && encContactoLimpio({ nombre: 'Ana', correo: 'sin-arroba', testimonio: true }) === null && encContactoLimpio(null) === null, 'sin nombre, correo válido y algo que marcar (un tema o el testimonio) el contacto no sirve');
  ok(!('cargo' in encContactoLimpio({ nombre: 'Ana', correo: 'ana@x.cl', testimonio: true })), 'el cargo es opcional');
  ok(ENC_INTERES.map((x) => x[0]).join() === 'portal,evalua,seguimiento' && /Portal ARCOP/.test(ENC_INTERES[0][2]) && /D360° Evalúa/.test(ENC_INTERES[1][2]) && /3 meses/.test(ENC_INTERES[2][2]), 'los servicios por los que se puede conversar son Portal ARCOP, D360° Evalúa y el seguimiento a los 3 meses');
  const csvC = encCsvContactos([{ nombre: 'Zoe', correo: 'z@x.cl', interes: ['evalua'], testimonio: false }, { nombre: 'Ana', cargo: 'Gerente; TI', correo: 'a@x.cl', interes: ['portal', 'seguimiento'], testimonio: true }], 'Contabilízate');
  ok(csvC.charCodeAt(0) === 0xfeff && csvC.split('\r\n').length === 3 && csvC.includes('Contabilízate;Ana;"Gerente; TI";a@x.cl;Portal ARCOP, Seguimiento a los 3 meses;Sí') && csvC.indexOf(';Ana;') < csvC.indexOf(';Zoe;'), 'el CSV de contactos va aparte, ordenado por nombre, con los servicios y el testimonio');
  ok(/match \/contactos\/\{cid\} \{\s+allow create: if esIdPz\(cid\)\s+&& get\(\/databases\/\$\(database\)\/documents\/encuestas\/\$\(token\)\)\.data\.abierta == true\s+&& contactoEnc\(request\.resource\.data\);\s+allow get, list, delete: if esConsultor\(\);\s+allow update: if false;/.test(rg), 'un contacto se crea sin cuenta solo con la encuesta abierta; solo el consultor lo lee o lo borra');
  const camposC = /function contactoEnc\(d\) \{\s+return d\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/.exec(rg);
  ok(camposC && camposC[1].replace(/['\s]/g, '') === 'nombre,cargo,correo,interes,testimonio' && !/\bt\b|sat|nps|\bq\d|c1|c2|\bv\b/.test(camposC[1].replace(/['\s]/g, ',')), 'las reglas del contacto no admiten hora ni campos de las respuestas: no se puede cruzar con ellas');
  ok(/d\.interes\.hasOnly\(\['portal', 'evalua', 'seguimiento'\]\)/.test(rg) && /d\.correo\.matches\(/.test(rg) && /\(d\.interes\.size\(\) > 0 \|\| d\.testimonio == true\)/.test(rg), 'las reglas del contacto acotan los servicios, el correo y exigen marcar algo');
  ok(/encuestaContacto/.test(nj) && /encuestaContactosEscuchar/.test(nj) && /encuestaContacto/.test(npj) && /encuestaContactosEscuchar/.test(npj) && /for \(const sub of \['respuestas', 'contactos'\]\)/.test(nj), 'la nube y el modo de prueba guardan los contactos, y al eliminar la sesión también se borran');
  ok((pr.match(/^c\('contacto: /gm) || []).length >= 14, 'probar-reglas.mjs prueba el comportamiento de las reglas del contacto');

  // guardado: mismo API en la nube y en el modo de prueba; borrar la sesión borra su encuesta
  const API = ['encuestaCrear', 'encuestaLeer', 'encuestaAbrir', 'encuestaEnlazar', 'encuestaResponder', 'encuestaEscuchar'];
  ok(API.every((f) => new RegExp('export (async )?function ' + f + '\\b').test(nj) && new RegExp('export (async )?function ' + f + '\\b').test(npj)), 'la nube y el modo de prueba ofrecen las mismas funciones de la encuesta');
  const cuerpo = /export async function encuestaResponder[\s\S]*?\n}/.exec(nj);
  ok(cuerpo && !/usuario|email|uid|auth/.test(cuerpo[0]) && /serverTimestamp\(\)/.test(cuerpo[0]), 'la respuesta se guarda sin la cuenta ni ningún identificador, solo con la hora del servidor');
  ok(/borrarEncuesta\(tkE\)/.test(nj) && /collection\(db, 'encuestas', tk, 'respuestas'\)/.test(nj) && /delete d\.encuestas\[tkE\]/.test(npj), 'al eliminar una sesión también se borran su encuesta y todas sus respuestas');
  ok(/s\.encuesta \? 'La encuesta de satisfacción y todas sus respuestas\.'/.test(sj), 'el aviso de eliminar la sesión menciona la encuesta y sus respuestas');

  // pantallas
  ok(/<div id="sen" class="screen">/.test(ih) && /id="en-c"/.test(ih) && /<dialog class="dlg dlg-enc" id="dlg-enc"/.test(ih) && /<script src="vivo\.js"><\/script>\s*<script src="encuesta\.js"><\/script>/.test(ih), 'la página tiene la pantalla del cliente, el diálogo del consultor y carga encuesta.js');
  ok(/if \(P\.get\('e'\)\) return window\.encuestaCliente\(N, P\.get\('e'\)\)/.test(sj) && /window\.encCtx = /.test(sj) && /window\.encSes = /.test(sj) && /encSes\('\$\{s\.id\}'\)/.test(sj), 'el enlace ?e= abre la encuesta y cada sesión tiene su botón «Encuesta»');
  ok(/id: 'enc'[^}]*encDlg\(\)/.test(lj), 'el menú lateral de la sesión tiene «Encuesta de satisfacción»');
  ok(/modo==='cliente'&&window\.encBanner\?window\.encBanner\(en\):''/.test(aj) && /en\.encTk = /.test(sj), 'el cliente ve en sus resultados el aviso para responder, si el consultor creó la encuesta');
  const formResp = ej.slice(ej.indexOf('<form class="qc en-card" id="en-f"'), ej.indexOf('id="en-go"')), formCont = /const contactoHtml = [\s\S]*?<\/form>`;/.exec(ej);
  ok(formResp.length > 500 && !/<input[^>]*type="(text|email|tel)"/.test(formResp) && !/en-ct-/.test(formResp), 'el formulario de respuestas no pide nombre, correo ni teléfono');
  ok(formCont && /id="en-ct-n"/.test(formCont[0]) && /id="en-ct-e"/.test(formCont[0]) && /No se vinculan a las respuestas/.test(formCont[0]) && /contacto@aligndata\.cl/.test(formCont[0]), 'el contacto es un bloque aparte y opcional que avisa que no se vincula a las respuestas e indica cómo ejercer los derechos');
  const envCont = /window\.encContacto = async[\s\S]*?\n    };/.exec(ej);
  ok(envCont && /N\.encuestaContacto\(tk, dato\)/.test(envCont[0]) && !/encuestaResponder|\bsat\b|\bnps\b|ENC_Q/.test(envCont[0]), 'enviar el contacto no toca ninguna respuesta');
  ok(/window\.encSinContacto/.test(ej) && /No, gracias/.test(ej), 'el cliente puede decir «No, gracias» y terminar sin dejar datos');
  ok(/\.en-o input:checked\+span/.test(cs) && /\.en-kpis/.test(cs) && /\.en-com li/.test(cs) && /\.encuesta \.topbar-right \.cd\{display:none\}/.test(cs), 'la encuesta tiene sus estilos (escala, resumen y comentarios) y oculta el plazo de la barra');
  vm.runInContext("var location = { pathname: '/', search: '' };", sandbox);
  const bn = sandbox.window.encBanner({ encTk: 'A'.repeat(32) });
  ok(bn.includes('href="/?e=' + 'A'.repeat(32) + '"') && /class="cbanner cb-enc"/.test(bn) && /rel="noopener noreferrer"/.test(bn), 'el aviso del cliente enlaza a la encuesta');
  ok(sandbox.window.encBanner({ encTk: 'x"><script>alert(1)</script>' }) === '' && sandbox.window.encBanner({}) === '' && sandbox.window.encBanner(null) === '', 'un enlace inválido no se pinta en el aviso');

  // ciclo completo en el modo de prueba (sin Firebase): crear, responder, cerrar, eliminar
  {
    const g = globalThis, ant = { window: g.window, localStorage: g.localStorage, location: g.location }, mem = {};
    g.window = { addEventListener() {}, dispatchEvent() {} };
    g.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    g.location = { search: '' };
    try {
      const { pathToFileURL } = await import('node:url');
      const M = await import(pathToFileURL(path.join(raiz37, 'public/nube-prueba.js')).href + '?enc37');
      const sid = M.crear({ nombre: 'Contabilízate' });
      const { token } = await M.encuestaCrear(sid, { empresa: 'Contabilízate', v: ENC_V });
      const f = await M.encuestaLeer(token);
      ok(/^[A-Za-z0-9_-]{32}$/.test(token) && f.abierta === true && f.empresa === 'Contabilízate' && f.tipo === 'inicia360' && !('respuestas' in f), 'crear la encuesta da un enlace de 32 caracteres, abierta, con la empresa y sin las respuestas a la vista del cliente');
      ok((await M.leer(sid)).encuesta.token === token, 'la sesión guarda el enlace a su encuesta');
      let lista = null; const off = M.encuestaEscuchar(token, (l) => { lista = l; });
      ok(lista.length === 0, 'una encuesta nueva no tiene respuestas');
      await M.encuestaResponder(token, encLimpia({ sat: 5, nps: 10, q1: 5, c1: 'Excelente' }));
      await M.encuestaResponder(token, encLimpia({ sat: 3, nps: 6 }));
      ok(lista.length === 2 && lista.every((x) => Object.keys(x).every((k) => /^(v|t|id|sat|nps|q[1-9]|c[12])$/.test(k))), 'las respuestas llegan al consultor al instante y no llevan ningún identificador');
      ok(encResumen(lista).sat.prom === 4 && encResumen(lista).nps.valor === 0, 'el resumen se calcula con lo recibido');
      off();
      const tkC = await M.compartir(sid, { perfil: {} });
      await M.encuestaEnlazar(tkC, token);
      ok((await M.leerCompartido(tkC)).encuesta === token, 'los resultados publicados llevan el enlace de la encuesta');
      await M.encuestaAbrir(token, false);
      let bloqueo = ''; try { await M.encuestaResponder(token, encLimpia({ sat: 5, nps: 10 })); } catch (e) { bloqueo = e.code; }
      ok((await M.encuestaLeer(token)).abierta === false && bloqueo === 'permission-denied', 'con la encuesta cerrada ya no se reciben respuestas');
      await M.encuestaAbrir(token, true);
      await M.encuestaResponder(token, encLimpia({ sat: 4, nps: 8 }));
      await M.eliminarSesion(sid, await M.leer(sid));
      ok((await M.encuestaLeer(token)) === null && (await M.leer(sid)) === null, 'al eliminar la sesión desaparece la encuesta con sus respuestas');
    } finally { for (const k of Object.keys(ant)) { if (ant[k] === undefined) delete g[k]; else g[k] = ant[k]; } }
  }
}

console.log('\n' + (fallos ? '✗ ' + fallos + ' problema(s)' : '✓ Todas las verificaciones pasaron'));
process.exit(fallos ? 1 : 0);
