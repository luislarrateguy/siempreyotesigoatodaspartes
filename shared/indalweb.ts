// Lógica compartida para hablar con la API de Indalweb (CABB).
// La usan el proxy (functions/api) y el modo directo del navegador.
// Solo depende de `fetch`, así que corre en Workers y en el navegador.

export const UPSTREAM = 'https://appaficioncabb.indalweb.net/';
export const DATA_BASE = UPSTREAM + 'v2/';
export const APP_VERSION = '40044'; // 4.0.44 en el formato numérico que usa la app
export const KEY_TTL_MS = 55 * 60 * 1000; // la key vale 60 min; renovamos antes

/** Endpoints y acciones de solo lectura permitidos. `null` = sin parámetro accion. */
export const ALLOWED: Record<string, readonly string[] | null> = {
  busqueda: ['buscarEquipo', 'buscarJugador', 'buscarClub', 'buscarCategoria', 'buscarPartido'],
  categoria: [
    'detalleCategoria', 'fasesGrupos', 'Jornadas', 'horariosJornadas', 'horariosFecha',
    'clasificacion', 'estadisticaEquipo', 'estadisticaJugadores', 'mejoresJugadores',
  ],
  equipo: ['detalleEquipo', 'fasesGrupos', 'horariosJornadas', 'horariosFecha', 'clasificacion', 'jugadores'],
  jugador: ['detalleJugador', 'datosGlobalesJugadorEquipo', 'datosMediasJugadorPartidos'],
  club: ['equipos', 'partidosClub'],
  'envivo/partido': null,
  'envivo/estadisticas': null,
  'envivo/mejores-jugadores': null,
  'envivo/mapa-de-tiro': null,
  'envivo/comparativa': null,
  'envivo/videos': null,
};

export type Params = Record<string, string>;

export function isAllowed(endpoint: string, params: Params): boolean {
  if (!(endpoint in ALLOWED)) return false;
  const acciones = ALLOWED[endpoint];
  if (acciones === null) return !params.accion;
  return acciones.includes(params.accion ?? '');
}

export interface Creds {
  uid: string;
  id: string;
  key: string;
  keyExp: number; // epoch ms
}

/** Dónde se guardan las credenciales (KV en el proxy, localStorage en el navegador). */
export interface CredStore {
  load(): Promise<Creds | null>;
  save(c: Creds): Promise<void>;
}

export class UpstreamError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

async function post(url: string, params: Params): Promise<any> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const text = await res.text();
  if (!res.ok) throw new UpstreamError(`Indalweb respondió ${res.status}`, res.status === 404 ? 404 : 502);
  try {
    return JSON.parse(text);
  } catch {
    throw new UpstreamError('Respuesta no JSON de Indalweb');
  }
}

function newUid(): string {
  return 'web-' + crypto.randomUUID();
}

async function register(uid: string): Promise<Creds> {
  const r = await post(UPSTREAM + 'dispositivo.ashx', {
    accion: 'registrar', uid, plataforma: 'web', tipo_dispositivo: 'web', version: APP_VERSION,
  });
  if (r.resultado !== 'correcto' || !r.id_dispositivo || !r.key) {
    throw new UpstreamError('No se pudo registrar el dispositivo: ' + (r.error || 'sin detalle'));
  }
  return { uid, id: r.id_dispositivo, key: r.key, keyExp: Date.now() + KEY_TTL_MS };
}

async function access(c: Creds): Promise<Creds> {
  const r = await post(UPSTREAM + 'dispositivo.ashx', {
    accion: 'acceso', uid: c.uid, plataforma: 'web', tipo_dispositivo: 'web',
    id_dispositivo: c.id, token_push: '', version: APP_VERSION,
  });
  if (r.resultado !== 'correcto' || !r.key) {
    // Último recurso: el dispositivo ya no existe del lado de ellos. Registrar uno nuevo
    // invalida los IDs guardados (favoritos), así que el cliente avisa al usuario.
    return register(newUid());
  }
  return { ...c, id: r.id_dispositivo || c.id, key: r.key, keyExp: Date.now() + KEY_TTL_MS };
}

// Evita registrar/renovar varias veces si llegan pedidos en paralelo.
let pending: Promise<Creds> | null = null;

export function getCreds(store: CredStore, force = false): Promise<Creds> {
  if (!pending) {
    pending = loadOrRefresh(store, force).finally(() => {
      pending = null;
    });
  }
  return pending;
}

async function loadOrRefresh(store: CredStore, force: boolean): Promise<Creds> {
  let c = await store.load();
  if (!c) {
    c = await register(newUid());
    await store.save(c);
  } else if (force || Date.now() > c.keyExp) {
    c = await access(c);
    await store.save(c);
  }
  return c;
}

export function looksLikeAuthError(data: any): boolean {
  if (!data || data.resultado === 'correcto') return false;
  return /key|dispositivo|sesi[oó]n|caduc|autoriz/i.test(String(data.error ?? ''));
}

const STRIP = new Set(['key', 'id_dispositivo', 'ruta', 'publicidad']);

/** Quita credenciales y config de publicidad de la respuesta. */
export function sanitize(data: any): any {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const out: any = {};
    for (const [k, v] of Object.entries(data)) if (!STRIP.has(k)) out[k] = v;
    // La comparativa trae ~100 KB de logos en base64 que no usamos.
    if (out.comparativa && typeof out.comparativa === 'object') {
      const { configuracion, ...rest } = out.comparativa;
      out.comparativa = rest;
    }
    return out;
  }
  return data;
}

/** Llama a un endpoint de datos con credenciales, renovando la key si hace falta. */
export async function callApi(endpoint: string, params: Params, store: CredStore): Promise<any> {
  let creds = await getCreds(store);
  const url = DATA_BASE + endpoint + '.ashx';
  let data = await post(url, { ...params, id_dispositivo: creds.id, key: creds.key });
  if (looksLikeAuthError(data)) {
    creds = await getCreds(store, true);
    data = await post(url, { ...params, id_dispositivo: creds.id, key: creds.key });
  }
  // Cualquier respuesta puede traer una key nueva.
  if (data && typeof data.key === 'string' && data.key && data.key !== creds.key) {
    await store.save({ ...creds, key: data.key, keyExp: Date.now() + KEY_TTL_MS });
  }
  return sanitize(data);
}

/** Segundos de caché para una respuesta (los usa el proxy). */
export function ttlFor(endpoint: string, params: Params, data: any): number {
  if (!data || data.resultado !== 'correcto') return 30;
  if (endpoint.startsWith('envivo/')) {
    const estado = String(data?.partido?.estado_partido ?? '').toUpperCase();
    return estado.startsWith('FINALIZ') ? 7 * 24 * 3600 : 10;
  }
  const a = params.accion;
  if (endpoint === 'busqueda') return 600;
  if (endpoint === 'categoria' && (a === 'detalleCategoria' || a === 'fasesGrupos' || a === 'Jornadas')) return 6 * 3600;
  if (a === 'horariosJornadas' || a === 'horariosFecha' || a === 'clasificacion' ||
      a === 'estadisticaEquipo' || a === 'estadisticaJugadores' || a === 'mejoresJugadores' || a === 'partidosClub') return 180;
  return 900;
}

/**
 * Huella corta del dispositivo. Los IDs que devuelve Indalweb están cifrados por dispositivo:
 * un ID obtenido con un dispositivo no sirve con otro. Por eso la caché y el cliente la usan.
 */
export function huellaDispositivo(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** Clave de caché estable (sin credenciales, pero separada por dispositivo). */
export function cacheKey(endpoint: string, params: Params, dispositivo: string): string {
  const sorted = Object.keys(params).sort().map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');
  return `https://cabb-cache.internal/${huellaDispositivo(dispositivo)}/${endpoint}?${sorted}`;
}

export function imageUrl(tipo: 'escudo' | 'jugador' | 'jugadorclub', id: string | null | undefined): string | null {
  return id ? `${UPSTREAM}imagenes.ashx?tipo=${tipo}&id=${encodeURIComponent(id)}` : null;
}
