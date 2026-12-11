import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { enJuego, useBoxScore, useComparativa, useMapaTiro, usePartido } from '../api/hooks';
import type { Accion, CabeceraPartido, EstadisticaEquipoPartido, LineaBox, Partido, Tiro } from '../api/types';
import { ErrorBox, Loading, rutas, Tabs, useTab, Vacio } from '../components/ui';
import { diaCorto, estadoPartido, fechaPartido, hora, nombrePersona, pct, titleCase } from '../lib/format';

const TABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'box', label: 'Estadísticas' },
  { id: 'jugadas', label: 'Jugadas' },
  { id: 'tiros', label: 'Tiros' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const ACCIONES: Record<string, string> = {
  'CANASTA-1P': 'Tiro libre convertido', 'CANASTA-2P': 'Doble', 'CANASTA-3P': 'Triple',
  'TIRO1-FALLADO': 'Tiro libre errado', 'TIRO2-FALLADO': 'Doble errado', 'TIRO3-FALLADO': 'Triple errado',
  'REBOTE-OFENSIVO': 'Rebote ofensivo', 'REBOTE-DEFENSIVO': 'Rebote defensivo', ASISTENCIA: 'Asistencia',
  RECUPERACION: 'Recupero', PERDIDA: 'Pérdida', 'TAPON-COMETIDO': 'Tapón', 'TAPON-RECIBIDO': 'Tapón recibido',
  'FALTA-COMETIDA': 'Falta', 'FALTA-RECIBIDA': 'Falta recibida', TANTIDEPORTIVA: 'Falta antideportiva',
  TECNICA: 'Técnica', DESCALIFICANTE: 'Descalificante',
  'CAMBIO-JUGADOR-ENTRA': 'Entra', 'CAMBIO-JUGADOR-SALE': 'Sale', 'TIEMPO-MUERTO-SOLICITADO': 'Tiempo muerto',
  'INICIO-PARTIDO': 'Inicio del partido', 'FINAL-PARTIDO': 'Final del partido',
  'INICIO-PERIODO': 'Inicio del período', 'FINAL-PERIODO': 'Fin del período',
};
const OCULTAR = new Set(['FALTA-RECIBIDA', 'TAPON-RECIBIDO', '1-TIRO-LIBRE', '2-TIROS-LIBRES', '3-TIROS-LIBRES',
  'FLECHA-ALTERNANCIA-LOCAL', 'FLECHA-ALTERNANCIA-VISITANTE', 'FLECHA-ALTERNANCIA-IZQUIERDA', 'FLECHA-ALTERNANCIA-DERECHA']);

function periodoNombre(n: number, total = 4) {
  return n <= total ? `${n}C` : `OT${n - total > 1 ? n - total : ''}`;
}

function Marcador({ p }: { p: CabeceraPartido }) {
  const vivo = enJuego(p.estado_partido);
  const gl = p.tanteo_local > p.tanteo_visitante;
  const gv = p.tanteo_visitante > p.tanteo_local;
  const per = p.periodos ?? [];
  return (
    <header className="marcador">
      <div className="marcador-estado">{vivo ? <span className="badge vivo">EN VIVO</span> : titleCase(p.estado_partido)}</div>
      <div className="marcador-fila">
        <div className={`marcador-equipo ${gl ? 'ganador' : ''}`}>
          <span className="color" style={{ background: p.color_local || 'var(--acento)' }} />
          {p.IdClubLocalEncriptado ? <Link to={rutas.club(p.IdClubLocalEncriptado)}>{titleCase(p.local)}</Link> : titleCase(p.local)}
        </div>
        <div className="marcador-tanteo"><span className={gl ? 'ganador' : ''}>{p.tanteo_local}</span><span className="guion">–</span><span className={gv ? 'ganador' : ''}>{p.tanteo_visitante}</span></div>
        <div className={`marcador-equipo der ${gv ? 'ganador' : ''}`}>
          {p.IdClubVisitanteEncriptado ? <Link to={rutas.club(p.IdClubVisitanteEncriptado)}>{titleCase(p.visitante)}</Link> : titleCase(p.visitante)}
          <span className="color" style={{ background: p.color_visitante || 'var(--texto-2)' }} />
        </div>
      </div>
      {per.length > 0 && (
        <table className="cuartos">
          <thead><tr><th />{per.map((x) => <th key={x.periodo}>{periodoNombre(x.periodo, p.numperiodos || 4)}</th>)}</tr></thead>
          <tbody>
            <tr><th>{titleCase(p.local).slice(0, 14)}</th>{per.map((x) => <td key={x.periodo} className={x.tanteo_periodo_local > x.tanteo_periodo_visitante ? 'ganador' : ''}>{x.tanteo_periodo_local}</td>)}</tr>
            <tr><th>{titleCase(p.visitante).slice(0, 14)}</th>{per.map((x) => <td key={x.periodo} className={x.tanteo_periodo_visitante > x.tanteo_periodo_local ? 'ganador' : ''}>{x.tanteo_periodo_visitante}</td>)}</tr>
          </tbody>
        </table>
      )}
    </header>
  );
}

// ---------- Resumen: comparación de equipos + evolución del marcador ----------
function BarraEquipos({ label, l, v, fmt }: { label: string; l: number; v: number; fmt?: (x: number) => string }) {
  const t = l + v || 1;
  const f = fmt ?? String;
  return (
    <div className="versus">
      <span className={l > v ? 'fuerte' : ''}>{f(l)}</span>
      <div className="versus-centro">
        <small>{label}</small>
        <div className="versus-barra"><div className="l" style={{ width: `${(l / t) * 100}%` }} /><div className="v" style={{ width: `${(v / t) * 100}%` }} /></div>
      </div>
      <span className={v > l ? 'fuerte' : ''}>{f(v)}</span>
    </div>
  );
}

function ComparacionEquipos({ l, v }: { l: EstadisticaEquipoPartido; v: EstadisticaEquipoPartido }) {
  const tiro = (a: number, b: number) => `${a}/${b} (${pct(a, b)})`;
  return (
    <section className="panel">
      <h3>Equipos</h3>
      <div className="versus"><span className="muted">{tiro(l.canastatirodecampo, l.tirosdecampo)}</span><div className="versus-centro"><small>Tiros de campo</small></div><span className="muted">{tiro(v.canastatirodecampo, v.tirosdecampo)}</span></div>
      <BarraEquipos label="Dobles convertidos" l={l.canasta2p} v={v.canasta2p} />
      <BarraEquipos label="Triples convertidos" l={l.canasta3p} v={v.canasta3p} />
      <BarraEquipos label="Tiros libres convertidos" l={l.canasta1p} v={v.canasta1p} />
      <BarraEquipos label="Rebotes" l={l.rebotes} v={v.rebotes} />
      <BarraEquipos label="Asistencias" l={l.asistencias} v={v.asistencias} />
      <BarraEquipos label="Recuperos" l={l.recuperaciones} v={v.recuperaciones} />
      <BarraEquipos label="Pérdidas" l={l.perdidas} v={v.perdidas} />
      <BarraEquipos label="Faltas" l={l.faltascometidas} v={v.faltascometidas} />
    </section>
  );
}

function GraficoMarcador({ minutos, local, visit }: { minutos: number[]; local: number[]; visit: number[] }) {
  const n = Math.min(minutos.length, local.length, visit.length);
  if (n < 2) return null;
  const W = 600, H = 180, pad = 4;
  const diffs = Array.from({ length: n }, (_, i) => (local[i] ?? 0) - (visit[i] ?? 0));
  const max = Math.max(5, ...diffs.map(Math.abs));
  const x = (i: number) => pad + (i / (n - 1)) * (W - 2 * pad);
  const y = (d: number) => H / 2 - (d / max) * (H / 2 - pad);
  const linea = diffs.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d).toFixed(1)}`).join(' ');
  const area = `${linea} L${x(n - 1)},${H / 2} L${x(0)},${H / 2} Z`;
  const cortes = [10, 20, 30].filter((m) => m < n);
  return (
    <section className="panel">
      <h3>Diferencia en el marcador</h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="grafico" role="img" aria-label="Diferencia de puntos minuto a minuto">
        <defs>
          <clipPath id="arriba"><rect x="0" y="0" width={W} height={H / 2} /></clipPath>
          <clipPath id="abajo"><rect x="0" y={H / 2} width={W} height={H / 2} /></clipPath>
        </defs>
        {cortes.map((m) => <line key={m} x1={x(m)} x2={x(m)} y1={0} y2={H} className="corte" />)}
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} className="cero" />
        <path d={area} className="area-l" clipPath="url(#arriba)" />
        <path d={area} className="area-v" clipPath="url(#abajo)" />
        <path d={linea} className="linea" />
        <text x={6} y={14} className="eje">+{max}</text>
        <text x={6} y={H - 6} className="eje">−{max}</text>
      </svg>
      <p className="muted leyenda"><span className="punto local" /> arriba: ventaja local · <span className="punto visit" /> abajo: ventaja visitante</p>
    </section>
  );
}

function Resumen({ id, vivo }: { id: string; vivo: boolean }) {
  const mapa = useMapaTiro(id, true, vivo);
  const comp = useComparativa(id, true, vivo);
  const m = mapa.data?.mapadetiro;
  const c = comp.data?.comparativa;
  if (mapa.isLoading && comp.isLoading) return <Loading />;
  if (!m && !c) return <Vacio>Todavía no hay estadísticas para este partido.</Vacio>;
  return (
    <div className="resumen">
      {c && <GraficoMarcador minutos={c.minutos ?? []} local={c.EstadisticasEquipoLocal?.marcador_minuto ?? []} visit={c.EstadisticasEquipoVisitante?.marcador_minuto ?? []} />}
      {m?.estadiscasequipolocal && m.estadiscasequipovisitante && <ComparacionEquipos l={m.estadiscasequipolocal} v={m.estadiscasequipovisitante} />}
    </div>
  );
}

// ---------- Box score ----------
function TablaBox({ titulo, entrenador, lineas }: { titulo: string; entrenador?: string; lineas: LineaBox[] }) {
  const [orden, setOrden] = useState<keyof LineaBox | null>(null);
  const filas = orden ? [...lineas].sort((a, b) => Number(b[orden]) - Number(a[orden])) : lineas;
  const th = (k: keyof LineaBox, label: string, title?: string) => (
    <th title={title} className={orden === k ? 'ordenada' : ''} onClick={() => setOrden(orden === k ? null : k)}>{label}</th>
  );
  const tot = lineas.reduce((acc, l) => {
    for (const k of ['puntos', 'rebotes', 'asistencias', 'recuperaciones', 'perdidas', 'taponescometidos', 'faltascometidas', 'valoracion',
      'canasta2p', 'tiro2p', 'canasta3p', 'tiro3p', 'canasta1p', 'tiro1p'] as const) acc[k] = (acc[k] ?? 0) + (l[k] ?? 0);
    return acc;
  }, {} as Record<string, number>);
  return (
    <section className="panel">
      <h3>{titleCase(titulo)} {entrenador && <small className="muted">DT: {nombrePersona(entrenador)}</small>}</h3>
      <div className="tabla-scroll">
        <table className="tabla box">
          <thead>
            <tr>
              <th className="izq">Jugador</th>
              {th('tiempo_jugado', 'Min')}{th('puntos', 'Pts')}{th('canasta2p', '2P')}{th('canasta3p', '3P')}{th('canasta1p', 'TL')}
              {th('rebotes', 'Reb')}{th('asistencias', 'Ast')}{th('recuperaciones', 'Rec')}{th('perdidas', 'Pér')}
              {th('taponescometidos', 'Tap')}{th('faltascometidas', 'F')}{th('valoracion', 'Val')}{th('masMenos', '+/-')}
            </tr>
          </thead>
          <tbody>
            {filas.map((l) => (
              <tr key={l.componente_id + l.dorsal} className={l.quintetotitular ? 'titular' : ''}>
                <td className="izq"><span className="dorsal">{l.dorsal}</span>{nombrePersona(l.nombre)}{l.capitan && <small className="muted"> (C)</small>}</td>
                <td>{l.tiempo_jugado?.split(':')[0]}</td>
                <td><strong>{l.puntos}</strong></td>
                <td>{l.canasta2p}/{l.tiro2p}</td>
                <td>{l.canasta3p}/{l.tiro3p}</td>
                <td>{l.canasta1p}/{l.tiro1p}</td>
                <td title={`${l.reboteofensivo} of + ${l.rebotedefensivo} def`}>{l.rebotes}</td>
                <td>{l.asistencias}</td><td>{l.recuperaciones}</td><td>{l.perdidas}</td>
                <td>{l.taponescometidos}</td><td>{l.faltascometidas}</td>
                <td>{l.valoracion}</td><td>{l.masMenos > 0 ? '+' : ''}{l.masMenos}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="izq">Total</td><td />
              <td><strong>{tot.puntos}</strong></td>
              <td>{tot.canasta2p}/{tot.tiro2p}</td><td>{tot.canasta3p}/{tot.tiro3p}</td><td>{tot.canasta1p}/{tot.tiro1p}</td>
              <td>{tot.rebotes}</td><td>{tot.asistencias}</td><td>{tot.recuperaciones}</td><td>{tot.perdidas}</td>
              <td>{tot.taponescometidos}</td><td>{tot.faltascometidas}</td><td>{tot.valoracion}</td><td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function Box({ id, vivo }: { id: string; vivo: boolean }) {
  const r = useBoxScore(id, true, vivo);
  if (r.isLoading) return <Loading />;
  if (r.isError) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const e = r.data?.estadisticas;
  if (!e || (!e.estadisticasequipolocal?.length && !e.estadisticasequipovisitante?.length)) return <Vacio>Todavía no hay estadísticas.</Vacio>;
  return (
    <>
      <p className="muted leyenda">Titulares en negrita. Tocá una columna para ordenar.</p>
      <TablaBox titulo={e.equipolocal} entrenador={e.entrenadorlocal} lineas={e.estadisticasequipolocal ?? []} />
      <TablaBox titulo={e.equipovisitante} entrenador={e.entrenadorvisitante} lineas={e.estadisticasequipovisitante ?? []} />
    </>
  );
}

// ---------- Jugadas ----------
function Jugadas({ acciones, p, id, vivo }: { acciones: Accion[]; p: CabeceraPartido; id: string; vivo: boolean }) {
  const box = useBoxScore(id, true, vivo);
  const [soloPuntos, setSoloPuntos] = useState(false);
  const [periodo, setPeriodo] = useState<number | null>(null);

  const nombres = useMemo(() => {
    const m = new Map<string, string>();
    const e = box.data?.estadisticas;
    for (const l of [...(e?.estadisticasequipolocal ?? []), ...(e?.estadisticasequipovisitante ?? [])]) {
      m.set(`${l.idequipo}-${l.dorsal}`, nombrePersona(l.nombre));
    }
    return m;
  }, [box.data]);

  const periodos = [...new Set(acciones.map((a) => a.numero_periodo))].sort((a, b) => a - b);
  const lista = acciones
    .filter((a) => !OCULTAR.has(a.accion_tipo))
    .filter((a) => !soloPuntos || a.accion_tipo.startsWith('CANASTA'))
    .filter((a) => periodo == null || a.numero_periodo === periodo)
    .sort((a, b) => b.autoincremental_id - a.autoincremental_id);

  return (
    <div>
      <div className="chips">
        <button className={periodo == null ? 'chip activa' : 'chip'} onClick={() => setPeriodo(null)}>Todo</button>
        {periodos.map((n) => <button key={n} className={periodo === n ? 'chip activa' : 'chip'} onClick={() => setPeriodo(n)}>{periodoNombre(n, p.numperiodos || 4)}</button>)}
        <span className="sep" />
        <button className={soloPuntos ? 'chip activa sec' : 'chip sec'} onClick={() => setSoloPuntos(!soloPuntos)}>Solo puntos</button>
      </div>
      <ol className="jugadas">
        {lista.map((a) => {
          const local = a.equipo_id === p.idlocal;
          const equipo = a.equipo_id > 0;
          const jugador = equipo && a.dorsal !== '-1' ? nombres.get(`${a.equipo_id}-${a.dorsal}`) ?? `#${a.dorsal}` : '';
          const puntos = a.accion_tipo.startsWith('CANASTA');
          return (
            <li key={a.autoincremental_id} className={`${!equipo ? 'neutra' : local ? 'local' : 'visit'} ${puntos ? 'puntos' : ''}`}>
              <span className="reloj">{periodoNombre(a.numero_periodo, p.numperiodos || 4)} {a.tiempo_partido?.slice(3, 8)}</span>
              <span className="desc">
                <strong>{ACCIONES[a.accion_tipo] ?? titleCase(a.accion_tipo.replace(/-/g, ' '))}</strong>
                {jugador && <> · {jugador}</>}
                {equipo && !jugador && <> · {titleCase(local ? p.local : p.visitante)}</>}
              </span>
              {puntos && <span className="parcial">{a.puntos_local}-{a.puntos_visitante}</span>}
            </li>
          );
        })}
      </ol>
      {!lista.length && <Vacio>Sin jugadas para mostrar.</Vacio>}
    </div>
  );
}

// ---------- Mapa de tiro ----------
function Cancha({ tiros }: { tiros: Tiro[] }) {
  // Cancha FIBA 28x15 m, en % del ancho/alto. Local ataca a la izquierda.
  return (
    <svg viewBox="0 0 280 150" className="cancha" role="img" aria-label="Mapa de tiro">
      <rect x="0" y="0" width="280" height="150" className="piso" />
      <g className="lineas">
        <rect x="1" y="1" width="278" height="148" />
        <line x1="140" y1="1" x2="140" y2="149" />
        <circle cx="140" cy="75" r="18" />
        {[0, 1].map((lado) => {
          const s = lado ? -1 : 1;
          const bx = lado ? 280 - 15.75 : 15.75;
          const o = lado ? 280 : 0;
          return (
            <g key={lado}>
              <rect x={lado ? 280 - 58 : 0} y="50.5" width="58" height="49" />
              <circle cx={o + s * 58} cy="75" r="18" />
              <path d={`M${o},9 L${o + s * 29.9},9 A67.5,67.5 0 0 ${lado ? 0 : 1} ${o + s * 29.9},141 L${o},141`} />
              <circle cx={bx} cy="75" r="2.25" className="aro" />
              <line x1={o + s * 12} y1="66" x2={o + s * 12} y2="84" />
            </g>
          );
        })}
      </g>
      {tiros.map((t, i) => {
        const x = (parseFloat(t.posicion_x) / 100) * 280;
        const y = (parseFloat(t.posicion_y) / 100) * 150;
        if (Number.isNaN(x) || Number.isNaN(y)) return null;
        const cls = `${t.local ? 'local' : 'visit'} ${t.metido ? 'metido' : 'fallado'}`;
        return t.metido
          ? <circle key={i} cx={x} cy={y} r="3" className={cls} />
          : <path key={i} d={`M${x - 2.4},${y - 2.4} L${x + 2.4},${y + 2.4} M${x + 2.4},${y - 2.4} L${x - 2.4},${y + 2.4}`} className={cls} />;
      })}
    </svg>
  );
}

function MapaTiro({ id, vivo, p }: { id: string; vivo: boolean; p: CabeceraPartido }) {
  const r = useMapaTiro(id, true, vivo);
  const [filtro, setFiltro] = useState<string>('todos');
  if (r.isLoading) return <Loading />;
  if (r.isError) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const m = r.data?.mapadetiro;
  if (!m?.tiros?.length) return <Vacio>Este partido no tiene mapa de tiro.</Vacio>;

  const jugadores = [
    ...m.jugadoreslocales.map((j) => ({ ...j, local: true })),
    ...m.jugadoresvisitantes.map((j) => ({ ...j, local: false })),
  ];
  const tiros = m.tiros.filter((t) => {
    if (filtro === 'todos') return true;
    if (filtro === 'local') return t.local;
    if (filtro === 'visit') return !t.local;
    return t.componente_id === filtro;
  });
  const metidos = tiros.filter((t) => t.metido).length;

  return (
    <div>
      <div className="selectores">
        <label className="select">
          <span>Ver</span>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="todos">Ambos equipos</option>
            <option value="local">{titleCase(p.local)}</option>
            <option value="visit">{titleCase(p.visitante)}</option>
            <optgroup label={titleCase(p.local)}>
              {jugadores.filter((j) => j.local).map((j) => <option key={j.componente_id} value={j.componente_id}>#{j.dorsal} {nombrePersona(j.nombre)}</option>)}
            </optgroup>
            <optgroup label={titleCase(p.visitante)}>
              {jugadores.filter((j) => !j.local).map((j) => <option key={j.componente_id} value={j.componente_id}>#{j.dorsal} {nombrePersona(j.nombre)}</option>)}
            </optgroup>
          </select>
        </label>
        <span className="muted">{metidos}/{tiros.length} de campo ({pct(metidos, tiros.length)})</span>
      </div>
      <Cancha tiros={tiros} />
      <p className="muted leyenda">● convertido · ✕ errado · {titleCase(p.local)} ataca hacia la izquierda.</p>
    </div>
  );
}

/** Para partidos sin acta de estadísticas (ej. Mini): datos de la lista de partidos. */
function PartidoBasico({ p }: { p: Partido }) {
  const d = fechaPartido(p);
  const est = estadoPartido(p.Estado, d);
  const rl = Number(p.Resultados?.ResultadoLocal), rv = Number(p.Resultados?.ResultadoVisitante);
  const hayRes = est !== 'proximo' && (rl > 0 || rv > 0);
  const per = p.Resultados?.ResultadosPeriodo ?? [];
  return (
    <div>
      <header className="marcador">
        <div className="marcador-estado">{est === 'proximo' ? `${diaCorto(d)} ${hora(d)}` : `${titleCase(p.Estado)} · ${diaCorto(d)}`}</div>
        <div className="marcador-fila">
          <div className={`marcador-equipo ${hayRes && rl > rv ? 'ganador' : ''}`}>{titleCase(p.NombreEquipoLocal)}</div>
          <div className="marcador-tanteo">
            {hayRes ? <><span className={rl > rv ? 'ganador' : ''}>{rl}</span><span className="guion">–</span><span className={rv > rl ? 'ganador' : ''}>{rv}</span></> : <span className="guion">vs</span>}
          </div>
          <div className={`marcador-equipo der ${hayRes && rv > rl ? 'ganador' : ''}`}>{titleCase(p.NombreEquipoVisitante)}</div>
        </div>
        {hayRes && per.length > 0 && (
          <table className="cuartos">
            <thead><tr><th />{per.map((_, i) => <th key={i}>{periodoNombre(i + 1)}</th>)}</tr></thead>
            <tbody>
              <tr><th>{titleCase(p.NombreEquipoLocal).slice(0, 14)}</th>{per.map((x, i) => <td key={i}>{x.Local}</td>)}</tr>
              <tr><th>{titleCase(p.NombreEquipoVisitante).slice(0, 14)}</th>{per.map((x, i) => <td key={i}>{x.Visitante}</td>)}</tr>
            </tbody>
          </table>
        )}
      </header>
      <section className="panel">
        <p className="dato">🏆 {titleCase(p.Categoria)} · {titleCase(p.Competicion)}</p>
        {p.CampoJuego && <p className="dato">📍 {p.CampoJuego}{p.DireccionCampo ? ` — ${p.DireccionCampo}` : ''}</p>}
        {p.DireccionCampo && (
          <a className="btn" target="_blank" rel="noreferrer"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.CampoJuego} ${p.DireccionCampo}`)}`}>Cómo llegar</a>
        )}
        {est !== 'proximo' && <p className="muted chico">Este partido no tiene estadísticas cargadas.</p>}
      </section>
    </div>
  );
}

export function PartidoPage() {
  const { id = '' } = useParams();
  const r = usePartido(id);
  const base = (useLocation().state as { partido?: Partido } | null)?.partido;
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'resumen');

  if (r.isLoading) return <Loading />;
  if (r.isError || !r.data) return base ? <PartidoBasico p={base} /> : <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const p = r.data.partido;
  if (!p || (!p.local && !p.visitante)) {
    return base ? <PartidoBasico p={base} /> : (
      <Vacio>Todavía no hay datos de este partido. Puede que no haya empezado o que no se cargue con estadísticas.</Vacio>
    );
  }
  const vivo = enJuego(p.estado_partido);
  if (typeof document !== 'undefined') document.title = `${titleCase(p.local)} ${p.tanteo_local}-${p.tanteo_visitante} ${titleCase(p.visitante)}`;

  return (
    <div>
      <Marcador p={p} />
      <Tabs tabs={TABS} actual={tab} onChange={setTab} />
      {tab === 'resumen' && <Resumen id={id} vivo={vivo} />}
      {tab === 'box' && <Box id={id} vivo={vivo} />}
      {tab === 'jugadas' && <Jugadas acciones={r.data.envivo?.historialacciones ?? []} p={p} id={id} vivo={vivo} />}
      {tab === 'tiros' && <MapaTiro id={id} vivo={vivo} p={p} />}
    </div>
  );
}
