import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleRequest } from '../worker/index';
import type { WorkerEnvironment } from '../worker/index';

const REPORT_URL = 'https://besvc.capacitateparaelempleo.org/old/api/inscriptions/TestReport';
const REPORT_PATH = '/old/api/inscriptions/TestReport';

describe('Cloudflare report Worker', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches the fixed upstream URL and preserves the successful response body, status and content type', async () => {
    const expectedBody = '{"people":[],"inscriptions":[]}';
    const upstreamFetch = vi.fn(async () =>
      new Response(expectedBody, {
        status: 201,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
    vi.stubGlobal('fetch', upstreamFetch);
    const assetsFetch = vi.fn(async () => new Response('asset'));
    const request = new Request(`https://mi-formacion.test${REPORT_PATH}?url=https://attacker.test`);

    const response = await handleRequest(request, { ASSETS: { fetch: assetsFetch } });

    expect(upstreamFetch).toHaveBeenCalledOnce();
    expect(upstreamFetch).toHaveBeenCalledWith(REPORT_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    expect(await response.text()).toBe(expectedBody);
    expect(response.status).toBe(201);
    expect(response.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.has('Access-Control-Allow-Origin')).toBe(false);
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it('does not forward visitor cookies or authorization headers upstream', async () => {
    const upstreamFetch = vi.fn(async () => new Response('{}', { headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', upstreamFetch);
    const request = new Request(`https://mi-formacion.test${REPORT_PATH}`, {
      headers: { Authorization: 'Bearer visitor-token', Cookie: 'session=visitor-cookie' },
    });

    await handleRequest(request, { ASSETS: { fetch: async () => new Response('asset') } });

    expect(upstreamFetch).toHaveBeenCalledWith(REPORT_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
  });

  it('returns 405 for methods other than GET on the report route', async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal('fetch', upstreamFetch);
    const assetsFetch = vi.fn(async () => new Response('asset'));
    const request = new Request(`https://mi-formacion.test${REPORT_PATH}`, { method: 'POST' });

    const response = await handleRequest(request, { ASSETS: { fetch: assetsFetch } });

    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('GET');
    expect(upstreamFetch).not.toHaveBeenCalled();
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it('delegates other paths to ASSETS without proxying them', async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal('fetch', upstreamFetch);
    const assetsResponse = new Response('angular app');
    const assetsFetch = vi.fn(async () => assetsResponse);
    const request = new Request('https://mi-formacion.test/old/api/other-endpoint');
    const env: WorkerEnvironment = { ASSETS: { fetch: assetsFetch } };

    const response = await handleRequest(request, env);

    expect(response).toBe(assetsResponse);
    expect(assetsFetch).toHaveBeenCalledWith(request);
    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it('returns a controlled 502 when the upstream connection fails', async () => {
    const upstreamFetch = vi.fn(async () => {
      throw new Error('network details should not be exposed');
    });
    vi.stubGlobal('fetch', upstreamFetch);

    const response = await handleRequest(new Request(`https://mi-formacion.test${REPORT_PATH}`), {
      ASSETS: { fetch: async () => new Response('asset') },
    });

    expect(response.status).toBe(502);
    expect(await response.text()).toBe('No fue posible conectar con el servicio externo.');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('uses ASSETS for static files', async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal('fetch', upstreamFetch);
    const assetsResponse = new Response('compiled Angular asset');
    const assetsFetch = vi.fn(async () => assetsResponse);
    const request = new Request('https://mi-formacion.test/main.js');

    const response = await handleRequest(request, { ASSETS: { fetch: assetsFetch } });

    expect(response).toBe(assetsResponse);
    expect(assetsFetch).toHaveBeenCalledWith(request);
    expect(upstreamFetch).not.toHaveBeenCalled();
  });
});
