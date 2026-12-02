# Encuesta de satisfacción D360° · instalación

Tres archivos:

- `encuesta-satisfaccion-d360.html`: la página de la encuesta, para publicar en aligndata.cl.
- `encuesta-apps-script.gs`: el script que guarda cada respuesta en una planilla de Google.
- Este archivo.

## 1. Crear la planilla y el script (10 minutos)

1. Con la cuenta de Google Workspace de AlignData, crear una planilla nueva, por ejemplo "Encuesta D360° · Respuestas".
2. En la planilla: Extensiones › Apps Script.
3. Borrar el contenido de `Código.gs` y pegar el contenido de `encuesta-apps-script.gs`. Guardar.
4. Implementar › Nueva implementación › tipo "Aplicación web":
   - Ejecutar como: "Yo" (la cuenta de AlignData).
   - Quién tiene acceso: "Cualquier usuario".
5. Autorizar los permisos que pide Google y copiar la URL de la aplicación web (termina en `/exec`).

## 2. Conectar la página

1. Abrir `encuesta-satisfaccion-d360.html` y buscar `PEGAR_AQUI_LA_URL_DEL_SCRIPT`.
2. Reemplazarlo por la URL copiada en el paso anterior.
3. Publicar el archivo en el sitio, por ejemplo en `aligndata.cl/encuesta`.

## 3. Enviar el enlace a cada cliente

Agregar el nombre de la empresa al final del enlace para que quede registrado en la planilla:

`https://aligndata.cl/encuesta?empresa=Contabilízate`

## 4. Probar antes de enviar

Responder la encuesta una vez y revisar que aparezca una fila nueva en la hoja "Respuestas". Luego borrar esa fila de prueba.

## Pendientes antes de publicar

- Completar en el aviso de privacidad (al final del formulario) la razón social de AlignData, dónde se alojan los datos y el enlace a la política de privacidad.
- Revisión del Consultor Legal del aviso de privacidad y de la pregunta 14 (autorización de testimonio). Si los datos de Google Workspace se alojan fuera de Chile, el aviso debe informarlo.
- Si se modifica una pregunta, actualizar también la lista `FIELDS` y `HEADERS` del script, en el mismo orden.
- Cada vez que se cambie el script hay que crear una nueva versión de la implementación (Implementar › Administrar implementaciones › Editar › Nueva versión); la URL se mantiene.
