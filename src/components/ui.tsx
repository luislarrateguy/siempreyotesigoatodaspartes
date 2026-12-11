import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { imageUrl } from '../../shared/indalweb';
import { esFavorito, toggleFavorito, useStore, registrarVisita, type Entidad } from '../lib/store';

export const rutas = {
  equipo: (id: string) => `/equipo/${encodeURIComponent(id)}`,
  jugador: (id: string) => `/jugador/${encodeURIComponent(id)}`,
  club: (id: string) => `/club/${encodeURIComponent(id)}`,
  categoria: (id: string) => `/categoria/${encodeURIComponent(id)}`,
  partido: (id: string) => `/partido/${encodeURIComponent(id)}`,
};

function iniciales(nombre: string) {
  return nombre
    .replace(/^(club|asociaci[oó]n|centro|sociedad)\s+(atl[eé]tico|social|deportivo)?\s*/i, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-Z0-9]+$/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/** Escudo o foto. Si no hay imagen o falla, muestra iniciales. */
export function Avatar({ id, nombre, tipo = 'escudo', size = 36 }: {
  id?: string | null; nombre: string; tipo?: 'escudo' | 'jugador'; size?: number;
}) {
  const [falla, setFalla] = useState(false);
  const src = imageUrl(tipo, id);
  useEffect(() => setFalla(false), [src]);
  const style = { width: size, height: size, fontSize: size * 0.36 };
  if (!src || falla) {
    return <span className={`avatar avatar-fallback ${tipo}`} style={style} aria-hidden>{iniciales(nombre) || '·'}</span>;
  }
  return <img className={`avatar ${tipo}`} style={style} src={src} alt="" loading="lazy" onError={() => setFalla(true)} />;
}

export function Loading({ texto = 'Cargando…' }: { texto?: string }) {
  return <div className="estado"><span className="spinner" aria-hidden /> {texto}</div>;
}

export function ErrorBox({ error, reintentar }: { error: unknown; reintentar?: () => void }) {
  const msg = error instanceof Error ? error.message : 'Algo salió mal';
  return (
    <div className="estado error">
      <span>{msg}</span>
      {reintentar && <button className="btn" onClick={reintentar}>Reintentar</button>}
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <div className="estado vacio">{children}</div>;
}

/** Pestañas sincronizadas con ?tab= en la URL. */
export function useTab<T extends string>(tabs: readonly T[], porDefecto: T): [T, (t: T) => void] {
  const [sp, setSp] = useSearchParams();
  const actual = (sp.get('tab') as T) || porDefecto;
  const set = (t: T) => {
    const n = new URLSearchParams(sp);
    if (t === porDefecto) n.delete('tab');
    else n.set('tab', t);
    setSp(n, { replace: true });
  };
  return [tabs.includes(actual) ? actual : porDefecto, set];
}

/** Lee/escribe un parámetro de la URL (para fase, grupo, jornada…). */
export function useParam(nombre: string): [string | null, (v: string | null) => void] {
  const [sp, setSp] = useSearchParams();
  const set = (v: string | null) => {
    const n = new URLSearchParams(sp);
    if (v == null || v === '') n.delete(nombre);
    else n.set(nombre, v);
    setSp(n, { replace: true });
  };
  return [sp.get(nombre), set];
}

export function Tabs<T extends string>({ tabs, actual, onChange }: {
  tabs: readonly { id: T; label: string }[]; actual: T; onChange: (t: T) => void;
}) {
  return (
    <nav className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={t.id === actual} className={t.id === actual ? 'activa' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}

export function FavButton({ entidad }: { entidad: Entidad }) {
  useStore(); // re-render al cambiar
  const fav = esFavorito(entidad);
  return (
    <button className={`fav ${fav ? 'on' : ''}`} onClick={() => toggleFavorito(entidad)} aria-pressed={fav}
      title={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}>
      {fav ? '★' : '☆'} <span>{fav ? 'Siguiendo' : 'Seguir'}</span>
    </button>
  );
}

/** Cabecera de entidad: avatar, título, subtítulos (links) y botón seguir. Registra la visita. */
export function Cabecera({ entidad, titulo, children, tipoImg = 'escudo' }: {
  entidad: Entidad; titulo: string; children?: ReactNode; tipoImg?: 'escudo' | 'jugador';
}) {
  useEffect(() => {
    registrarVisita(entidad);
    document.title = `${titulo} · Básquet AR`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entidad.id, entidad.nombre]);
  return (
    <header className="cabecera">
      <Avatar id={entidad.img} nombre={titulo} tipo={tipoImg} size={64} />
      <div className="cabecera-texto">
        <h1>{titulo}</h1>
        {children && <div className="cabecera-sub">{children}</div>}
      </div>
      <FavButton entidad={entidad} />
    </header>
  );
}

export function Chip({ to, children }: { to?: string; children: ReactNode }) {
  return to ? <Link className="chip" to={to}>{children}</Link> : <span className="chip">{children}</span>;
}

export function Select({ label, value, onChange, opciones }: {
  label: string; value: string; onChange: (v: string) => void; opciones: { value: string; label: string }[];
}) {
  if (opciones.length <= 1) return null;
  return (
    <label className="select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
