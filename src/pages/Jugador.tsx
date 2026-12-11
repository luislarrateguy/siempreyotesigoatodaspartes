import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useJugador, useMediasJugador, usePartidosJugador, useTodosPartidosEquipo, useTodosPartidosEquipos } from '../api/hooks';
import type { JugadorPartido, Partido } from '../api/types';
import { ListaPartidos } from '../components/Partidos';
import { actividad, LineaJugador, UltimoYProximo } from '../components/Resumen';
import { Cabecera, Chip, ErrorBox, Loading, rutas, Tabs, useParam, useTab, Vacio } from '../components/ui';
import { num, nombrePersona, pct, separarPartidos, sufijoEquipo, titleCase, torneoCorto } from '../lib/format';

const TABS = [
  { id: 'partidos', label: 'Partidos' },
  { id: 'medias', label: 'Promedios' },
  { id: 'planilla', label: 'Planilla' },
] as const;
type Tab = (typeof TABS)[number]['id'];

// [etiqueta, campo jugador, campo media categoría]
const METRICAS: [string, string, string][] = [
  ['Puntos', 'PuntosMediaJugador', 'PuntosMedia'],
  ['Minutos', 'minutosMediaJugador', 'minutosMedia'],
  ['Rebotes', 'RebotesMediaJugador', 'RebotesMedia'],
  ['Reb. ofensivos', 'RebotesOfensivosMediaJugador', 'RebotesOfensivosMedia'],
  ['Asistencias', 'AsistenciasMediaJugador', 'AsistenciasMedia'],
  ['Recuperos', 'RecuperacionesMediaJugador', 'RecuperacionesMedia'],
  ['Pérdidas', 'PerdidasMediaJugador', 'PerdidasMedia'],
  ['Tapones', 'TaponesCometidoMediaJugador', 'TaponesCometidoMedia'],
  ['Triples', 'TirosTripleMediaJugador', 'TirosTripleMedia'],
  ['Tiros libres', 'TirosLibresMediaJugador', 'TirosLibresMedia'],
  ['Valoración', 'ValoracionMediaJugador', 'ValoracionMedia'],
];

/** Arma pares jugador/categoría: los conocidos primero y después cualquier "XMediaJugador" con su "XMedia". */
function paresMetricas(data: Record<string, number | string>): [string, string, string][] {
  const conocidos = METRICAS.filter(([, j, m]) => data[j] != null && data[m] != null);
  const usados = new Set(conocidos.map(([, j]) => j));
  const extra = Object.keys(data)
    .filter((k) => /MediaJugador$/.test(k) && !usados.has(k) && data[k.replace(/Jugador$/, '')] != null)
    .map((k): [string, string, string] => [
      k.replace(/MediaJugador$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()),
      k, k.replace(/Jugador$/, ''),
    ]);
  return [...conocidos, ...extra];
}

function Medias({ data }: { data: Record<string, number | string> }) {
  const filas = paresMetricas(data);
  if (!filas.length) return <Vacio>Sin promedios disponibles.</Vacio>;
  return (
    <div className="comparativa">
      <p className="muted leyenda"><span className="punto jugador" /> Jugador <span className="punto media" /> Promedio de la categoría</p>
      {filas.map(([label, j, m]) => {
        const vj = Number(data[j]) || 0;
        const vm = Number(data[m]) || 0;
        const max = Math.max(vj, vm, 0.1);
        return (
          <div className="barra-comp" key={label}>
            <span className="barra-label">{label}</span>
            <div className="barras">
              <div className="b jugador" style={{ width: `${(vj / max) * 100}%` }}><span>{num(vj)}</span></div>
              <div className="b media" style={{ width: `${(vm / max) * 100}%` }}><span>{num(vm)}</span></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function JugadorPage() {
  const { id = '' } = useParams();
  const det = useJugador(id);
  const [equipoP, setEquipo] = useParam('equipo');
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'partidos');
  const ids = (det.data?.equiposJugador?.length ? det.data.equiposJugador.map((x) => x.IdEquipo) : det.data ? [det.data.equipo.Id] : []);
  const rs = useTodosPartidosEquipos(ids);
  const cargandoEquipos = rs.some((r) => r.isLoading);
  const equiposInfo = ids.map((idE, i) => {
    const d = rs[i]?.data;
    const eq = d?.equipo;
    const suf = eq ? sufijoEquipo(eq.Nombre, eq.Club) : '';
    const etiqueta = eq ? `${titleCase(eq.Categoria)}${suf ? ` ${suf}` : ''} · ${torneoCorto(eq.Competicion)}` : '…';
    return { id: idE, equipo: eq, partidos: d?.partidos, etiqueta };
  });
  // Equipos del jugador, ordenados por actividad (torneo actual primero).
  const ordenados = equiposInfo
    .map((x, i) => ({ ...x, act: x.partidos ? actividad(x.partidos) : { ultima: 0, hayProximos: false }, i }))
    .sort((a, b) => Number(b.act.hayProximos) - Number(a.act.hayProximos) || b.act.ultima - a.act.ultima || a.i - b.i);
  const idEquipo = equipoP || (cargandoEquipos ? '' : ordenados[0]?.id) || '';
  const sel = ordenados.find((x) => x.id === idEquipo);
  const equipoElegido = idEquipo || undefined;
  const medias = useMediasJugador(tab === 'medias' && idEquipo ? det.data : undefined, equipoElegido);
  // Sus números por partido: se usan en el resumen, en Partidos y en Planilla.
  const susPartidos = usePartidosJugador(idEquipo ? det.data : undefined, equipoElegido);

  if (det.isLoading) return <Loading />;
  if (det.isError || !det.data) return <ErrorBox error={det.error} reintentar={() => det.refetch()} />;
  const { jugador: j, equipo: e } = det.data;
  const nombre = nombrePersona(j.Nombre);
  const nombreCorto = nombre.split(' ')[0];
  const porPartido = new Map((susPartidos.data ?? []).map((x) => [x.IdPartido, x]));
  const hayStats = porPartido.size > 0;
  const linea = (p: Partido) => <LineaJugador d={porPartido.get(p.IdPartido)} nombre={nombreCorto} sinDatos={hayStats} />;
  // Cifras del equipo elegido (no las generales del jugador, que pueden ser de otro torneo).
  const lista = susPartidos.data ?? [];
  const pj = lista.length;
  const pts = lista.reduce((a, x) => a + (Number(x.Puntos) || 0), 0);
  const mins = lista.reduce((a, x) => a + (parseInt(x.TiempoJuego ?? '', 10) || 0), 0);
  const reb = lista.reduce((a, x) => a + (Number(x.RebotesTotal) || 0), 0);


  return (
    <div>
      <Cabecera titulo={nombre} tipoImg="jugador"
        entidad={{ tipo: 'jugador', id, nombre: j.Nombre, sub: `${j.Club} · ${j.Categoria}`, img: j.Foto }}>
        {j.IdClub && <Chip to={rutas.club(j.IdClub)}>{titleCase(j.Club)}</Chip>}
        <Chip>{titleCase(sel?.equipo?.Categoria ?? j.Categoria)}</Chip>
      </Cabecera>

      {ordenados.length > 1 && (
        <div className="chips" aria-label="Equipos donde juega">
          {ordenados.map((x) => (
            <button key={x.id} className={x.id === idEquipo ? 'chip activa' : 'chip'} onClick={() => setEquipo(x.id)}>
              {x.etiqueta}
            </button>
          ))}
        </div>
      )}

      {!idEquipo ? <Loading texto="Buscando sus equipos…" /> : (
      <section className="destacado">
        <Link to={rutas.equipo(idEquipo)} className="destacado-cab">
          <span>Juega en <strong>{sel?.etiqueta ?? titleCase(e.Nombre)}</strong></span>
          <span className="flecha">›</span>
        </Link>
        <UltimoYProximo equipoId={idEquipo} extra={linea} />
      </section>
      )}

      {pj > 0 && (
        <div className="cifras">
          <div><strong>{pj}</strong><span>Partidos con estadísticas</span></div>
          <div><strong>{num(pts / pj)}</strong><span>Pts por partido</span></div>
          <div><strong>{num(mins / pj)}</strong><span>Min por partido</span></div>
          <div><strong>{num(reb / pj)}</strong><span>Reb por partido</span></div>
        </div>
      )}

      <Tabs tabs={TABS} actual={tab} onChange={setTab} />
      {tab === 'partidos' && idEquipo && <PartidosEquipo idEquipo={idEquipo} linea={linea} />}
      {tab === 'medias' && (medias.isLoading ? <Loading /> : medias.isError ? <Vacio>Sin promedios para esta categoría.</Vacio> : medias.data && <Medias data={medias.data} />)}
      {tab === 'planilla' && (susPartidos.isLoading ? <Loading /> : susPartidos.isError ? <Vacio>Sin estadísticas para esta categoría.</Vacio> : (
        susPartidos.data?.length ? <Planilla filas={susPartidos.data} /> : <Vacio>Esta categoría no carga estadísticas individuales.</Vacio>
      ))}
    </div>
  );
}

function PartidosEquipo({ idEquipo, linea }: { idEquipo: string; linea: (p: Partido) => ReactNode }) {
  const r = useTodosPartidosEquipo(idEquipo);
  if (r.isLoading) return <Loading texto="Buscando partidos…" />;
  if (r.isError || !r.data) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const { jugados, proximos, vivos } = separarPartidos(r.data.partidos);
  const nombre = r.data.equipo.Nombre;
  if (!jugados.length && !proximos.length && !vivos.length) return <Vacio>No hay partidos cargados.</Vacio>;
  return (
    <>
      {[...vivos, ...proximos].length > 0 && <><h2>Próximos</h2><ListaPartidos partidos={[...vivos, ...proximos]} equipo={nombre} /></>}
      {jugados.length > 0 && <><h2>Jugados</h2><ListaPartidos partidos={jugados} equipo={nombre} orden="desc" extra={linea} /></>}
    </>
  );
}

function Planilla({ filas }: { filas: JugadorPartido[] }) {
  return (
    <div className="tabla-scroll">
      <table className="tabla">
        <thead>
          <tr><th className="izq">Rival</th><th>Min</th><th>Pts</th><th>Reb</th><th>Ast</th><th>Rec</th><th title="Tiros de campo">TC</th><th>3P</th><th>TL</th><th>Val</th><th>+/-</th></tr>
        </thead>
        <tbody>
          {[...filas].reverse().map((p) => (
            <tr key={p.IdPartido}>
              <td className="izq">
                <Link to={rutas.partido(p.IdPartido)}>
                  <small className="muted block">{p.FechaPartido} · {p.Local ? 'Local' : 'Visitante'}</small>
                  {titleCase(p.NombreEquipoRival)}
                </Link>
              </td>
              <td>{p.TiempoJuego?.split(':')[0]}</td>
              <td><strong>{p.Puntos}</strong></td>
              <td>{p.RebotesTotal}</td>
              <td>{p.Asistencia}</td>
              <td>{p.Recuperaciones}</td>
              <td title={pct(p.TirosCampoAnotados, p.TirosCampoTotales)}>{p.TirosCampoAnotados}/{p.TirosCampoTotales}</td>
              <td>{p.TirosTripleAnotados}/{p.TirosTripleTotales}</td>
              <td>{p.TirosLibresAnotados}/{p.TirosLibresTotales}</td>
              <td>{p.Valoracion}</td>
              <td>{p.MasMenos > 0 ? '+' : ''}{p.MasMenos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
