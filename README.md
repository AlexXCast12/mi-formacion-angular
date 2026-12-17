# Mi Formación Angular

Dashboard académico de solo lectura que consulta las inscripciones del reporte de Capacítate para el Empleo y presenta el avance de los cursos.

- **Demo:** [mi-formacion-angular.jesusalexandercastroc.workers.dev](https://mi-formacion-angular.jesusalexandercastroc.workers.dev)
- **Repositorio:** [AlexXCast12/mi-formacion-angular](https://github.com/AlexXCast12/mi-formacion-angular)
- **Uso de herramientas de inteligencia artificial:** [AI_USAGE.md](AI_USAGE.md)

La interfaz es de consulta: no registra ni modifica información. No contiene CRUD de productos ni validaciones de productos, precios o categorías. La empresa indicó que la prueba debe basarse únicamente en los datos del endpoint.

## Funcionalidades

- Indicadores globales de inscripciones, cursos completados, avance promedio y cursos en progreso. Los indicadores no cambian al filtrar.
- Tarjetas con imagen original del curso o fallback institucional, sector, avance y fecha de inscripción.
- Orden ascendente por `course.sector.id` y, dentro del sector, por `courseId`. La ordenación conserva todos los registros y no modifica el arreglo recibido.
- Búsqueda por nombre y filtros combinables por sector y estado.
- Detalle de inscripción en un `<dialog>` nativo, con cierre por botón o Escape y restauración del foco.
- Estados de carga, error, reintento, reporte vacío y filtros sin coincidencias.
- Botón flotante para volver al inicio que aparece al superar 400 px de desplazamiento y respeta `prefers-reduced-motion`.
- Layout responsive para escritorio y móvil.

El nombre de la aplicación y el enlace de navegación son “Mi formación”; el encabezado principal visible dice “Mis cursos”.

## Preview

<img width="958" height="434" alt="image" src="https://github.com/user-attachments/assets/ab010d44-2fd3-41a7-a8db-4ccc13d12c3c" />
<img width="959" height="440" alt="image" src="https://github.com/user-attachments/assets/d519cb8f-95b4-4bd4-8ff4-e94ab3fce12b" />
<img width="959" height="344" alt="image" src="https://github.com/user-attachments/assets/8e182929-3d2a-43be-9c8b-36c6c6ec5124" />
<img width="958" height="446" alt="image" src="https://github.com/user-attachments/assets/58bc9276-6cdb-4f45-8492-d7f65abc6e08" />
<img width="925" height="361" alt="image" src="https://github.com/user-attachments/assets/8c1c1462-ded7-4b9a-b92c-6433c72b3417" />




## Tecnologías

Versiones comprobadas en el proyecto:

- Angular `@angular/core` 21.2.27; Angular CLI y `@angular/build` 21.2.33.
- TypeScript 5.9.3, con `strict` y `strictTemplates` habilitados.
- Angular standalone components, `HttpClient`, Signals y RxJS 7.8.x.
- Vitest 4.1.12 y jsdom 28.1.0 mediante el builder de pruebas de Angular.
- Cloudflare Workers Static Assets, configurado en `wrangler.jsonc`.

Node.js compatible con Angular CLI 21: `^20.19.0`, `^22.12.0` o `>=24.0.0`. El proyecto declara npm 12.0.2 en `packageManager`; esa es la versión usada para esta entrega. En ese entorno estaban instalados Node.js 24.18.1 y npm 12.0.2.

## Arquitectura y estructura

```text
src/
  app/
    core/config/api.config.ts
    features/inscriptions/
      components/
        course-card/
          course-card.component.ts
          course-card.component.html
          course-card.component.spec.ts
        course-detail-modal/
          course-detail-modal.component.ts
          course-detail-modal.component.html
          course-detail-modal.component.spec.ts
      models/
        enrollment-status.ts
        test-report.model.ts
      services/
        test-report-api.service.ts
        test-report-api.service.spec.ts
      utils/format-date.ts
    app.ts
    app.html
    app.css
    app.config.ts
    app.routes.ts
    app.spec.ts
  styles.css
  worker.spec.ts
worker/index.ts
angular.json
proxy.conf.json
wrangler.jsonc
```

`TestReportApiService` centraliza la llamada HTTP y valida la respuesta recibida como `unknown` antes de tratarla como `TestReport`. `App` coordina la consulta, los estados, los indicadores, los filtros, la ordenación y la selección de inscripción. `CourseCardComponent` y `CourseDetailModalComponent` se encargan de presentar información y no realizan peticiones HTTP.

La API no da un identificador único de inscripción y `courseId` puede repetirse. Angular rastrea las tarjetas por referencia del objeto inscripción para mantener registros distintos y aislar los errores de imagen durante la vida de ese reporte.

## Flujo de datos y proxy

Angular solicita la ruta relativa `/old/api/inscriptions/TestReport`, definida en `src/app/core/config/api.config.ts`.

- **Desarrollo local:** `angular.json` conecta `ng serve` con `proxy.conf.json`, que reenvía `/old/api/**` al host `https://besvc.capacitateparaelempleo.org`.
- **Producción:** la solicitud se mantiene en el mismo origen de la aplicación. Cloudflare ejecuta `worker/index.ts` primero para la ruta exacta del reporte y el Worker consulta la URL fija del endpoint. Las demás solicitudes se sirven desde el binding `ASSETS`.

El Worker acepta únicamente `GET` para esa ruta, no recibe un destino del cliente, no reenvía cookies ni credenciales del visitante y responde con `Cache-Control: no-store`. Los demás recursos estáticos se delegan a `ASSETS`; el modo `single-page-application` devuelve la aplicación para rutas de navegación. La llamada del navegador es same-origin, por lo que el Worker de producción evita depender de CORS del endpoint en el navegador. El Worker aún depende de que el endpoint remoto acepte y responda a la solicitud del servidor.

## Instalación y desarrollo local

Requisitos: Node.js y npm dentro de las versiones compatibles indicadas arriba.

```bash
git clone https://github.com/AlexXCast12/mi-formacion-angular.git
cd mi-formacion-angular
npm ci
npm start
```

Abre `http://localhost:4200/`. El script `npm start` ejecuta `ng serve`; Angular toma la configuración del proxy desde `angular.json`. No se necesita crear un archivo de entorno ni cambiar la URL de la API.

## Pruebas y compilación

```bash
npm test -- --watch=false
npm run build
```

La suite contiene 40 pruebas distribuidas en cinco archivos: aplicación, servicio, tarjeta, modal y Worker. En la última ejecución registrada pasaron las 40. El build de producción genera los recursos Angular en `dist/mi-formacion/browser`, directorio configurado como assets del Worker.

Las pruebas usan jsdom. Los métodos nativos de `<dialog>` se simulan para probar el contrato Angular, el cierre y el foco; esto no sustituye una comprobación del comportamiento nativo en navegador.

## Despliegue en Cloudflare Workers

`wrangler.jsonc` define el Worker `mi-formacion-angular`, su entrada `worker/index.ts`, los assets de `dist/mi-formacion/browser`, el binding `ASSETS`, el fallback SPA y la ejecución del Worker para la ruta de API.

En **Workers Builds** conectado al repositorio y a la rama de producción:

1. Usa `npm run build` como comando de build para generar los assets.
2. Usa `npx wrangler deploy` como comando de despliegue para publicar el Worker y esos assets con la configuración de `wrangler.jsonc`.

Cloudflare Workers Builds permite configurar por separado el comando de build y el de despliegue; el comando de despliegue predeterminado documentado por Cloudflare es `npx wrangler deploy`. Estos ajustes se mantienen en el panel de Cloudflare y no están versionados en este repositorio. Wrangler no está declarado como dependencia de `package.json`; `npx` debe poder resolverlo en el entorno que ejecute el despliegue. Para despliegue local, ejecuta primero `npm run build` y asegúrate de tener Wrangler disponible y autenticado.

## Decisiones y limitaciones

- La respuesta estructural se valida sin cambiar el contrato del API. `imageUrl`, `reactionId` y `course.sector.colorTheme` son opcionales; los colores inválidos usan el fallback institucional.
- Si el reporte incluye más de una persona, la interfaz no atribuye las inscripciones a una persona concreta porque el JSON no proporciona esa relación.
- `certificationDate`, `scoreCourse`, `folioCertificate`, `anyTest` y `reactionId` se presentan con etiquetas neutrales; no se atribuye significado de negocio que la API no confirma.
- Los datos del servicio pueden cambiar; no se utilizan datos ficticios como sustituto de una respuesta fallida.
- El Worker tiene el destino remoto fijo. Si el endpoint cambia, habría que actualizar el Worker.
- Wrangler no está fijado en `package.json` ni en `package-lock.json`; el comando `npx` resuelve la herramienta fuera de las dependencias instaladas del proyecto.
- La integración GitHub de Cloudflare y sus valores de build/deploy están en Cloudflare, no en archivos versionados aquí.

## Áreas de mejora

Como posibles evoluciones del proyecto, se identifican las siguientes oportunidades:

**Calidad y pruebas**
- Incorporar pruebas End-to-End (E2E) en navegadores reales.
- Ampliar las pruebas de accesibilidad para mejorar la experiencia de usuarios con distintas necesidades.
- Automatizar pruebas de regresión visual.
- Incorporar pruebas de integración contra escenarios controlados de la API.

**Interfaz y experiencia de usuario**
- Refinar el diseño visual y la navegación para ofrecer una experiencia más intuitiva.
- Optimizar la distribución y presentación de las tarjetas de cursos (*cards*).
- Incorporar animaciones sutiles e indicadores visuales que faciliten la identificación de elementos interactivos y sus estados.

**Manejo de errores y observabilidad**
- Mejorar la presentación de mensajes de error y notificaciones mediante una solución visual como SweetAlert2, evaluando su uso según el tipo de evento.
- Ampliar la observabilidad y el registro de errores del Cloudflare Worker para facilitar el diagnóstico de fallos.

## Referencias de despliegue

- [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
- [Configuración de Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Static Assets y routing SPA](https://developers.cloudflare.com/workers/static-assets/)
