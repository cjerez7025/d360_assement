# Sesiones guardadas del D360°

El D360° pasa de ser un cuestionario público a una **herramienta para conducir una reunión con un cliente**: el consultor responde con el cliente, la sesión queda guardada en Firebase para retomarla después, y el cliente ve sus resultados con un enlace privado.

## Quién hace qué

| | Consultor (auditor) | Cliente |
|---|---|---|
| Entra con | Cuenta de Google autorizada | Un enlace privado con código |
| Ve las preguntas y registra respuestas | Sí, navegando libremente (índice, atrás, saltar) | No |
| Comenta en la pizarra de la reunión (texto, imágenes, documentos) | Sí | Sí, con su nombre (ver `docs/PIZARRA.md`) |
| Ve el panel con todas las sesiones y retoma cualquiera | Sí | No |
| Ve los resultados (puntaje, radar, brechas, plan, semáforo, alertas) | Sí, siempre | Sí, **lo que el consultor publicó**, en modo lectura |
| Descarga el PDF | Sí | Sí |
| Publica, actualiza o revoca el enlace del cliente | Sí | No |

La portada pública anterior (cuestionario abierto a cualquiera) **ya no existe**: sin cuenta autorizada no se puede responder.

## Cómo se usa en una reunión

1. El consultor ingresa con Google y pulsa **Nueva sesión** (empresa, sector, tamaño, contacto).
2. Conduce la reunión: lee la pregunta, usa «Ver ejemplos» con el cliente, marca la respuesta (`1`–`4` en el teclado, `Enter` para avanzar) y anota lo que comenta el cliente en la pizarra. El indicador de la barra superior muestra «Guardado». Si se cae internet, la sesión se guarda en el equipo y se sube sola al reconectar.
3. Puede salir en cualquier momento («Sesiones») y retomar después con **Continuar**: queda en la primera pregunta pendiente. Con el **Índice de preguntas** salta a cualquiera, y puede volver a una respuesta para cambiarla.
4. Al terminar abre **Resultados**, los revisa y pulsa **Compartir con el cliente → Publicar y crear enlace**. Copia el enlace y se lo envía.
5. Si después corrige una respuesta, la tarjeta de la sesión muestra «Cambios sin publicar» y el diálogo ofrece **Actualizar resultados publicados**. **Revocar enlace** lo desactiva de inmediato.

## Qué se guarda y dónde

Firebase Firestore, proyecto `aligndata-arcop`, **base nombrada `d360`** (región `southamerica-west1`). La base `(default)` es la del portal y no se toca.

```
sesiones/{id}          Solo consultores autorizados
  perfil               nombre, sector, tamaño, contacto, email
  respuestas           { "GOB-05": 3, ... }
  revisiones           [ {id, e, f, a, p, g, n} ]  fotos de las respuestas por fecha (evolución; ver docs/RUTA-EVOLUCION-DOCUMENTOS.md)
  notas                (antiguo) se pasa a la pizarra al abrir la sesión
  estado, avance, hechas, total, puntaje, nivel     (resumen para el panel)
  compartido           { token, en } | null
  creadoPor, creadoEn, actualizadoEn, actualizadoPor, version

compartidos/{token}    Lectura por enlace; solo consultores escriben
  perfil               nombre, sector, tamaño         ← sin email ni contacto
  respuestas           solo las de preguntas visibles
  revisiones           las revisiones guardadas (hasta 24), para mostrar la evolución
  publicadoEn, version

en_vivo/{token}        Reunión en vivo (ver abajo)
  perfil.nombre, qid, fase, respuestas, total   ← lo escribe el consultor
  propuestas, clienteVisto                             ← lo escribe el cliente
  activo, venceEn, creadoEn, actualizadoEn
```

## Seguridad

Las reglas están en [`firestore.d360.rules`](../firestore.d360.rules):

- **Sesiones:** solo cuentas de Google con correo verificado que estén en la lista de la regla.
- **Resultados compartidos:** se leen uno a uno con el token (24 bytes al azar = 192 bits, 32 caracteres); **no se pueden listar**. Solo admiten los campos `perfil`, `respuestas`, `revisiones`, `publicadoEn` y `version`, así que nunca viajan notas ni datos de contacto.
- Todo lo demás está denegado.
- Las claves de `firebase-config.js` son identificadores públicos del cliente; **la protección son las reglas**, no esas claves.
- El enlace del cliente no se indexa (`noindex`) ni se filtra por Referer (`no-referrer`). Quien tenga el enlace ve los resultados: se trata como un secreto y se puede revocar.
- El cliente no guarda nada en su equipo. Al cerrar sesión, el consultor borra la copia local de la base.
- Todo texto ingresado por personas (empresa, notas) se escapa antes de mostrarse.

**Protección de datos (Ley 21.719).** Se guarda lo mínimo: datos de la empresa, un contacto opcional, respuestas y notas. Conviene definir cuánto tiempo se conservan las sesiones y avisar al cliente de esto en la reunión. Hoy no hay botón para eliminar una sesión (se hace desde la consola de Firebase).

## Reunión en vivo (cliente por su propio dispositivo)

Para reuniones por Zoom u otra plataforma: el consultor pulsa **Invitar al cliente** y envía el enlace por el chat de la videollamada. El cliente lo abre en su computador o celular y:

- ve **la misma pregunta** que el consultor, con los ejemplos de cada respuesta y la pizarra de la pregunta;
- puede **proponer una respuesta**; el consultor la ve en su pantalla («El cliente propone…»), y la **confirma** con un botón o elige otra: la respuesta registrada siempre es la que decide el consultor;
- **no ve** el nivel ni los puntajes mientras se responde (eso se comparte después, con el enlace de resultados).

El enlace vence a las 12 horas y el consultor lo cierra con «Terminar la reunión en vivo». El botón del consultor muestra si el cliente está conectado. Los datos viven en `en_vivo/{token}`: lo escribe el consultor (pregunta actual, respuestas, notas) y el cliente solo puede escribir sus propuestas (valores 0 a 3) y su marca de conexión; no puede listar, crear ni borrar.

En el modo de prueba la reunión en vivo se puede probar abriendo el enlace en **otra pestaña del mismo navegador** (los datos se sincronizan entre pestañas).

## Encuesta de satisfacción del cliente (D360° Inicia)

Mide cómo vivió el cliente el proceso del D360° Inicia: **kick-off, talleres de assessment y entrega de resultados** (las etapas del informe ejecutivo). Es **anónima** y queda asociada solo a la empresa de la sesión (por ejemplo, Contabilízate).

**Quién hace qué**

| | Consultor | Cliente |
|---|---|---|
| Crea la encuesta | Sí: botón **Encuesta** en la tarjeta de la sesión, o «Encuesta de satisfacción» en el menú de la sesión | No |
| La responde | No | Sí, desde un enlace propio (`?e=`) o desde el aviso «Responder la encuesta» en sus resultados |
| Abre o cierra la recepción de respuestas | Sí | No |
| Ve el resumen y las respuestas | Sí | No |
| Descarga las respuestas (CSV) | Sí | No |

**Cuestionario (versión 1, unos 2 minutos).** Nueve afirmaciones con escala de 1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo), repartidas en las tres etapas (cada etapa tiene «No participé en esta etapa»); **satisfacción general** (1 a 5) y **recomendación** (0 a 10, para el NPS), ambas obligatorias; y dos comentarios opcionales (hasta 600 caracteres): lo más valioso y qué mejorar. La definición está en `public/encuesta.js` (`ENC_SEC`); si cambia, hay que subir `ENC_V` y la versión que aceptan las reglas (`d.v == 1`).

**Resumen del consultor:** respuestas recibidas, satisfacción promedio y % de 4 o 5, NPS (promotores 9-10, neutros 7-8, detractores 0-6), promedio por etapa y por pregunta, y los comentarios (los más nuevos primero). Se actualiza al instante. Con menos de 3 respuestas avisa que el anonimato es débil.

**Cómo se usa**

1. Abrir la sesión de la empresa → **Encuesta** → **Crear encuesta y enlace**.
2. Enviar el enlace al cliente después de la reunión de entrega. Si los resultados ya están publicados, el cliente además ve en ellos el aviso para responder (si se publicaron antes de crear la encuesta, el aviso se agrega al crearla; si no, al **Actualizar resultados publicados**).
3. Cada persona del cliente responde desde su dispositivo. Después, el consultor revisa el resumen y, si quiere, descarga el CSV.
4. **Cerrar la encuesta** corta la recepción; se puede reabrir.

**Qué se guarda y dónde** (base `d360`, Santiago):

```
encuestas/{token}               { sid, empresa, tipo: 'inicia360', v, abierta, creadaEn, actualizadoEn }
  respuestas/{id al azar}       { v, t, sat, nps, q1…q9 (opcionales), c1, c2 (opcionales) }
sesiones/{sid}.encuesta         { token, en }   ← enlace entre la sesión y su encuesta
compartidos/{token}.encuesta    token de la encuesta  ← solo para mostrar el aviso en los resultados
```

**Anonimato y seguridad.** La respuesta no lleva nombre, correo, cargo, cuenta ni ningún identificador (las reglas solo admiten los campos de arriba). El cliente solo puede **crear** una respuesta, mientras la encuesta esté abierta; no puede leerlas, listarlas, editarlas ni borrarlas. Se leen con el token (192 bits) y no se pueden listar. Las respuestas se borran al eliminar la sesión. Este dispositivo recuerda que ya respondió (para no repetir por error), pero eso no es un control: **cualquiera con el enlace puede enviar varias respuestas**, así que el enlace se trata como un secreto y se cierra al terminar. Al ser anónima, no se puede saber quién respondió: con equipos de 2 o 3 personas, los comentarios pueden delatar a su autor (por eso el aviso de pocas respuestas y la nota que pide no escribir nombres).

**Protección de datos (Ley 21.719).** Informar al cliente para qué se usa (mejorar el servicio). **Conservación (decisión del 17-nov-2026):** por ahora las respuestas se conservan siempre, hasta que se elimine la sesión; más adelante se agregará una opción para que el consultor las elimine a su criterio.

**Para publicarlo.** Hay que publicar primero las reglas, y recién después el sitio: `npx firebase-tools deploy --only firestore:d360 --project aligndata-arcop` y luego `--only hosting:d360`. Antes de publicar las reglas conviene correr `node scripts/probar-reglas.mjs` (necesita sesión de Firebase): incluye unos 50 casos de la encuesta. En el modo de prueba (`?mock=1` en localhost, o «Probar sin cuenta») todo el flujo funciona con datos solo del navegador; el enlace de la encuesta se puede abrir en otra pestaña del mismo navegador.

### Quién está conectado (presencia)

Cada dispositivo del cliente que abre el enlace en vivo escribe su nombre y la hora del servidor (cada ~25 s) en `en_vivo/{token}/presentes/{código al azar}`; el consultor las lista y el botón dice «Conectado: Marcela», «2 conectados» o, si aún no escribieron su nombre, «Cliente conectado». Se considera conectado a quien avisó en los últimos 70 s, y la misma persona se cuenta una vez aunque recargue o use dos dispositivos. En el celular, el cliente ve una línea «Participa como …» (los nombres de la barra superior no caben en pantallas angostas) con la opción de cambiarlo. Las reglas solo dejan al cliente escribir su propia presencia (nombre ≤ 60, cargo ≤ 60, hora del servidor); solo el consultor las lee y las borra, y se borran al terminar la reunión. **Al publicar este cambio hay que desplegar primero `firestore:d360`.**

### Eliminar una sesión (consultor)

Cada tarjeta del panel tiene «Eliminar». El diálogo dice qué se pierde (respuestas, revisiones, servicio registrado, pizarra con sus archivos, el enlace de resultados del cliente y la reunión en vivo) y pide **escribir el nombre de la empresa** para confirmar (sin importar mayúsculas ni espacios de más). Firestore no borra las subcolecciones al borrar un documento, así que `eliminarSesion` (en `nube.js`) borra primero la pizarra publicada con sus partes, las solicitudes y el enlace publicado, luego la reunión en vivo (pizarra y presencias), luego la pizarra de la sesión y **al final la sesión**: si algo falla, la sesión sigue en la lista y se puede reintentar. No se puede deshacer; conviene descargar antes el informe, el acta o el PDF. Es también la forma de atender la eliminación de datos de un cliente (ver «Protección de datos» más arriba).

### Salir de la reunión (invitado)

El invitado tiene un botón «Salir» en la barra superior: deja de aparecer como conectado (borra su propia presencia; las reglas se lo permiten mientras el enlace esté vigente), se quita su nombre de ese dispositivo, deja de enviar avisos y ve un mensaje de despedida con la opción «Volver a entrar» con el mismo enlace.

## Archivos

| Archivo | Rol |
|---|---|
| `public/nube.js` | Firebase Auth (Google) + Firestore: sesiones, guardado automático, enlace compartido |
| `public/sesiones.js` | Pantallas del consultor (ingreso, panel, compartir, invitar al cliente en vivo) y vista de resultados del cliente |
| `public/vivo.js` | Vista del cliente en la reunión en vivo (`?v=`): sigue la pregunta y propone respuestas |
| `public/encuesta.js` | Encuesta de satisfacción del cliente: cuestionario, formulario anónimo (`?e=`), resumen y CSV para el consultor |
| `public/firebase-config.js` | Configuración pública. **Si se elimina, la app vuelve al modo local** (sin sesiones en la nube) |
| `public/app.js` | Motor y cuestionario: navegación libre, notas, `pub()` (qué se publica), `res()` (resumen) |
| `public/nube-prueba.js` | Modo de prueba: misma interfaz que `nube.js` pero guardando en el navegador, sin Firebase. Se activa con el botón «Probar sin cuenta» mientras `firebase-config.js` tenga `prueba: true`, y en localhost con `?mock=1` |
| `firestore.d360.rules`, `firestore.indexes.json` | Reglas e índices de la base `d360` |
| `firebase.json` | Hosting (con `Cache-Control: no-cache` para que un `sesiones.js` nuevo nunca se mezcle con un `nube.js` viejo en caché) y la base `d360` |

## Puesta en marcha (una sola vez)

Cada paso cambia el proyecto de producción, por eso se hacen con visto bueno:

```bash
# 1. Crea la base «d360» en southamerica-west1 y publica sus reglas (no toca la base del portal)
npx firebase-tools deploy --only firestore:d360 --project aligndata-arcop
```

2. Consola de Firebase → [Authentication → Sign-in method](https://console.firebase.google.com/project/aligndata-arcop/authentication/providers) → activar **Google** (correo de soporte del proyecto: el de AlignData).
3. [Authentication → Settings → Authorized domains](https://console.firebase.google.com/project/aligndata-arcop/authentication/settings) → agregar `d360-assessment.web.app` (sin esto el popup de Google falla).
4. Publicar la app:

```bash
npx firebase-tools deploy --only hosting:d360 --project aligndata-arcop
```

5. Probar: ingresar con una cuenta autorizada, crear una sesión, publicar el enlace y abrirlo en una ventana de incógnito.

## Modo de prueba (temporal)

Mientras no esté activado Google en Firebase Authentication nadie puede ingresar. Con `prueba: true` en `public/firebase-config.js`, la pantalla de ingreso muestra **Probar sin cuenta**: se puede recorrer toda la experiencia (sesiones, navegación, notas, resultados, enlace del cliente) pero **los datos quedan solo en ese navegador**, nunca en Firebase, y el enlace del cliente solo funciona en el mismo navegador. Un aviso amarillo lo recuerda en todas las pantallas.

**Antes del lanzamiento:** activar Google, quitar `prueba: true` de `firebase-config.js` y volver a desplegar. `npm run verificar` avisa mientras siga activo.

## Autorizar a otro consultor

Agregar su correo a la lista `esConsultor()` en `firestore.d360.rules` y publicar de nuevo las reglas:

```bash
npx firebase-tools deploy --only firestore:d360 --project aligndata-arcop
```

Hoy están autorizados `carlos.jerez@aligndata.cl`, `jerezcarlos70@gmail.com`, `patricio.oliva@aligndata.cl`, `ricardo.carmona@aligndata.cl` `aleyevilafr@gmail.com` y `ale.yevilaf@aligndata.cl` (Ale Yevilaf, revisora legal, con sus dos correos).

## Límites conocidos

- Una sesión debe ser conducida por **una persona a la vez**: si dos consultores la editan a la vez, gana la última escritura.
- El enlace del cliente muestra una **foto** de lo publicado; no se actualiza solo hasta que el consultor pulsa «Actualizar».
- No hay registro de auditoría de quién cambió qué (solo `actualizadoPor` de la última edición).
- No se puede eliminar una sesión desde la app.

## Pruebas

`npm run verificar` (sección 10) comprueba la navegación entre preguntas, que lo publicado nunca incluya notas ni contactos, que el guardado vaya a la nube y no al navegador, el escape de HTML y las reglas de seguridad (sin listado público, solo lectura puntual de un resultado compartido, base `d360` únicamente).

Las reglas se validaron con `firebase deploy --dry-run` (compilan). **No se probaron contra la nube real**: el flujo completo (ingreso, panel, notas, navegación, publicar, ver como cliente, revocar) se probó con el simulador local, y el trabajo sin conexión no se probó. Tras la puesta en marcha hay que repetir la prueba del paso 5 con Firebase de verdad.
