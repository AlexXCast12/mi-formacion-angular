# Uso de inteligencia artificial

## Herramienta y contexto

Se utilizó OpenAI Codex en el entorno de desarrollo compartido. El contexto proporcionado incluyó el proyecto Angular existente, el endpoint de inscripciones, el JSON de ejemplo y las restricciones de conservar el contrato y las funcionalidades actuales.

La empresa confirmó que la prueba debe basarse únicamente en el endpoint y que se deben ignorar las especificaciones de validación de productos, precios y categorías. No se implementaron esas funciones.

## Actividades asistidas por IA

- Inspección del proyecto, sus versiones, configuración, componentes, servicio, modelos, pruebas y documentación.
- Extracción de `CourseCardComponent` y creación de `CourseDetailModalComponent` standalone, sin solicitudes HTTP desde estos componentes.
- Sincronización del diálogo nativo con la inscripción seleccionada, cierre con Escape y botón, y restauración del foco.
- Seguimiento de tarjetas por referencia de inscripción para distinguir `courseId` repetidos y manejo de imágenes fallidas sin mutar la respuesta.
- Centralización de la finalización de `loading`, distinción entre reporte vacío y filtros sin coincidencias, limpieza de reglas CSS duplicadas y ampliación de pruebas.
- En la corrección más reciente, actualización de la aserción del encabezado para comprobar “Mis cursos” —texto actual del `<h1>`— y actualización de README y AI_USAGE para reflejar el modal y la verificación real.

## Decisiones revisadas con el desarrollador

El desarrollador aprobó la arquitectura, el uso de `<dialog>` nativo, el botón “Ver detalle”, etiquetas neutrales para campos de significado no confirmado y la estrategia de usar la referencia del objeto inscripción en lugar de inventar un ID.

El modal no presenta email ni URL cruda de imagen. Tampoco muestra `courseId` ni `sector.id`; presenta el nombre del sector. Los campos se muestran con estas etiquetas: `certificationDate` como “Fecha registrada”, `scoreCourse` como “Puntuación registrada”, `folioCertificate` como “Folio de referencia”, `anyTest` como “Indicador de evaluación” con valor “Sí” o “No”, y `reactionId` como “Identificador de reacción” cuando existe. No se infiere una escala de puntuación ni que esos campos confirmen una certificación o evaluación.

El nombre del proyecto y la navegación identifican la sección como “Mi formación”; el encabezado principal se mantiene como “Mis cursos”.

## Cambios y revisión

Los cambios de código de esta entrega fueron asistidos por Codex. En la corrección más reciente solo se modificó la expectativa de texto de una prueba y se actualizaron README y AI_USAGE. No se modificaron componentes funcionales, estilos, servicios, modelos, endpoint ni proxy. No se afirma que el desarrollador haya realizado ediciones manuales o una revisión línea por línea.

## Pruebas y problemas detectados

Vitest con jsdom no implementa los métodos nativos `HTMLDialogElement.showModal()` y `close()`. Las pruebas del diálogo simulan esos métodos para validar el contrato Angular, eventos, cierre y restauración de foco. Esto no sustituye una comprobación manual del comportamiento nativo en un navegador.

En la última ejecución de `npm test -- --watch=false`, pasaron 32 pruebas en 4 archivos y no hubo fallas. `npm run build` también terminó correctamente. La corrección de prueba comprobó el texto real “Mis cursos” sin reducir las demás aserciones funcionales.

## Limitaciones

La IA puede cometer errores o atribuir semánticas que el servicio no documenta. `scoreCourse`, `folioCertificate`, `anyTest`, `reactionId` y `certificationDate` continúan sin interpretación de negocio. La respuesta no relaciona personas e inscripciones. El proxy de desarrollo no soluciona CORS en producción; el servidor del API o la infraestructura publicada debe configurarse para ello. No se realizó una comprobación visual manual del diálogo en navegador como parte de la corrección puntual.
