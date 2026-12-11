import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useBusqueda, type TipoBusqueda } from '../api/hooks';
import type { Categoria, Club, Equipo, Jugador, Partido } from '../api/types';
import { FilaPartido } from '../components/Partidos';
import { Avatar, ErrorBox, Loading, rutas, Vacio } from '../components/ui';
import { nombrePersona, titleCase } from '../lib/format';

const TIPOS: { id: TipoBusqueda; label: string }[] = [
  { id: 'jugadores', label: 'Jugadores' },
  { id: 'clubes', label: 'Clubes' },
  { id: 'equipos', label: 'Equipos' },
  { id: 'categorias', label: 'Categorías' },
  { id: 'partidos', label: 'Partidos' },
];

function ItemEquipo({ e }: { e: Equipo }) {
  return (
    <Link to={rutas.equipo(e.Id)} className="item">
      <Avatar id={e.Escudo} nombre={e.Nombre} />
      <div className="item-texto">
        <strong>{titleCase(e.Nombre)}</strong>
        <small>{titleCase(e.Categoria)} · {titleCase(e.Competicion)}</small>
        <small className="muted">{titleCase(e.Delegacion)}</small>
      </div>
    </Link>
  );
}
function ItemJugador({ j }: { j: Jugador & { categorias?: string[] } }) {
  return (
    <Link to={rutas.jugador(j.Id)} className="item">
      <Avatar id={j.Foto} nombre={nombrePersona(j.Nombre)} tipo="jugador" />
      <div className="item-texto">
        <strong>{nombrePersona(j.Nombre)}</strong>
        <small>{titleCase(j.Club)} · {(j.categorias ?? [j.Categoria]).map(titleCase).join(', ')}</small>
        <small className="muted">{titleCase(j.Delegacion)}</small>
      </div>
    </Link>
  );
}
function ItemClub({ c }: { c: Club }) {
  return (
    <Link to={rutas.club(c.Id)} className="item">
      <Avatar id={c.Escudo} nombre={c.NombreClub} />
      <div className="item-texto">
        <strong>{titleCase(c.NombreClub)}</strong>
        <small>{titleCase(c.NombreDelegacion)}</small>
      </div>
    </Link>
  );
}
function ItemCategoria({ c }: { c: Categoria }) {
  return (
    <Link to={rutas.categoria(c.Id)} className="item">
      <Avatar nombre={c.NombreCategoria} />
      <div className="item-texto">
        <strong>{titleCase(c.NombreCategoria)}</strong>
        <small>{titleCase(c.NombreCompeticion)} · {titleCase(c.NombreDelegacion)}</small>
      </div>
    </Link>
  );
}

/** El mismo chico aparece una vez por categoría en la que está fichado: lo mostramos una sola vez. */
function unirJugadores(js: Jugador[]): (Jugador & { categorias: string[] })[] {
  const m = new Map<string, Jugador & { categorias: string[] }>();
  for (const j of js) {
    const k = `${j.Nombre}|${j.Club}`.toUpperCase();
    const ya = m.get(k);
    if (ya) { if (!ya.categorias.includes(j.Categoria)) ya.categorias.push(j.Categoria); }
    else m.set(k, { ...j, categorias: [j.Categoria] });
  }
  return [...m.values()];
}

function preparar(tipo: TipoBusqueda, items: any[]) {
  return tipo === 'jugadores' ? unirJugadores(items) : items;
}

function render(tipo: TipoBusqueda, x: any) {
  switch (tipo) {
    case 'equipos': return <ItemEquipo key={x.Id} e={x} />;
    case 'jugadores': return <ItemJugador key={x.Id} j={x} />;
    case 'clubes': return <ItemClub key={x.Id} c={x} />;
    case 'categorias': return <ItemCategoria key={x.Id} c={x} />;
    case 'partidos': return <FilaPartido key={x.IdPartido} p={x as Partido} mostrarCategoria />;
  }
}

/** Sección de resumen: primeros 4 resultados de un tipo. */
function Resumen({ tipo, label, q, verTodo }: { tipo: TipoBusqueda; label: string; q: string; verTodo: () => void }) {
  const r = useBusqueda<any>(tipo, q);
  const items = preparar(tipo, r.data?.items ?? []);
  if (r.isLoading) return <section><h2>{label}</h2><Loading /></section>;
  if (!items.length) return null;
  return (
    <section>
      <h2>{label} {items.length > 4 && <button className="link" onClick={verTodo}>Ver {(r.data?.items.length ?? 0) >= (r.data?.max ?? 20) ? 'más' : `los ${items.length}`}</button>}</h2>
      <div className={tipo === 'partidos' ? 'lista-partidos' : 'lista'}>{items.slice(0, 4).map((x) => render(tipo, x))}</div>
    </section>
  );
}

/** Lista completa paginada de un tipo. */
function Completo({ tipo, q }: { tipo: TipoBusqueda; q: string }) {
  const [skip, setSkip] = useState(0);
  const [acum, setAcum] = useState<any[]>([]);
  const r = useBusqueda<any>(tipo, q, skip);
  useEffect(() => { setSkip(0); setAcum([]); }, [tipo, q]);
  useEffect(() => {
    if (r.data && !r.isPlaceholderData) setAcum((a) => (skip === 0 ? r.data!.items : [...a, ...r.data!.items]));
  }, [r.data, r.isPlaceholderData, skip]);

  if (r.isError) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  if (r.isLoading && !acum.length) return <Loading />;
  if (!acum.length) return <Vacio>Sin resultados para “{q}”.</Vacio>;
  const hayMas = (r.data?.items.length ?? 0) >= (r.data?.max ?? 20);
  return (
    <>
      <div className={tipo === 'partidos' ? 'lista-partidos' : 'lista'}>{preparar(tipo, acum).map((x) => render(tipo, x))}</div>
      {hayMas && (
        <button className="btn ancho" disabled={r.isFetching} onClick={() => setSkip(skip + (r.data?.max ?? 20))}>
          {r.isFetching ? 'Cargando…' : 'Cargar más'}
        </button>
      )}
    </>
  );
}

export function Buscar() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const tipo = sp.get('tipo') as TipoBusqueda | null;
  const setTipo = (t: TipoBusqueda | null) => {
    const n = new URLSearchParams(sp);
    if (t) n.set('tipo', t); else n.delete('tipo');
    setSp(n);
  };
  useEffect(() => { document.title = `“${q}” · Básquet AR`; }, [q]);

  if (q.trim().length < 3) return <Vacio>Escribí al menos 3 letras.</Vacio>;

  return (
    <div>
      <h1 className="titulo-busqueda">Resultados para “{q}”</h1>
      <nav className="chips">
        <button className={!tipo ? 'chip activa' : 'chip'} onClick={() => setTipo(null)}>Todo</button>
        {TIPOS.map((t) => (
          <button key={t.id} className={tipo === t.id ? 'chip activa' : 'chip'} onClick={() => setTipo(t.id)}>{t.label}</button>
        ))}
      </nav>
      {tipo ? <Completo tipo={tipo} q={q} /> : (
        <SinResultadosWrapper q={q}>
          {TIPOS.map((t) => <Resumen key={t.id} tipo={t.id} label={t.label} q={q} verTodo={() => setTipo(t.id)} />)}
        </SinResultadosWrapper>
      )}
    </div>
  );
}

/** Muestra "sin resultados" si ninguna búsqueda trajo nada. */
function SinResultadosWrapper({ q, children }: { q: string; children: React.ReactNode }) {
  const rs = TIPOS.map((t) => useBusqueda<any>(t.id, q)); // eslint-disable-line react-hooks/rules-of-hooks
  const listo = rs.every((r) => !r.isLoading);
  const vacio = listo && rs.every((r) => !r.data?.items.length);
  const error = rs.find((r) => r.isError);
  if (vacio) return error ? <ErrorBox error={error.error} reintentar={() => rs.forEach((r) => r.refetch())} /> : (
    <Vacio>Sin resultados para “{q}”. Probá solo con el apellido o con una parte del nombre del club.</Vacio>
  );
  return <>{children}</>;
}
