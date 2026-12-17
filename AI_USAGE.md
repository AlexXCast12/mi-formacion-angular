# Uso de herramientas de inteligencia artificial

## Herramientas utilizadas

Durante el desarrollo se utilizaron **ChatGPT** y **OpenAI Codex**, con funciones distintas:

- **ChatGPT:** apoyo en planificación técnica, análisis de arquitectura, evaluación de decisiones, redacción de instrucciones de implementación, revisión de resultados y resolución de dudas técnicas.
- **OpenAI Codex:** asistente de programación para inspeccionar el proyecto, proponer y modificar código, analizar errores, actualizar pruebas y mantener la documentación.

## Contexto y alcance

El desarrollador proporcionó el proyecto Angular existente, la estructura y una muestra JSON del reporte `TestReport`, el endpoint y las restricciones de la prueba. La empresa confirmó que la implementación debía basarse en los datos del endpoint e ignorar las especificaciones de productos, precios y categorías. No se agregaron funcionalidades o datos ficticios para cubrir esos requisitos.

## Actividades asistidas

La asistencia de IA se utilizó durante el desarrollo para:

- Inspeccionar la estructura, versiones, componentes, servicio, modelos, pruebas y configuraciones.
- Analizar y separar responsabilidades en componentes Angular standalone, manteniendo el servicio HTTP centralizado.
- Implementar y revisar validación estructural del reporte, estados de carga y error, reintento, filtros, búsqueda e indicadores.
- Trabajar en el modal nativo, el tratamiento de imágenes y la presentación de campos con semántica no confirmada.
- Configurar el Worker de Cloudflare para la ruta fija del reporte y los Static Assets, además del proxy local.
- Implementar orden por `course.sector.id` y `courseId`, y el botón flotante para volver al inicio.
- Crear o actualizar pruebas y documentación, y analizar resultados de compilación y de pruebas.

La asistencia incluyó generación y modificación de código, pero no permite afirmar que todo el código haya sido escrito por IA ni que cada línea haya sido revisada manualmente.

## Decisiones y responsabilidad del desarrollador

El desarrollador definió el alcance funcional, decidió qué datos mostrar y aprobó decisiones técnicas relevantes: conservar el contrato API, ignorar los requisitos ajenos al endpoint, no atribuir inscripciones a personas sin relación explícita, usar etiquetas neutrales para campos ambiguos, identificar inscripciones duplicadas por referencia y mantener la llamada de producción detrás del Worker de destino fijo.

El desarrollador tomó las decisiones técnicas, revisó los resultados de la asistencia y es responsable de validar el funcionamiento, mantener el proyecto y decidir qué entrega. El desarrollador informó haber revisado visualmente las secciones principales y la aplicación desplegada. No se afirma una revisión humana línea por línea.

## Validaciones

En la última ejecución registrada de `npm test -- --watch=false`, pasaron **40 pruebas en cinco archivos**. `npm run build` también terminó correctamente. La suite cubre el servicio, el Worker, los componentes y la lógica del dashboard. Las pruebas de `<dialog>` usan jsdom y simulan métodos nativos; no equivalen a probar el comportamiento nativo en todos los navegadores.

El desarrollador comprobó manualmente la aplicación en el modo adaptable del navegador con estos anchos:

| Viewport | Resultado de ancho del documento |
| ---: | --- |
| 320 px | `document.documentElement.scrollWidth` coincidió con `document.documentElement.clientWidth`; sin desbordamiento horizontal. |
| 360 px | `document.documentElement.scrollWidth` coincidió con `document.documentElement.clientWidth`; sin desbordamiento horizontal. |
| 375 px | `document.documentElement.scrollWidth` coincidió con `document.documentElement.clientWidth`; sin desbordamiento horizontal. |
| 390 px | `document.documentElement.scrollWidth` coincidió con `document.documentElement.clientWidth`; sin desbordamiento horizontal. |
| 430 px | `document.documentElement.scrollWidth` coincidió con `document.documentElement.clientWidth`; sin desbordamiento horizontal. |

Esta comprobación fue manual y no representa una prueba automatizada de regresión visual. Las pruebas con jsdom tampoco verifican por sí solas el aspecto renderizado ni los métodos nativos del navegador.

## Limitaciones y verificaciones no realizadas

La IA puede producir errores o inferir significados que el servicio no documenta. Por ello, `scoreCourse`, `folioCertificate`, `anyTest`, `reactionId` y `certificationDate` se manejan con etiquetas neutrales; tampoco se atribuyen inscripciones a una persona si el API no establece esa relación.

No se registró una revisión automatizada de regresión visual. Las pruebas de `<dialog>` simulan sus métodos mediante jsdom, por lo que no sustituyen pruebas del diálogo nativo en todos los navegadores. Las mediciones responsive descritas arriba fueron realizadas manualmente por el desarrollador.
