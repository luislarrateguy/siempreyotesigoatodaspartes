import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTodosPartidosEquipo, useTodosPartidosEquipos, type DetalleJugador } from '../api/hooks';
import type { JugadorPartido, Partido } from '../api/types';
import { diaCorto, fechaPartido, recordDe, separarPartidos } from '../lib/format';
import { FilaPartido } from './Partidos';
import { Avatar, rutas } from './ui';

/** Línea de estadísticas de un jugador en un partido: "17 pts · 9 reb · 2 ast · 23 min". */
export function LineaJugador({ d, nombre, sinDatos }: { d?: JugadorPartido; nombre?: string; sinDatos?: boolean }) {
  if (!d) {
    return sinDatos ? <div className="linea-jugador vacia">{nombre && <strong>{nombre}:</strong>} sin estadísticas en este partido</div> : null;
  }
  const min = parseInt(d.TiempoJuego ?? '', 10);
  const items = [
    `${d.Puntos} pts`,
    Number(d.RebotesTotal) ? `${d.RebotesTotal} reb` : null,
    Number(d.Asistencia) ? `${d.Asistencia} ast` : null,
    Number(d.Recuperaciones) ? `${d.Recuperaciones} rec` : null,
    min ? `${min} min` : null,
  ].filter(Boolean);
  return (
    <div className="linea-jugador">
      <span className="punto jugador" />
      {nombre && <strong>{nombre}:</strong>} {items.join(' · ')}
    </div>
  );
}

/**
 * Último resultado y próximo partido de un equipo (o en vivo, si hay).
 * `extra` permite agregar, por ejemplo, la línea del jugador en ese partido.
 */
export function UltimoYProximo({ equipoId, extra, mostrarNada }: {
  equipoId: string; extra?: (p: Partido) => ReactNode; mostrarNada?: ReactNode;
}) {
  const r = useTodosPartidosEquipo(equipoId);
  if (r.isLoading) return <div className="muted pad">Buscando partidos…</div>;
  if (r.isError || !r.data) return <div className="muted pad">No se pudieron cargar los partidos.</div>;
  const nombre = r.data.equipo.Nombre;
  const { jugados, vivos, proximos } = separarPartidos(r.data.partidos);
  if (!jugados.length && !vivos.length && !proximos.length) return <>{mostrarNada ?? <div className="muted pad">Sin partidos cargados.</div>}</>;
  return (
    <div className="ultimo-proximo">
      {vivos.map((p) => <div key={p.IdPartido}><div className="rotulo vivo">Ahora</div><FilaPartido p={p} equipo={nombre} extra={extra?.(p)} /></div>)}
      {jugados[0] && <div><div className="rotulo">Último resultado</div><FilaPartido p={jugados[0]} equipo={nombre} extra={extra?.(jugados[0])} /></div>}
      {proximos[0] && <div><div className="rotulo">Próximo partido</div><FilaPartido p={proximos[0]} equipo={nombre} /></div>}
      {!proximos.length && jugados.length > 0 && <div className="muted pad chico">No hay próximos partidos programados.</div>}
    </div>
  );
}

/** Tarjeta compacta de un equipo (para club y home): nombre, récord y último/próximo. */
export function TarjetaEquipo({ id, titulo, subtitulo, img, extra }: {
  id: string; titulo: string; subtitulo?: string; img?: string | null; extra?: (p: Partido) => ReactNode;
}) {
  const r = useTodosPartidosEquipo(id);
  const rec = r.data ? recordDe(r.data.partidos, r.data.equipo.Nombre) : null;
  return (
    <article className="tarjeta">
      <Link to={rutas.equipo(id)} className="tarjeta-cab">
        <Avatar id={img} nombre={titulo} size={40} />
        <div className="item-texto">
          <strong>{titulo}</strong>
          {subtitulo && <small>{subtitulo}</small>}
        </div>
        {rec && rec.g + rec.p > 0 && <span className="record" title="Ganados-Perdidos">{rec.g}-{rec.p}</span>}
        <span className="flecha">›</span>
      </Link>
      <UltimoYProximo equipoId={id} extra={extra} />
    </article>
  );
}

/** Para ordenar/agrupar: fecha del partido más reciente o próximo de un equipo. */
export function actividad(ps: Partido[]): { ultima: number; hayProximos: boolean } {
  const { jugados, proximos, vivos } = separarPartidos(ps);
  const ultima = Math.max(0, ...[...jugados.slice(0, 1), ...vivos, ...proximos.slice(0, 1)].map((p) => fechaPartido(p)?.getTime() ?? 0));
  return { ultima, hayProximos: proximos.length + vivos.length > 0 };
}

export function cuando(ts: number): string {
  return ts ? diaCorto(new Date(ts)) : '';
}

/** Equipo "actual" de un jugador: el de sus equipos con próximos partidos o actividad más reciente. */
export function useEquipoActual(det: DetalleJugador | undefined): { id: string | null; cargando: boolean } {
  const ids = det ? (det.equiposJugador?.length ? det.equiposJugador.map((x) => x.IdEquipo) : [det.equipo.Id]) : [];
  const rs = useTodosPartidosEquipos(ids);
  if (!det) return { id: null, cargando: true };
  if (rs.some((r) => r.isLoading)) return { id: null, cargando: true };
  const mejor = ids
    .map((id, i) => ({ id, i, a: rs[i]?.data ? actividad(rs[i].data!.partidos) : { ultima: 0, hayProximos: false } }))
    .sort((x, y) => Number(y.a.hayProximos) - Number(x.a.hayProximos) || y.a.ultima - x.a.ultima || x.i - y.i)[0];
  return { id: mejor?.id ?? det.equipo.Id, cargando: false };
}
