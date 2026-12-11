import { callApi, huellaDispositivo, type CredStore, type Creds, type Params } from '../../shared/indalweb';
import { notarDispositivo } from '../lib/store';

const MODE = import.meta.env.VITE_API_MODE ?? 'proxy';

export class ApiError extends Error {}

// Modo directo: credenciales en el navegador, igual que la app original.
const browserStore: CredStore = {
  async load() {
    try {
      const raw = localStorage.getItem('cabb.creds');
      return raw ? (JSON.parse(raw) as Creds) : null;
    } catch {
      return null;
    }
  },
  async save(c) {
    notarDispositivo(huellaDispositivo(c.id));
    try {
      localStorage.setItem('cabb.creds', JSON.stringify(c));
    } catch {
      /* modo privado: queda solo en memoria */
    }
  },
};

async function viaProxy(endpoint: string, params: Params): Promise<any> {
  const res = await fetch(`${import.meta.env.BASE_URL}api/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const data = await res.json().catch(() => null);
  if (!data) throw new ApiError(`Error ${res.status} del servidor`);
  const huella = res.headers.get('X-Dispositivo');
  if (huella) notarDispositivo(huella);
  return data;
}

/** Llama a la API y devuelve el JSON si `resultado === "correcto"`. */
export async function api<T>(endpoint: string, params: Params): Promise<T> {
  let data: any;
  if (MODE === 'mock') {
    const { mockApi } = await import('./mock');
    data = await mockApi(endpoint, params);
  } else if (MODE === 'direct') {
    data = await callApi(endpoint, params, browserStore);
  } else {
    data = await viaProxy(endpoint, params);
  }
  if (!data || data.resultado !== 'correcto') {
    throw new ApiError(data?.error || 'No hay datos disponibles');
  }
  return data as T;
}
