// Proxy hacia la API de Indalweb. Corre como Cloudflare Pages Function en /api/*.
//   POST /api/categoria   body: accion=clasificacion&id_grupo=...   (sin credenciales)
// Agrega id_dispositivo/key, cachea según el tipo de dato y limpia la respuesta.

import {
  callApi, cacheKey, isAllowed, ttlFor, UpstreamError, type CredStore, type Creds, type Params,
} from '../../shared/indalweb';

interface Env {
  CABB_KV?: KVNamespace;
}

const KV_KEY = 'creds';
let memCreds: Creds | null = null;
let warnedNoKv = false;

function credStore(env: Env): CredStore {
  return {
    async load() {
      if (memCreds) return memCreds;
      if (env.CABB_KV) memCreds = await env.CABB_KV.get<Creds>(KV_KEY, 'json');
      else if (!warnedNoKv) {
        warnedNoKv = true;
        console.warn('CABB_KV no configurado: se registrará un dispositivo por instancia.');
      }
      return memCreds;
    },
    async save(c) {
      memCreds = c;
      if (env.CABB_KV) await env.CABB_KV.put(KV_KEY, JSON.stringify(c));
    },
  };
}

function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra },
  });
}

async function readParams(request: Request): Promise<Params> {
  const ct = request.headers.get('Content-Type') ?? '';
  const out: Params = {};
  if (ct.includes('application/json')) {
    const body = (await request.json()) as Record<string, unknown>;
    for (const [k, v] of Object.entries(body ?? {})) if (v != null) out[k] = String(v);
  } else {
    const form = new URLSearchParams(await request.text());
    form.forEach((v, k) => (out[k] = v));
  }
  delete out.id_dispositivo;
  delete out.key;
  return out;
}

export const onRequest: PagesFunction<Env> = async (ctx) => {
  const { request, env } = ctx;
  if (request.method !== 'POST') return json({ resultado: 'error', error: 'Usar POST' }, 405);

  const path = ctx.params.path;
  const endpoint = (Array.isArray(path) ? path.join('/') : String(path ?? '')).replace(/\.ashx$/, '');
  const params = await readParams(request);

  if (!isAllowed(endpoint, params)) {
    return json({ resultado: 'error', error: `No permitido: ${endpoint} ${params.accion ?? ''}` }, 400);
  }

  const cache = caches.default;
  const key = new Request(cacheKey(endpoint, params));
  const hit = await cache.match(key);
  if (hit) {
    const r = new Response(hit.body, hit);
    r.headers.set('X-Cache', 'HIT');
    return r;
  }

  try {
    const data = await callApi(endpoint, params, credStore(env));
    const ttl = ttlFor(endpoint, params, data);
    const res = json(data, 200, { 'Cache-Control': `public, max-age=${ttl}`, 'X-Cache': 'MISS' });
    if (data?.resultado === 'correcto') ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    const err = e instanceof UpstreamError ? e : new UpstreamError(String(e));
    return json({ resultado: 'error', error: err.message }, err.status);
  }
};
