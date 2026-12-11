import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useJugador, usePartidosJugador, useTodosPartidosEquipos } from '../api/hooks';
import type { Partido } from '../api/types';
import { LineaJugador, TarjetaEquipo, UltimoYProximo, useEquipoActual } from '../components/Resumen';
import { Avatar, rutas } from '../components/ui';
import { titleCase, nombrePersona, torneoCorto } from '../lib/format';
import { borrarRecientes, descartarDesactualizados, useStore, type Entidad } from '../lib/store';

const ETIQUETA: Record<Entidad['tipo'], string> = { equipo: 'Equipo', jugador: 'Jugador', club: 'Club', categoria: 'Categoría' };

function nombreEntidad(e: Entidad) {
  return e.tipo === 'jugador' ? nombrePersona(e.nombre) : titleCase(e.nombre);
}

function LinkEntidad({ e }: { e: Entidad }) {
  return (
    <Link to={rutas[e.tipo](e.id)} className="item">
      <Avatar id={e.img} nombre={nombreEntidad(e)} tipo={e.tipo === 'jugador' ? 'jugador' : 'escudo'} />
      <div className="item-texto">
        <strong>{nombreEntidad(e)}</strong>
        <small>{ETIQUETA[e.tipo]}{e.sub ? ` · ${titleCase(e.sub)}` : ''}</small>
      </div>
      <span className="flecha">›</span>
    </Link>
  );
}

/** Tarjeta de un jugador seguido: su último partido con sus números y el próximo. */
function TarjetaJugador({ e }: { e: Entidad }) {
  const det = useJugador(e.id);
  const actual = useEquipoActual(det.data);
  const sus = usePartidosJugador(actual.id ? det.data : undefined, actual.id ?? undefined);
  const eqs = useTodosPartidosEquipos(actual.id ? [actual.id] : []);
  const eq = eqs[0]?.data?.equipo;
  const nombre = nombrePersona(e.nombre);
  const porPartido = new Map((sus.data ?? []).map((x) => [x.IdPartido, x]));
  const extra = (p: Partido) => <LineaJugador d={porPartido.get(p.IdPartido)} nombre={nombre.split(' ')[0]} sinDatos={porPartido.size > 0} />;
  return (
    <article className="tarjeta">
      <Link to={rutas.jugador(e.id)} className="tarjeta-cab">
        <Avatar id={e.img} nombre={nombre} tipo="jugador" size={40} />
        <div className="item-texto">
          <strong>{nombre}</strong>
          <small>{eq ? `${titleCase(eq.Categoria)} · ${torneoCorto(eq.Competicion)}` : titleCase(e.sub)}</small>
        </div>
        <span className="flecha">›</span>
      </Link>
      {actual.cargando ? <div className="muted pad">Cargando…</div> : actual.id ? <UltimoYProximo equipoId={actual.id} extra={extra} /> : null}
    </article>
  );
}

export function Home() {
  const { favoritos, recientes, desactualizados } = useStore();
  useEffect(() => {
    document.title = 'Básquet AR';
  }, []);

  const tarjetas = favoritos.filter((f) => f.tipo === 'jugador' || f.tipo === 'equipo');
  const otros = favoritos.filter((f) => f.tipo === 'club' || f.tipo === 'categoria');
  const recientesSinFav = recientes.filter((r) => !favoritos.some((f) => f.tipo === r.tipo && f.id === r.id));
  const enfocarBusqueda = () => document.querySelector<HTMLInputElement>('.buscador input')?.focus();

  if (desactualizados) {
    return (
      <div className="home">
        <section className="bienvenida aviso">
          <h1>Hay que volver a buscar a quienes seguías</h1>
          <p>El servidor de datos cambió y los accesos guardados dejaron de funcionar. Buscalos de nuevo y tocá ☆ Seguir:</p>
          <ul className="pasos">
            {favoritos.map((f) => (
              <li key={f.tipo + f.id}>
                <Link to={`/buscar?q=${encodeURIComponent(f.tipo === 'jugador' ? f.nombre.split(',')[0] : f.nombre)}`}>{nombreEntidad(f)}</Link>
                <small className="muted"> · {ETIQUETA[f.tipo]}</small>
              </li>
            ))}
          </ul>
          <button className="btn primario" onClick={descartarDesactualizados}>Entendido</button>
        </section>
      </div>
    );
  }

  return (
    <div className="home">
      {favoritos.length === 0 && (
        <section className="bienvenida">
          <h1>Seguí a tu hijo o hija, o a su club</h1>
          <p>Resultados, próximos partidos y estadísticas del básquet argentino, sin publicidad y sin tener que saber de ligas ni torneos.</p>
          <ol className="pasos">
            <li><strong>Buscá</strong> por <em>apellido</em> del jugador (ej. “Martinez”) o por el <em>nombre del club</em> (ej. “San Benito”).</li>
            <li>Entrá y tocá <strong>☆ Seguir</strong>.</li>
            <li>Listo: cada vez que abras la página vas a ver acá el último resultado y el próximo partido.</li>
          </ol>
          <button className="btn primario" onClick={enfocarBusqueda}>Buscar</button>
        </section>
      )}

      {tarjetas.length > 0 && (
        <section>
          <h2>Siguiendo</h2>
          <div className="grilla">
            {tarjetas.map((e) => e.tipo === 'jugador'
              ? <TarjetaJugador key={'j' + e.id} e={e} />
              : <TarjetaEquipo key={'e' + e.id} id={e.id} titulo={titleCase(e.nombre)} subtitulo={titleCase(e.sub)} img={e.img} />)}
          </div>
        </section>
      )}

      {otros.length > 0 && (
        <section>
          <h2>{tarjetas.length ? 'Clubes y categorías' : 'Siguiendo'}</h2>
          <div className="lista">{otros.map((e) => <LinkEntidad key={e.tipo + e.id} e={e} />)}</div>
        </section>
      )}

      {recientesSinFav.length > 0 && (
        <section>
          <h2>Visto recientemente <button className="link" onClick={borrarRecientes}>Borrar</button></h2>
          <div className="lista">{recientesSinFav.slice(0, 8).map((e) => <LinkEntidad key={e.tipo + e.id} e={e} />)}</div>
        </section>
      )}
    </div>
  );
}
