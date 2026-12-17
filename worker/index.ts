const REPORT_PATH = '/old/api/inscriptions/TestReport';
const REPORT_URL = 'https://besvc.capacitateparaelempleo.org/old/api/inscriptions/TestReport';

export interface WorkerEnvironment {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

export async function handleRequest(request: Request, env: WorkerEnvironment): Promise<Response> {
  const requestUrl = new URL(request.url);

  if (requestUrl.pathname !== REPORT_PATH) {
    return env.ASSETS.fetch(request);
  }

  if (request.method !== 'GET') {
    return new Response('Método no permitido.', {
      status: 405,
      headers: {
        Allow: 'GET',
        'Cache-Control': 'no-store',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  try {
    const upstreamResponse = await fetch(REPORT_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    const contentType = upstreamResponse.headers.get('Content-Type');
    if (contentType) headers.set('Content-Type', contentType);

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers,
    });
  } catch {
    return new Response('No fue posible conectar con el servicio externo.', {
      status: 502,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }
}

export default {
  fetch: handleRequest,
};
