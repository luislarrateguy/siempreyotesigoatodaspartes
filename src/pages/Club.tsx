import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useClubEquipos, useTodosPartidosEquipo, useTodosPartidosEquipos } from '../api/hooks';
import type { Equipo, Partido } from '../api/types';
import { FilaPartido, ListaPartidos } from '../components/Partidos';
import { actividad, cuando, TarjetaEquipo } from '../components/Resumen';
import { Cabecera, Chip, ErrorBox, Loading, rutas, Tabs, useTab, Vacio } from '../components/ui';
import { fechaPartido, separarPartidos, sufijoEquipo, titleCase, torneoCorto } from '../lib/format';

const TABS = [
  { id: 'categorias', label: 'Por categoría' },
  { id: 'agenda', label: 'Agenda del club' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const DIAS_INACTIVO = 45;

/** Orden aproximado de categorías formativas a mayores. */
function rangoCategoria(c: string): number {
  const s = c.toUpperCase();
  const orden = ['ESCUELITA', 'PRE MINI', 'PREMINI', 'MINI', 'U11', 'U12', 'INFANTIL', 'U13', 'U14', 'CADETE', 'U15', 'U16', 'JUVENIL', 'U17', 'U18', 'U19', 'U21', 'U23', 'PRIMERA', 'MAYOR', 'SUPERIOR', 'LIGA', 'VETERANO', 'MAXI'];
  const i = orden.findIndex((k) => s.includes(k));
  return i === -1 ? 50 : i;
}

/** Tarjeta de equipo; si el torneo ya terminó hace rato se muestra como una fila plegada. */
function EquipoDeClub({ e, club }: { e: Equipo; club: string }) {
  const r = useTodosPartidosEquipo(e.Id);
  const suf = sufijoEquipo(e.Nombre, club);
  const titulo = `${titleCase(e.Categoria)}${suf ? ` ${suf}` : ''}`;
  const act = r.data ? actividad(r.data.partidos) : null;
  const inactivo = act && !act.hayProximos && Date.now() - act.ultima > DIAS_INACTIVO * 86400_000;
  if (inactivo) {
    return (
      <Link to={rutas.equipo(e.Id)} className="item compacto">
        <div className="item-texto">
          <strong>{titulo} · {torneoCorto(e.Competicion)}</strong>
          <small>{act!.ultima ? `Terminado · último partido ${cuando(act!.ultima)}` : 'Sin partidos'}</small>
        </div>
        <span className="flecha">›</span>
      </Link>
    );
  }
  return <TarjetaEquipo id={e.Id} titulo={titulo} subtitulo={torneoCorto(e.Competicion)} img={e.Escudo} />;
}

function PorCategoria({ equipos, club }: { equipos: Equipo[]; club: string }) {
  const grupos = new Map<string, Equipo[]>();
  for (const e of equipos) {
    const k = (e.Categoria ?? 'Otros').trim().toUpperCase();
    grupos.set(k, [...(grupos.get(k) ?? []), e]);
  }
  const cats = [...grupos].sort(([a], [b]) => rangoCategoria(a) - rangoCategoria(b) || a.localeCompare(b));
  const [abierta, setAbierta] = useState<string | null>(cats.length === 1 ? cats[0][0] : null);

  return (
    <div className="categorias-club">
      <p className="muted chico">Elegí la categoría en la que juega tu hijo o hija.</p>
      {cats.map(([cat, es]) => {
        const open = abierta === cat;
        // Torneo más nuevo primero (Clausura antes que Apertura, etc.)
        const orden = [...es].sort((a, b) => b.Competicion.localeCompare(a.Competicion) || a.Nombre.localeCompare(b.Nombre));
        return (
          <section key={cat} className={`categoria-club ${open ? 'abierta' : ''}`}>
            <button className="categoria-club-cab" onClick={() => setAbierta(open ? null : cat)} aria-expanded={open}>
              <strong>{titleCase(cat)}</strong>
              <span className="muted">{es.length} {es.length === 1 ? 'equipo' : 'equipos'}</span>
              <span className="flecha">{open ? '▾' : '▸'}</span>
            </button>
            {open && <div className="grilla">{orden.map((e) => <EquipoDeClub key={e.Id} e={e} club={club} />)}</div>}
          </section>
        );
      })}
    </div>
  );
}

/** Todos los partidos del club: los de hoy/próximos días y los últimos resultados. */
function Agenda({ equipos }: { equipos: Equipo[] }) {
  const rs = useTodosPartidosEquipos(equipos.map((e) => e.Id));
  const cargando = rs.filter((r) => r.isLoading).length;
  const todos = new Map<string, Partido>();
  for (const r of rs) for (const p of r.data?.partidos ?? []) todos.set(p.IdPartido, p);
  const { jugados, proximos, vivos } = separarPartidos([...todos.values()]);
  const limite = Date.now() - 10 * 86400_000;
  const recientes = jugados.filter((p) => (fechaPartido(p)?.getTime() ?? 0) >= limite);
  const ultimos = recientes.length ? recientes : jugados.slice(0, 8);

  return (
    <div>
      {cargando > 0 && <Loading texto={`Buscando partidos de ${equipos.length} equipos… (${equipos.length - cargando}/${equipos.length})`} />}
      {vivos.length > 0 && <><h2>En vivo</h2><div className="lista-partidos">{vivos.map((p) => <FilaPartido key={p.IdPartido} p={p} mostrarCategoria />)}</div></>}
      {proximos.length > 0 && <><h2>Próximos partidos</h2><ListaPartidos partidos={proximos.slice(0, 20)} mostrarCategoria /></>}
      {ultimos.length > 0 && <><h2>{recientes.length ? 'Resultados de los últimos días' : 'Últimos resultados'}</h2><ListaPartidos partidos={ultimos} mostrarCategoria orden="desc" /></>}
      {!cargando && !todos.size && <Vacio>No hay partidos cargados para este club.</Vacio>}
    </div>
  );
}

export function ClubPage() {
  const { id = '' } = useParams();
  const r = useClubEquipos(id);
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'categorias');

  if (r.isLoading) return <Loading />;
  if (r.isError || !r.data) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const c = r.data;
  const equipos = c.equipos ?? [];

  return (
    <div>
      <Cabecera titulo={titleCase(c.NombreClub)} entidad={{ tipo: 'club', id, nombre: c.NombreClub, sub: c.NombreDelegacion, img: c.Escudo }}>
        <Chip>{titleCase(c.NombreDelegacion)}</Chip>
      </Cabecera>
      <Tabs tabs={TABS} actual={tab} onChange={setTab} />
      {!equipos.length ? <Vacio>Este club no tiene equipos cargados.</Vacio> : (
        <>
          {tab === 'categorias' && <PorCategoria equipos={equipos} club={c.NombreClub} />}
          {tab === 'agenda' && <Agenda equipos={equipos} />}
        </>
      )}
    </div>
  );
}
