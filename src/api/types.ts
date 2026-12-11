// Tipos de las respuestas de Indalweb (solo los campos que usamos).
// Los nombres respetan los de la API para no tener que mapear.

export interface Base {
  resultado: 'correcto' | 'error';
  error?: string | null;
}

export interface Equipo {
  Id: string;
  IdClub: string | null;
  IdCategoriaCompeticion: string | null;
  Nombre: string;
  Club: string;
  Escudo: string | null;
  Delegacion: string;
  Competicion: string;
  Categoria: string | null;
  Temporada: string | null;
  PartidosJugados: number;
  PartidosGanados: number;
  PartidosPerdidos: number;
  MediaPuntos: number;
  MediaPuntosEncajados: number;
}

export interface Jugador {
  Id: string;
  IdClub: string;
  IdCategoriaCompeticion: string | null;
  Club: string;
  Categoria: string;
  Competicion: string;
  Nombre: string;
  Foto: string | null;
  Delegacion: string;
  PartidosJugados: number;
  PuntosTotales: number;
  MinutosPorPartido: number;
  PuntosPorPartido: number;
  NombreEquipo: string | null;
  Temporada: string | null;
}

export interface Club {
  Id: string;
  IdClub: number;
  NombreClub: string;
  NombreDelegacion: string;
  Escudo: string | null;
}

export interface Categoria {
  Id: string;
  IdCompeticionCategoria: number;
  NombreCategoria: string;
  NombreCompeticion: string;
  NombreDelegacion: string;
}

export interface Partido {
  IdPartido: string;
  NombreEquipoLocal: string;
  NombreEquipoVisitante: string;
  ImgEquipoLocal: string | null;
  ImgEquipoVisitante: string | null;
  Fecha: string; // dd/mm/yyyy
  Hora: string; // HH:mm:ss
  CampoJuego: string;
  DireccionCampo: string;
  Competicion: string;
  Categoria: string;
  Estado: string; // "Terminado" | "No comenzado" | "En vivo" | ...
  NombreClubLocal: string;
  NombreClubVisitante: string;
  Delegacion: string;
  FechaHora: string; // /Date(ms)/
  NumeroJornada: number;
  Video: boolean;
  Resultados: {
    ResultadoLocal: string;
    ResultadoVisitante: string;
    ResultadosPeriodo: { Local: number; Visitante: number }[];
  } | null;
  TipoActa: string;
}

export interface Grupo {
  IdGrupo: string;
  NombreGrupo: string;
}
export interface Ronda {
  IdRonda: string;
  NombreRonda: string;
}
export interface Fase {
  IdFase: string;
  NombreFase: string;
  TipoFase: 'LIGA' | 'PLAYOFF' | string;
  Grupos: Grupo[];
  Rondas: Ronda[];
}
export interface FasesGrupos extends Base {
  faseActual: string | null;
  grupoActual: string | null;
  listaFasesGrupo: Fase[];
}

export interface FilaClasificacion {
  IdEquipo: string;
  Posicion: number;
  PartidosJugados: number;
  PartidosGanados: number;
  PartidosPerdidos: number;
  Puntos: number;
  Escudo: string | null;
  NombreEquipo: string;
  CocienteVictorias: number;
}

export interface FilaRanking {
  Equipo: string;
  EquipoId: string;
  Club: string;
  ClubId: string;
  Jugador: string | null;
  JugadorId: string | null;
  Partidos: number;
  Total: number;
  Media: number;
  Escudo: string | null;
  Foto: string | null;
}

export interface JugadorPartido {
  Local: boolean;
  Valoracion: number;
  MasMenos: number;
  Puntos: number;
  TirosLibresAnotados: number;
  TirosLibresTotales: number;
  TirosCampoAnotados: number;
  TirosCampoTotales: number;
  TirosTripleAnotados: number;
  TirosTripleTotales: number;
  RebotesTotal: string;
  Asistencia: string;
  Recuperaciones: string;
  Perdidas: string;
  FaltaCometida: number;
  NombreEquipoRival: string;
  IdEquipoRival: string;
  FechaPartido: string;
  TiempoJuego: string;
  IdPartido: string;
}

export interface LineaBox {
  idequipo: number;
  componente_id: string;
  nombre: string;
  dorsal: string;
  capitan: boolean;
  quintetotitular: boolean;
  puntos: number;
  tiro1p: number; canasta1p: number;
  tiro2p: number; canasta2p: number;
  tiro3p: number; canasta3p: number;
  rebotedefensivo: number; reboteofensivo: number; rebotes: number;
  asistencias: number; perdidas: number; recuperaciones: number;
  taponescometidos: number; faltascometidas: number;
  valoracion: number; masMenos: number;
  tiempo_jugado: string;
}

export interface CabeceraPartido {
  tipo_acta: string;
  estado_partido: string; // FINALIZADO, EN JUEGO, ...
  idlocal: number;
  local: string;
  color_local: string;
  idvisitante: number;
  visitante: string;
  color_visitante: string;
  tanteo_local: number;
  tanteo_visitante: number;
  numperiodos: number;
  periodos: { periodo: number; tanteo_periodo_local: number; tanteo_periodo_visitante: number }[] | null;
  IdClubLocalEncriptado: string | null;
  IdClubVisitanteEncriptado: string | null;
}

export interface Accion {
  autoincremental_id: number;
  numero_periodo: number;
  tiempo_partido: string;
  accion_tipo: string;
  equipo_id: number;
  dorsal: string;
  componente_id: string;
  puntos_local: number;
  puntos_visitante: number;
}

export interface Tiro {
  equipo_id: number;
  local: boolean;
  componente_id: string;
  dorsal: string;
  numero_periodo: number;
  accion_tipo: string;
  posicion_x: string; // "66.29%"
  posicion_y: string;
  metido: number;
}

export interface EstadisticaEquipoPartido {
  equipo_id: number;
  rebotes: number; asistencias: number; recuperaciones: number; perdidas: number;
  canasta1p: number; tiro1p: number; porcentaje1p: number;
  canasta2p: number; tiro2p: number; porcentaje2p: number;
  canasta3p: number; tiro3p: number; porcentaje3p: number;
  canastatirodecampo: number; tirosdecampo: number; porcentajetirosdecampo: number;
  faltascometidas: number;
}
