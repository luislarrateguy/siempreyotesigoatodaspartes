import { Link, useParams } from 'react-router-dom';
import { useEquipo, useFasesEquipo, usePlantel, useTodosPartidosEquipo } from '../api/hooks';
import { useSeleccionFase } from '../components/Fases';
import { ListaPartidos } from '../components/Partidos';
import { UltimoYProximo } from '../components/Resumen';
import { TablaPosiciones } from '../components/Tablas';
import { Avatar, Cabecera, Chip, ErrorBox, Loading, rutas, Tabs, useTab, Vacio } from '../components/ui';
import { num, nombrePersona, recordDe, separarPartidos, titleCase } from '../lib/format';

const TABS = [
  { id: 'partidos', label: 'Partidos' },
  { id: 'plantel', label: 'Jugadores' },
  { id: 'tabla', label: 'Posiciones' },
] as const;
type Tab = (typeof TABS)[number]['id'];

function Plantel({ id }: { id: string }) {
  const r = usePlantel(id);
  if (r.isLoading) return <Loading />;
  if (r.isError) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const js = [...(r.data ?? [])].sort((a, b) => b.PuntosPorPartido - a.PuntosPorPartido || a.Nombre.localeCompare(b.Nombre));
  if (!js.length) return <Vacio>Sin plantel cargado.</Vacio>;
  const conStats = js.some((j) => j.PuntosPorPartido > 0 || j.MinutosPorPartido > 0);
  return (
    <div className="tabla-scroll">
      <table className="tabla">
        <thead><tr><th className="izq">Jugador</th><th>PJ</th>{conStats && <><th title="Minutos por partido">Min</th><th title="Puntos por partido">Pts</th></>}</tr></thead>
        <tbody>
          {js.map((j) => (
            <tr key={j.Id}>
              <td className="izq">
                <Link to={rutas.jugador(j.Id)} className="celda-equipo">
                  <Avatar id={j.Foto} nombre={nombrePersona(j.Nombre)} tipo="jugador" size={26} />{nombrePersona(j.Nombre)}
                </Link>
              </td>
              <td>{j.PartidosJugados}</td>
              {conStats && <><td>{num(j.MinutosPorPartido)}</td><td><strong>{num(j.PuntosPorPartido)}</strong></td></>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Partidos({ id }: { id: string }) {
  const r = useTodosPartidosEquipo(id);
  if (r.isLoading) return <Loading texto="Buscando partidos…" />;
  if (r.isError || !r.data) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const { jugados, vivos, proximos, sinResultado } = separarPartidos(r.data.partidos);
  const nombre = r.data.equipo.Nombre;
  if (!jugados.length && !proximos.length && !vivos.length && !sinResultado.length) return <Vacio>No hay partidos cargados.</Vacio>;
  return (
    <>
      {vivos.length > 0 && <><h2>En vivo</h2><ListaPartidos partidos={vivos} equipo={nombre} agrupar="ninguno" /></>}
      {proximos.length > 0 && <><h2>Próximos</h2><ListaPartidos partidos={proximos} equipo={nombre} /></>}
      {jugados.length > 0 && <><h2>Jugados</h2><ListaPartidos partidos={jugados} equipo={nombre} orden="desc" /></>}
      {sinResultado.length > 0 && <><h2 className="muted">Sin resultado cargado</h2><ListaPartidos partidos={sinResultado} equipo={nombre} orden="desc" /></>}
    </>
  );
}

function Posiciones({ id, nombre }: { id: string; nombre: string }) {
  const fases = useFasesEquipo(id);
  const { fase, grupo, selectores } = useSeleccionFase(fases.data);
  if (fases.isLoading) return <Loading />;
  if (!fase) return <Vacio>Sin tabla de posiciones.</Vacio>;
  return (
    <>
      {selectores}
      <TablaPosiciones grupo={grupo?.IdGrupo} tipo={fase.TipoFase} resaltar={[id, nombre]} />
    </>
  );
}

export function EquipoPage() {
  const { id = '' } = useParams();
  const eq = useEquipo(id);
  const todos = useTodosPartidosEquipo(id);
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'partidos');

  if (eq.isLoading) return <Loading />;
  if (eq.isError || !eq.data) return <ErrorBox error={eq.error} reintentar={() => eq.refetch()} />;
  const e = eq.data;
  const rec = todos.data ? recordDe(todos.data.partidos, e.Nombre) : null;
  const g = e.PartidosJugados ? e.PartidosGanados : rec?.g ?? 0;
  const p = e.PartidosJugados ? e.PartidosPerdidos : rec?.p ?? 0;

  return (
    <div>
      <Cabecera titulo={titleCase(e.Nombre)}
        entidad={{ tipo: 'equipo', id, nombre: e.Nombre, sub: `${e.Categoria ?? ''} · ${e.Club}`, img: e.Escudo }}>
        {e.IdClub && <Chip to={rutas.club(e.IdClub)}>{titleCase(e.Club)}</Chip>}
        <Chip>{titleCase(e.Categoria)}</Chip>
        {e.IdCategoriaCompeticion
          ? <Chip to={rutas.categoria(e.IdCategoriaCompeticion)}>{titleCase(e.Competicion)}</Chip>
          : <Chip>{titleCase(e.Competicion)}</Chip>}
      </Cabecera>

      {g + p > 0 && (
        <div className="cifras">
          <div><strong>{g}-{p}</strong><span>Ganados-Perdidos</span></div>
          {e.MediaPuntos > 0 && <div><strong>{num(e.MediaPuntos)}</strong><span>Pts a favor</span></div>}
          {e.MediaPuntosEncajados > 0 && <div><strong>{num(e.MediaPuntosEncajados)}</strong><span>Pts en contra</span></div>}
        </div>
      )}

      <section className="destacado"><UltimoYProximo equipoId={id} /></section>

      <Tabs tabs={TABS} actual={tab} onChange={setTab} />
      {tab === 'partidos' && <Partidos id={id} />}
      {tab === 'plantel' && <Plantel id={id} />}
      {tab === 'tabla' && <Posiciones id={id} nombre={e.Nombre} />}
    </div>
  );
}
