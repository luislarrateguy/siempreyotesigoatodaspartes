import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Partido } from '../api/types';
import { diaCorto, estadoPartido, fechaPartido, hora, nombreCorto, titleCase } from '../lib/format';
import { Avatar, rutas } from './ui';

/** Una fila de partido. Si se pasa `equipo`, marca G/P desde su punto de vista. */
export function FilaPartido({ p, equipo, mostrarCategoria, sinDia, extra }: {
  p: Partido; equipo?: string; mostrarCategoria?: boolean; sinDia?: boolean; extra?: ReactNode;
}) {
  const d = fechaPartido(p);
  const est = estadoPartido(p.Estado, d);
  const rl = p.Resultados?.ResultadoLocal;
  const rv = p.Resultados?.ResultadoVisitante;
  const nl = Number(rl), nv = Number(rv);
  const hayRes = est !== 'proximo' && rl != null && rl !== '' && rv != null && rv !== '' && (nl > 0 || nv > 0);
  const gana = hayRes ? (nl > nv ? 'local' : nv > nl ? 'visitante' : null) : null;

  let resultadoEquipo: 'G' | 'P' | null = null;
  if (equipo && hayRes && gana) {
    const n = equipo.trim().toUpperCase();
    const esLocal = p.NombreEquipoLocal?.trim().toUpperCase() === n;
    const esVisit = p.NombreEquipoVisitante?.trim().toUpperCase() === n;
    if (esLocal || esVisit) resultadoEquipo = (gana === 'local') === esLocal ? 'G' : 'P';
  }

  return (
    <Link to={rutas.partido(p.IdPartido)} state={{ partido: p }} className={`partido ${est}`}>
      <div className="partido-meta">
        {resultadoEquipo && <span className={`badge ${resultadoEquipo}`}>{resultadoEquipo}</span>}
        {est === 'vivo' && <span className="badge vivo">EN VIVO</span>}
        <span>
          {sinDia
            ? (est === 'final' ? 'Final' : hora(d))
            : (est === 'proximo' || !hayRes ? `${diaCorto(d)} ${hora(d)}` : diaCorto(d))}
        </span>
        {mostrarCategoria && <span className="muted"> · {titleCase(p.Categoria)}</span>}
      </div>
      <div className={`equipo-linea ${gana === 'local' ? 'ganador' : ''}`}>
        <Avatar id={p.ImgEquipoLocal} nombre={p.NombreEquipoLocal} size={24} />
        <span className="nombre" title={titleCase(p.NombreEquipoLocal)}>{nombreCorto(p.NombreEquipoLocal)}</span>
        <span className="tanteo">{hayRes ? rl : ''}</span>
      </div>
      <div className={`equipo-linea ${gana === 'visitante' ? 'ganador' : ''}`}>
        <Avatar id={p.ImgEquipoVisitante} nombre={p.NombreEquipoVisitante} size={24} />
        <span className="nombre" title={titleCase(p.NombreEquipoVisitante)}>{nombreCorto(p.NombreEquipoVisitante)}</span>
        <span className="tanteo">{hayRes ? rv : ''}</span>
      </div>
      {est === 'proximo' && p.CampoJuego && <div className="partido-lugar">📍 {p.CampoJuego}</div>}
      {extra}
    </Link>
  );
}

export function ListaPartidos({ partidos, equipo, mostrarCategoria, agrupar = 'fecha', extra, orden: dir = 'asc' }: {
  partidos: Partido[]; equipo?: string; mostrarCategoria?: boolean; agrupar?: 'fecha' | 'ninguno';
  extra?: (p: Partido) => ReactNode; orden?: 'asc' | 'desc';
}) {
  const orden = [...partidos].sort((a, b) => ((fechaPartido(a)?.getTime() ?? 0) - (fechaPartido(b)?.getTime() ?? 0)) * (dir === 'asc' ? 1 : -1));
  if (agrupar === 'ninguno') {
    return <div className="lista-partidos">{orden.map((p) => <FilaPartido key={p.IdPartido} p={p} equipo={equipo} mostrarCategoria={mostrarCategoria} extra={extra?.(p)} />)}</div>;
  }
  const grupos = new Map<string, Partido[]>();
  for (const p of orden) {
    const k = diaCorto(fechaPartido(p));
    grupos.set(k, [...(grupos.get(k) ?? []), p]);
  }
  return (
    <div className="lista-partidos">
      {[...grupos].map(([dia, ps]) => (
        <section key={dia}>
          <h3 className="dia">{dia}</h3>
          {ps.map((p) => <FilaPartido key={p.IdPartido} p={p} equipo={equipo} mostrarCategoria={mostrarCategoria} sinDia extra={extra?.(p)} />)}
        </section>
      ))}
    </div>
  );
}
