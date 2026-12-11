import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { FilaClasificacion, FilaRanking } from '../api/types';
import { RANKINGS_EQUIPO, RANKINGS_JUGADOR, useClasificacion, useRankingEquipos, useRankingJugadores, type Seleccion } from '../api/hooks';
import { num, nombrePersona, titleCase } from '../lib/format';
import { Avatar, ErrorBox, Loading, rutas, Vacio } from './ui';

export function TablaPosiciones({ grupo, tipo, resaltar }: { grupo?: string; tipo?: string; resaltar?: string[] }) {
  const r = useClasificacion(grupo, tipo);
  if (!grupo) return <Vacio>Esta fase no tiene tabla.</Vacio>;
  if (r.isLoading) return <Loading />;
  if (r.isError) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;
  const filas: FilaClasificacion[] = r.data ?? [];
  if (!filas.length || filas.every((f) => !f.PartidosJugados)) {
    return <Vacio>{tipo === 'PLAYOFF' ? 'Fase de playoff: mirá los cruces en Partidos.' : 'Todavía no hay posiciones.'}</Vacio>;
  }
  return (
    <div className="tabla-scroll">
      <table className="tabla">
        <thead>
          <tr><th>#</th><th className="izq">Equipo</th><th>PJ</th><th>G</th><th>P</th><th title="Puntos">Pts</th><th title="Porcentaje de victorias">%V</th></tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.IdEquipo} className={resaltar?.includes(f.IdEquipo) || resaltar?.includes(f.NombreEquipo) ? 'resaltada' : ''}>
              <td>{f.Posicion}</td>
              <td className="izq">
                <Link to={rutas.equipo(f.IdEquipo)} className="celda-equipo">
                  <Avatar id={f.Escudo} nombre={f.NombreEquipo} size={22} />{titleCase(f.NombreEquipo)}
                </Link>
              </td>
              <td>{f.PartidosJugados}</td><td>{f.PartidosGanados}</td><td>{f.PartidosPerdidos}</td>
              <td><strong>{f.Puntos}</strong></td>
              <td>{Math.round(f.CocienteVictorias * 100)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TablaRanking({ filas, jugadores }: { filas: FilaRanking[]; jugadores: boolean }) {
  if (!filas.length) return <Vacio>Sin datos para esta estadística.</Vacio>;
  return (
    <div className="tabla-scroll">
      <table className="tabla">
        <thead>
          <tr><th>#</th><th className="izq">{jugadores ? 'Jugador' : 'Equipo'}</th><th>PJ</th><th>Total</th><th>Prom.</th></tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={(f.JugadorId ?? '') + f.EquipoId + i}>
              <td>{i + 1}</td>
              <td className="izq">
                {jugadores && f.JugadorId ? (
                  <Link to={rutas.jugador(f.JugadorId)} className="celda-equipo">
                    <Avatar id={f.Foto} nombre={nombrePersona(f.Jugador)} tipo="jugador" size={22} />
                    <span>{nombrePersona(f.Jugador)}<small className="muted block">{titleCase(f.Equipo)}</small></span>
                  </Link>
                ) : (
                  <Link to={rutas.equipo(f.EquipoId)} className="celda-equipo">
                    <Avatar id={f.Escudo} nombre={f.Equipo} size={22} />{titleCase(f.Equipo)}
                  </Link>
                )}
              </td>
              <td>{f.Partidos || '–'}</td>
              <td>{num(f.Total)}</td>
              <td><strong>{num(f.Media)}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Rankings({ seleccion }: { seleccion: Seleccion | null }) {
  const [quien, setQuien] = useState<'jugadores' | 'equipos'>('jugadores');
  const [vJug, setVJug] = useState('Puntos');
  const [vEq, setVEq] = useState('EquiposPuntos');
  const eq = useRankingEquipos(quien === 'equipos' ? seleccion : null);
  const jug = useRankingJugadores(quien === 'jugadores' ? seleccion : null, vJug);
  const r = quien === 'equipos' ? eq : jug;
  const opciones = quien === 'equipos' ? RANKINGS_EQUIPO : RANKINGS_JUGADOR;
  const v = quien === 'equipos' ? vEq : vJug;
  const setV = quien === 'equipos' ? setVEq : setVJug;

  if (!seleccion?.grupo) return <Vacio>Esta fase no tiene estadísticas.</Vacio>;
  return (
    <div>
      <div className="chips">
        <button className={quien === 'jugadores' ? 'chip activa' : 'chip'} onClick={() => setQuien('jugadores')}>Jugadores</button>
        <button className={quien === 'equipos' ? 'chip activa' : 'chip'} onClick={() => setQuien('equipos')}>Equipos</button>
        <span className="sep" />
        {Object.entries(opciones).map(([k, label]) => (
          <button key={k} className={v === k ? 'chip activa sec' : 'chip sec'} onClick={() => setV(k)}>{label}</button>
        ))}
      </div>
      {r.isLoading ? <Loading /> : r.isError ? <ErrorBox error={r.error} reintentar={() => r.refetch()} /> : (
        <TablaRanking jugadores={quien === 'jugadores'}
          filas={quien === 'equipos' ? (eq.data?.[vEq] ?? []) : (jug.data ?? [])} />
      )}
    </div>
  );
}
