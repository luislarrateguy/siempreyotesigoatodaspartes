// Favoritos y recientes en localStorage, con suscripción para React.
import { useSyncExternalStore } from 'react';

export type TipoEntidad = 'equipo' | 'jugador' | 'club' | 'categoria';

export interface Entidad {
  tipo: TipoEntidad;
  id: string;
  nombre: string;
  sub?: string; // categoría, club, etc.
  img?: string | null; // id de escudo/foto
}

interface Estado {
  favoritos: Entidad[];
  recientes: Entidad[];
  /** Huella del dispositivo con el que se guardaron los IDs. */
  dispositivo?: string;
  /** Los IDs guardados son de otro dispositivo y ya no sirven. */
  desactualizados?: boolean;
}

const KEY = 'cabb.store.v1';
const MAX_RECIENTES = 15;

function leer(): Estado {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { favoritos: [], recientes: [], ...JSON.parse(raw) };
  } catch {
    /* sin storage */
  }
  return { favoritos: [], recientes: [] };
}

let estado = leer();
const subs = new Set<() => void>();

function guardar(nuevo: Estado) {
  estado = nuevo;
  try {
    localStorage.setItem(KEY, JSON.stringify(nuevo));
  } catch {
    /* sin storage: queda en memoria */
  }
  subs.forEach((f) => f());
}

// Sincroniza entre pestañas.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      estado = leer();
      subs.forEach((f) => f());
    }
  });
}

function subscribe(f: () => void) {
  subs.add(f);
  return () => subs.delete(f);
}

export function useStore(): Estado {
  return useSyncExternalStore(subscribe, () => estado);
}

const mismo = (a: Entidad, b: Pick<Entidad, 'tipo' | 'id'>) => a.tipo === b.tipo && a.id === b.id;

export function esFavorito(e: Pick<Entidad, 'tipo' | 'id'>): boolean {
  return estado.favoritos.some((f) => mismo(f, e));
}

export function toggleFavorito(e: Entidad) {
  const favoritos = esFavorito(e) ? estado.favoritos.filter((f) => !mismo(f, e)) : [...estado.favoritos, e];
  guardar({ ...estado, favoritos });
}

export function registrarVisita(e: Entidad) {
  const recientes = [e, ...estado.recientes.filter((r) => !mismo(r, e))].slice(0, MAX_RECIENTES);
  // Si es favorito, refresca el snapshot (nombre/escudo pueden cambiar).
  const favoritos = estado.favoritos.map((f) => (mismo(f, e) ? { ...f, ...e } : f));
  guardar({ favoritos, recientes });
}

export function borrarRecientes() {
  guardar({ ...estado, recientes: [] });
}

/**
 * Los IDs de Indalweb dependen del dispositivo. Si el proxy cambió de dispositivo,
 * los favoritos y recientes guardados dejan de abrir: se marcan para volver a buscarlos.
 */
export function notarDispositivo(huella: string) {
  if (!estado.dispositivo) {
    guardar({ ...estado, dispositivo: huella });
  } else if (estado.dispositivo !== huella) {
    const hay = estado.favoritos.length > 0;
    guardar({ favoritos: estado.favoritos, recientes: [], dispositivo: huella, desactualizados: hay });
  }
}

export function descartarDesactualizados() {
  guardar({ ...estado, favoritos: [], desactualizados: false });
}
