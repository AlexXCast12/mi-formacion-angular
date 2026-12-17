# Mi formación

Dashboard académico en Angular para consultar las inscripciones y el avance de cursos que entrega el endpoint de Capacítate para el empleo. La aplicación es de solo lectura; no registra ni modifica datos.

## Tecnologías y requisitos

- Angular 21.2.27, Angular CLI 21.2.33 y componentes standalone.
- TypeScript 5.9 con opciones estrictas.
- Angular `HttpClient`, RxJS y signals.
- Node.js 20.19+, 22.12+ o 24+; npm.
- Versiones verificadas en este entorno: Node 24.18.1, npm 12.0.2, Vitest 4.1.12.

## Instalación y ejecución

```bash
npm ci
npm start
```

Abre `http://localhost:4200/`.

```bash
npm run build
npm test -- --watch=false
```

## API y configuración

El servicio conserva como destino de producción `https://besvc.capacitateparaelempleo.org/old/api/inscriptions/TestReport`. En desarrollo, Angular CLI reenvía `/old/api/inscriptions/TestReport` mediante `proxy.conf.json`. No se modifica el endpoint ni el contrato.

La respuesta se recibe como `unknown` y se valida antes de usarla como `TestReport`. Los arreglos vacíos son válidos; `imageUrl`, `reactionId` y `course.sector.colorTheme` son opcionales. Un color ausente o no hexadecimal usa el fallback institucional. Las imágenes faltantes o que fallen usan el fallback visual de la tarjeta.

El proxy solo opera con `ng serve`; no forma parte del bundle de producción. En despliegue, el API debe permitir el origen web mediante CORS, o la infraestructura debe exponer una ruta de mismo origen mediante un backend/BFF o reverse proxy administrado por el equipo.

## Funcionalidades

- Perfil neutral cuando la respuesta no contiene exactamente una persona.
- Indicadores de inscripciones, cursos completados/en progreso y avance promedio. Los indicadores no cambian al filtrar.
- Búsqueda por nombre y filtros simultáneos por sector y estado.
- Tarjetas de curso con imagen original o fallback, sector, avance y fecha de inscripción.
- Detalle de inscripción accesible mediante un botón y un `<dialog>` nativo. Escape y el botón “Cerrar” cierran el diálogo y devuelven el foco al botón que lo abrió. Reutiliza los datos ya cargados.
- El detalle presenta nombre del curso y sector, avance y los campos disponibles: fecha de inscripción, `certificationDate` con la etiqueta “Fecha registrada”, `scoreCourse` como “Puntuación registrada”, `folioCertificate` como “Folio de referencia” y `anyTest` como “Indicador de evaluación” con valor “Sí” o “No”. Si existe `reactionId`, se muestra como “Identificador de reacción”.
- `courseId` y `sector.id` se conservan como datos internos y no aparecen en el modal. No se muestra email ni URL cruda de imagen. Las etiquetas no afirman que la puntuación use una escala determinada ni que una fecha, folio o indicador confirme una certificación o evaluación.
- Estados de carga, error HTTP/red con reintento, reporte sin inscripciones, filtros sin coincidencias e imágenes ausentes/fallidas.

Se clasifica el avance como 0 “Sin iniciar”, 1–99 “En progreso” y 100 “Completado”. Valores fuera de 0–100 o no finitos no entran en los cálculos y se muestran como avance no disponible.

El nombre del proyecto y la sección de navegación es “Mi formación”; el encabezado principal del dashboard es “Mis cursos”.

## Estructura

```text
src/app/
  core/config/api.config.ts
  features/inscriptions/
    components/
      course-card/course-card.component.{ts,html,spec.ts}
      course-detail-modal/course-detail-modal.component.{ts,html,spec.ts}
    models/
      enrollment-status.ts
      test-report.model.ts
    services/
      test-report-api.service.{ts,spec.ts}
    utils/format-date.ts
  app.ts
  app.html
  app.spec.ts
  app.css
```

`TestReportApiService` centraliza HTTP y valida la forma de la respuesta. `App` coordina la consulta, estados, filtros, indicadores y selección; las tarjetas y el modal son componentes de presentación sin acceso HTTP.

Las inscripciones se rastrean por referencia de objeto, porque la API no proporciona un ID único de inscripción y `courseId` puede repetirse. La referencia distingue duplicados dentro del reporte cargado y permite aislar sus estados de imagen. Una nueva respuesta usa objetos nuevos y reinicia esos estados locales.

## Reglas de negocio y limitaciones

- La empresa confirmó que se ignore el apartado de validaciones de productos, precios y categorías. No se implementa CRUD ni se equipara sector con categoría.
- La respuesta no relaciona cada inscripción con una persona. Si llegan varias personas, no se atribuye el historial a ninguna y se muestra un encabezado neutral.
- No se infiere que `scoreCourse` sea una escala concreta, que `folioCertificate` demuestre un certificado emitido, que `anyTest` describa una evaluación ni que `certificationDate` confirme una certificación.
- El proxy de desarrollo no resuelve CORS en producción.

## Verificación

- `npm test -- --watch=false`: 4 archivos y 32 pruebas aprobados en la última ejecución de esta actualización.
- `npm run build`: completado correctamente en la última ejecución de esta actualización.
- Las pruebas usan Vitest/jsdom; los métodos nativos de `<dialog>` se simulan porque jsdom no los implementa. Las pruebas verifican el contrato del componente, sincronización de Escape/cierre y restauración de foco. La validación del comportamiento nativo debe hacerse en un navegador compatible antes de publicar.
