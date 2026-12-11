// Proxy hacia la API de Indalweb. Corre como Cloudflare Pages Function en /api/*.
//   POST /api/categoria   body: accion=clasificacion&id_grupo=...   (sin credenciales)
// Agrega id_dispositivo/key, cachea según el tipo de dato y limpia la respuesta.

import {
  callApi, cacheKey, getCreds, huellaDispositivo, isAllowed, ttlFor, UpstreamError, type CredStore, type Creds, type Params,
} from '../../shared/indalweb';

interface Env {
  CABB_KV?: KVNamespace;
}

const KV_KEY = 'creds';
const RELEER_KV_MS = 60_000;
let memCreds: Creds | null = null;
let memLeido = 0;
let warnedNoKv = false;

/**
 * Credencial compartida. Todas las instancias tienen que usar el MISMO dispositivo,
 * porque los IDs que devuelve Indalweb están cifrados por dispositivo.
 * Cada minuto se relee el KV y, si otra instancia registró uno distinto, se adopta el del KV.
 */
function credStore(env: Env): CredStore {
  return {
    async load() {
      if (!env.CABB_KV) {
        if (!warnedNoKv) {
          warnedNoKv = true;
          console.warn('CABB_KV no configurado: cada instancia usará su propio dispositivo y los IDs no serán estables.');
        }
        return memCreds;
      }
      if (!memCreds || Date.now() - memLeido > RELEER_KV_MS) {
        const kv = await env.CABB_KV.get<Creds>(KV_KEY, 'json');
        memLeido = Date.now();
        if (kv && (!memCreds || kv.id !== memCreds.id || kv.keyExp > memCreds.keyExp)) memCreds = kv;
      }
      return memCreds;
    },
    async save(c) {
      memCreds = c;
      memLeido = Date.now();
      // Un fallo del KV (ej. 429 por escrituras seguidas) no debe tirar abajo la consulta.
      if (env.CABB_KV) await env.CABB_KV.put(KV_KEY, JSON.stringify(c)).catch((e) => console.warn('KV put:', e));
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

  try {
    const store = credStore(env);
    const creds = await getCreds(store);
    const huella = huellaDispositivo(creds.id);
    const cache = caches.default;
    const key = new Request(cacheKey(endpoint, params, creds.id));
    const hit = await cache.match(key);
    if (hit) {
      const r = new Response(hit.body, hit);
      r.headers.set('X-Cache', 'HIT');
      r.headers.set('X-Dispositivo', huella);
      return r;
    }
    const data = await callApi(endpoint, params, store);
    const actual = (await store.load())?.id ?? creds.id;
    const ttl = ttlFor(endpoint, params, data);
    const res = json(data, 200, {
      'Cache-Control': `public, max-age=${ttl}`, 'X-Cache': 'MISS', 'X-Dispositivo': huellaDispositivo(actual),
    });
    // Solo cacheamos si el dispositivo no cambió durante la llamada.
    if (data?.resultado === 'correcto' && actual === creds.id) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    const err = e instanceof UpstreamError ? e : new UpstreamError(String(e));
    return json({ resultado: 'error', error: err.message }, err.status);
  }
};
