/**
 * AlignData · Encuesta de satisfacción D360°
 * Guarda cada respuesta de la encuesta web en la hoja "Respuestas"
 * de la planilla de Google a la que está vinculado este script.
 *
 * Instalación: ver LEEME-encuesta.md
 */

const SHEET_NAME = 'Respuestas';

// Orden de las columnas. Debe coincidir con los "name" del formulario.
const FIELDS = [
  'empresa',
  'q1', 'q2', 'q3', 'q4',
  'q5', 'q6', 'q7', 'q8', 'q9',
  'nps',
  'valioso', 'mejorar',
  'interes', 'testimonio',
  'nombre', 'cargo'
];

const HEADERS = [
  'Fecha',
  'Empresa',
  '1. Kick-off claro', '2. Talleres útiles', '3. Plazos cumplidos', '4. Comunicación oportuna',
  '5. Informes claros', '6. Hallazgos reflejan realidad', '7. Hoja de ruta aplicable',
  '8. Presentación útil', '9. Claridad sobre qué hacer',
  '10. Recomendación (0-10)',
  '11. Lo más valioso', '12. Qué mejorar',
  '13. Interés en servicios', '14. Autoriza testimonio',
  'Nombre', 'Cargo'
];

function doPost(e) {
  const p = (e && e.parameter) || {};

  // Campo trampa contra envíos automáticos: si viene con texto, se descarta.
  if (p.web) {
    return respond_({ ok: true });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }
    const row = [new Date()].concat(FIELDS.map(function (f) {
      return clean_(p[f]);
    }));
    sheet.appendRow(row);
    return respond_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Evita que un texto que empiece con =, +, - o @ se interprete como fórmula.
function clean_(value) {
  const v = String(value || '').slice(0, 2000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function respond_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
