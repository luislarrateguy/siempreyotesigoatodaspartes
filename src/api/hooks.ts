import { useQueries, useQuery, useQueryClient, keepPreviousData, type QueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  Base, Categoria, Equipo, FasesGrupos, FilaClasificacion, FilaRanking, Jugador, JugadorPartido,
  Partido, CabeceraPartido, Accion, LineaBox, Tiro, EstadisticaEquipoPartido,
} from './types';

const MIN = 60_000;

// ---------- Búsqueda ----------
export type TipoBusqueda = 'equipos' | 'jugadores' | 'clubes' | 'categorias' | 'partidos';
const BUSQUEDA: Record<TipoBusqueda, string> = {
  equipos: 'buscarEquipo', jugadores: 'buscarJugador', clubes: 'buscarClub',
  categorias: 'buscarCategoria', partidos: 'buscarPartido',
};

export function useBusqueda<T>(tipo: TipoBusqueda, texto: string, skip = 0) {
  const q = texto.trim();
  return useQuery({
    queryKey: ['busqueda', tipo, q.toLowerCase(), skip],
    enabled: q.length >= 3,
    staleTime: 10 * MIN,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      if (tipo === 'jugadores') return buscarJugadores<T>(q, skip);
      const r = await api<Base & Record<string, any>>('busqueda', { accion: BUSQUEDA[tipo], texto: q, skip: String(skip) });
      return { items: (r[tipo] ?? []) as T[], max: (r.numeroMaximoResultados as number) ?? 20 };
    },
  });
}

/**
 * El servidor busca jugadores por apellido (`texto`, por prefijo) y opcionalmente nombre (`nombre`).
 * "Facundo Martinez" escrito junto no encuentra nada, así que probamos las combinaciones:
 * todo como apellido, primera palabra como nombre, y última palabra como nombre.
 */
async function buscarJugadores<T>(q: string, skip: number): Promise<{ items: T[]; max: number }> {
  const w = q.split(/\s+/).filter(Boolean);
  const variantes: { nombre: string; texto: string }[] = [{ nombre: '', texto: q }];
  if (w.length > 1) {
    variantes.push({ nombre: w[0], texto: w.slice(1).join(' ') });
    variantes.push({ nombre: w[w.length - 1], texto: w.slice(0, -1).join(' ') });
  }
  const rs = await Promise.all(variantes.map((v) =>
    api<Base & { jugadores?: T[]; numeroMaximoResultados?: number }>('busqueda', {
      accion: 'buscarJugador', ...v, skip: String(skip),
    }).catch(() => null)));
  const vistos = new Set<string>();
  const items: T[] = [];
  for (const r of rs) for (const j of (r?.jugadores ?? []) as any[]) {
    if (!vistos.has(j.Id)) { vistos.add(j.Id); items.push(j); }
  }
  return { items, max: Math.max(20, ...rs.map((r) => r?.numeroMaximoResultados ?? 20)) };
}

// ---------- Categoría ----------
export function useCategoria(id: string) {
  return useQuery({
    queryKey: ['categoria', id],
    staleTime: 60 * MIN,
    queryFn: async () =>
      (await api<{ categoria: Categoria }>('categoria', { accion: 'detalleCategoria', id_categoria_competicion: id })).categoria,
  });
}

export function useFasesCategoria(id: string) {
  return useQuery({
    queryKey: ['categoria', id, 'fases'],
    staleTime: 60 * MIN,
    queryFn: () => api<FasesGrupos>('categoria', { accion: 'fasesGrupos', id_categoria_competicion: id }),
  });
}

export interface Seleccion {
  fase: string;
  grupo: string;
  ronda: string;
  tipo: string;
}

export function usePartidosCategoria(id: string, s: Seleccion | null) {
  return useQuery({
    queryKey: ['categoria', id, 'partidos', s],
    enabled: !!s,
    staleTime: 2 * MIN,
    queryFn: async () => {
      const r = await api<{ jornadaActual: number; partidos: Partido[] }>('categoria', {
        accion: 'horariosJornadas', id_categoria_competicion: id,
        id_fase: s!.fase, id_grupo: s!.tipo === 'PLAYOFF' ? '' : s!.grupo, id_ronda: s!.ronda,
        fecha_inicial: ' 00:00', fecha_final: ' 23:59',
      });
      return { jornadaActual: r.jornadaActual, partidos: r.partidos ?? [] };
    },
  });
}

export function useClasificacion(grupo: string | undefined, tipo: string | undefined) {
  return useQuery({
    queryKey: ['clasificacion', grupo, tipo],
    enabled: !!grupo,
    staleTime: 2 * MIN,
    queryFn: async () =>
      (await api<{ clasificacion: FilaClasificacion[] }>('categoria', {
        accion: 'clasificacion', id_grupo: grupo!, tipo_fase: tipo ?? '', jornada: '', ventana: '',
      })).clasificacion ?? [],
  });
}

export const RANKINGS_EQUIPO: Record<string, string> = {
  EquiposPuntos: 'Puntos', EquiposValoracion: 'Valoración', EquiposRebotes: 'Rebotes',
  EquiposAsistencia: 'Asistencias', EquiposRecuperaciones: 'Recuperos', EquiposTapones: 'Tapones',
  EquiposTirosLibres: 'Tiros libres', EquiposCanastasDos: 'Dobles', EquiposCanastasTres: 'Triples',
  EquiposMasMenos: '+/-',
};

export function useRankingEquipos(s: Seleccion | null) {
  return useQuery({
    queryKey: ['rankingEquipos', s?.grupo, s?.tipo],
    enabled: !!s?.grupo,
    staleTime: 2 * MIN,
    queryFn: async () => {
      const r = await api<Record<string, FilaRanking[]>>('categoria', {
        accion: 'estadisticaEquipo', id_grupo: s!.grupo, tipo_fase: s!.tipo, jornada: '', ventana: 'EquiposPuntos',
      });
      const out: Record<string, FilaRanking[]> = {};
      for (const k of Object.keys(RANKINGS_EQUIPO)) if (Array.isArray(r[k])) out[k] = r[k];
      return out;
    },
  });
}

export const RANKINGS_JUGADOR: Record<string, string> = {
  Puntos: 'Puntos', Valoracion: 'Valoración', Rebotes: 'Rebotes', Asistencia: 'Asistencias',
  Robos: 'Recuperos', Tapones: 'Tapones', TresPuntos: 'Triples', DosPuntos: 'Dobles', TL: 'Tiros libres',
};

export function useRankingJugadores(s: Seleccion | null, ventana: string) {
  return useQuery({
    queryKey: ['rankingJugadores', s?.grupo, s?.tipo, ventana],
    enabled: !!s?.grupo,
    staleTime: 2 * MIN,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const r = await api<{ DatosTupla: FilaRanking[]; DatosTripla: any[] }>('categoria', {
        accion: 'estadisticaJugadores', id_grupo: s!.grupo, tipo_fase: s!.tipo, jornada: '', ventana,
      });
      return r.DatosTupla?.length ? r.DatosTupla : ((r.DatosTripla ?? []) as FilaRanking[]);
    },
  });
}

// ---------- Equipo ----------
export function useEquipo(id: string) {
  return useQuery({
    queryKey: ['equipo', id],
    staleTime: 10 * MIN,
    queryFn: async () => (await api<{ equipo: Equipo }>('equipo', { accion: 'detalleEquipo', id_equipo: id })).equipo,
  });
}

export function useFasesEquipo(id: string) {
  return useQuery({
    queryKey: ['equipo', id, 'fases'],
    staleTime: 60 * MIN,
    queryFn: () => api<FasesGrupos>('equipo', { accion: 'fasesGrupos', id_equipo: id }),
  });
}

export function usePartidosEquipo(id: string, s: Seleccion | null) {
  return useQuery({
    queryKey: ['equipo', id, 'partidos', s],
    enabled: !!s,
    staleTime: 2 * MIN,
    queryFn: async () => {
      const r = await api<{ partidos: Partido[] }>('equipo', {
        accion: 'horariosJornadas', id_equipo: id, id_fase: s!.fase,
        id_grupo: s!.tipo === 'PLAYOFF' ? '' : s!.grupo, id_ronda: '',
        fecha_inicial: ' 00:00', fecha_final: ' 23:59',
      });
      return r.partidos ?? [];
    },
  });
}

/**
 * Todos los partidos de un equipo en la competición, juntando todas sus fases, grupos y rondas.
 * El servidor devuelve los partidos de todo el grupo, así que filtramos por el nombre del equipo.
 */
export interface PartidosDeEquipo {
  equipo: Equipo;
  partidos: Partido[];
}

/** Opciones de query reutilizables (para useQuery y useQueries). */
export function todosPartidosQuery(qc: QueryClient, id: string | undefined) {
  return {
    queryKey: ['equipo', id, 'todosPartidos'],
    enabled: !!id,
    staleTime: 2 * MIN,
    queryFn: async (): Promise<PartidosDeEquipo> => {
      const [equipo, fases] = await Promise.all([
        qc.fetchQuery({ queryKey: ['equipo', id], staleTime: 10 * MIN,
          queryFn: async () => (await api<{ equipo: Equipo }>('equipo', { accion: 'detalleEquipo', id_equipo: id! })).equipo }),
        qc.fetchQuery({ queryKey: ['equipo', id, 'fases'], staleTime: 60 * MIN,
          queryFn: () => api<FasesGrupos>('equipo', { accion: 'fasesGrupos', id_equipo: id! }) }),
      ]);
      const pedidos: Record<string, string>[] = [];
      for (const f of fases.listaFasesGrupo ?? []) {
        const grupos = f.TipoFase === 'PLAYOFF' ? [''] : (f.Grupos.length ? f.Grupos.map((g) => g.IdGrupo) : ['']);
        const rondas = f.Rondas.length ? f.Rondas.map((r) => r.IdRonda) : [''];
        for (const g of grupos) for (const r of rondas) pedidos.push({ id_fase: f.IdFase, id_grupo: g, id_ronda: r });
      }
      const pedir = (p: Record<string, string>) => api<{ partidos: Partido[] }>('equipo', {
        accion: 'horariosJornadas', id_equipo: id!, ...p, fecha_inicial: ' 00:00', fecha_final: ' 23:59',
      }).then((r) => r.partidos ?? []);
      // Si una fase falla se reintenta una vez; si vuelve a fallar, error visible (no "sin partidos").
      const respuestas = await Promise.all(pedidos.map((p) => pedir(p).catch(() => pedir(p))));
      // El servidor devuelve los partidos de todo el grupo: nos quedamos con los del equipo.
      const nombre = equipo.Nombre.trim().toUpperCase();
      const vistos = new Set<string>();
      const propios = respuestas.flat().filter((p) => {
        if (vistos.has(p.IdPartido)) return false;
        vistos.add(p.IdPartido);
        return p.NombreEquipoLocal?.trim().toUpperCase() === nombre || p.NombreEquipoVisitante?.trim().toUpperCase() === nombre;
      });
      return { equipo, partidos: propios };
    },
  };
}

/** Todos los partidos de un equipo en su competición (todas las fases, grupos y rondas). */
export function useTodosPartidosEquipo(id: string | undefined) {
  const qc = useQueryClient();
  return useQuery(todosPartidosQuery(qc, id));
}

/** Lo mismo para varios equipos a la vez (vista de club). */
export function useTodosPartidosEquipos(ids: string[]) {
  const qc = useQueryClient();
  return useQueries({ queries: ids.map((id) => todosPartidosQuery(qc, id)) });
}

export function usePlantel(id: string) {
  return useQuery({
    queryKey: ['equipo', id, 'plantel'],
    staleTime: 10 * MIN,
    queryFn: async () => (await api<{ misjugadores: Jugador[] }>('equipo', { accion: 'jugadores', id_equipo: id })).misjugadores ?? [],
  });
}

// ---------- Jugador ----------
export interface DetalleJugador {
  jugador: Jugador;
  equipo: Equipo;
  equiposJugador: { IdEquipo: string; NombreEquipo: string }[];
  idComponenteClub: string;
  idTemporadaActual: string;
}

export function useJugador(id: string) {
  return useQuery({
    queryKey: ['jugador', id],
    staleTime: 10 * MIN,
    queryFn: () => api<DetalleJugador>('jugador', { accion: 'detalleJugador', id_jugador: id }),
  });
}

function paramsJugador(d: DetalleJugador, idEquipo?: string) {
  return {
    id_jugador: d.jugador.Id, id_equipo: idEquipo || d.equipo.Id,
    id_componente_club: d.idComponenteClub, id_temporada: d.idTemporadaActual,
  };
}

export function useMediasJugador(d: DetalleJugador | undefined, idEquipo?: string) {
  return useQuery({
    queryKey: ['jugador', d?.jugador.Id, 'medias', idEquipo || d?.equipo.Id],
    enabled: !!d,
    staleTime: 10 * MIN,
    queryFn: () => api<Record<string, number | string>>('jugador', { accion: 'datosGlobalesJugadorEquipo', ...paramsJugador(d!, idEquipo) }),
  });
}

export function usePartidosJugador(d: DetalleJugador | undefined, idEquipo?: string) {
  return useQuery({
    queryKey: ['jugador', d?.jugador.Id, 'partidos', idEquipo || d?.equipo.Id],
    enabled: !!d,
    staleTime: 10 * MIN,
    queryFn: async () =>
      (await api<{ listaDatosPartido: JugadorPartido[] }>('jugador', { accion: 'datosMediasJugadorPartidos', ...paramsJugador(d!, idEquipo) }))
        .listaDatosPartido ?? [],
  });
}

// ---------- Club ----------
export function useClubEquipos(id: string) {
  return useQuery({
    queryKey: ['club', id, 'equipos'],
    staleTime: 10 * MIN,
    queryFn: () => api<{ equipos: Equipo[]; NombreClub: string; Escudo: string | null; NombreDelegacion: string }>(
      'club', { accion: 'equipos', id_club: id }),
  });
}

export function useClubPartidos(id: string, dias: number) {
  return useQuery({
    queryKey: ['club', id, 'partidos', dias],
    staleTime: 2 * MIN,
    queryFn: async () => (await api<{ mispartidos: Partido[] }>('club', { accion: 'partidosClub', id_club: id, dias: String(dias) })).mispartidos ?? [],
  });
}

// ---------- Partido ----------
function enJuego(estado: string | undefined) {
  const e = (estado ?? '').toUpperCase();
  return !!e && !e.startsWith('FINALIZ') && !e.includes('NO COMENZ') && !e.includes('SUSPEND');
}

export function usePartido(id: string) {
  return useQuery({
    queryKey: ['partido', id],
    staleTime: 10_000,
    refetchInterval: (q) => (enJuego(q.state.data?.partido?.estado_partido) ? 15_000 : false),
    queryFn: () => api<{
      partido: CabeceraPartido;
      envivo: { historialacciones: Accion[] | null; jugadoresenpistalocal: any[] | null; jugadoresenpistavisitante: any[] | null } | null;
    }>('envivo/partido', { id_partido: id }),
  });
}

function usePartidoExtra<T>(id: string, endpoint: string, enabled: boolean, vivo: boolean) {
  return useQuery({
    queryKey: ['partido', id, endpoint],
    enabled,
    staleTime: vivo ? 10_000 : Infinity,
    refetchInterval: vivo ? 15_000 : false,
    queryFn: () => api<T>(endpoint, { id_partido: id }),
  });
}

export function useBoxScore(id: string, enabled: boolean, vivo: boolean) {
  return usePartidoExtra<{ estadisticas: {
    equipolocal: string; entrenadorlocal: string; estadisticasequipolocal: LineaBox[];
    equipovisitante: string; entrenadorvisitante: string; estadisticasequipovisitante: LineaBox[];
  } }>(id, 'envivo/estadisticas', enabled, vivo);
}

export function useMapaTiro(id: string, enabled: boolean, vivo: boolean) {
  return usePartidoExtra<{ mapadetiro: {
    jugadoreslocales: { componente_id: string; nombre: string; dorsal: string }[];
    jugadoresvisitantes: { componente_id: string; nombre: string; dorsal: string }[];
    estadiscasequipolocal: EstadisticaEquipoPartido;
    estadiscasequipovisitante: EstadisticaEquipoPartido;
    tiros: Tiro[];
  } }>(id, 'envivo/mapa-de-tiro', enabled, vivo);
}

export function useComparativa(id: string, enabled: boolean, vivo: boolean) {
  return usePartidoExtra<{ comparativa: {
    minutos: number[];
    EstadisticasEquipoLocal: { marcador_minuto: number[] };
    EstadisticasEquipoVisitante: { marcador_minuto: number[] };
  } }>(id, 'envivo/comparativa', enabled, vivo);
}

export { enJuego };
