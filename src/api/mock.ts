// Datos de ejemplo con la misma forma que la API real (modo VITE_API_MODE=mock).
// Sirven para desarrollar la UI sin red. Nombres y números inventados.

const EQUIPOS = ['Italiano B', 'Jose Hernandez "B"', 'Racing Anexo', 'Juvencia', 'Nautico Buchardo', 'Pinocho', 'Obras Basket', 'Ciudad de Bs As'];
const CLUBES = ['Club Italiano', 'Club Jose Hernandez', 'Racing Club - Anexo', 'Club Juvencia', 'Club Nautico Buchardo', 'Club Pinocho', 'Club Atletico Obras Sanitarias', 'Club Ciudad de Buenos Aires'];
const JUG = ['MARTINEZ MOSQUERA, FACUNDO', 'SPARAPANI, LUCA ENZO', 'FERRARE, GIULIANO', 'ACHAVAL, FRANCO IMANOL', 'CHAVES, LAUTARO MATEO', 'STAVROPULOS, FACUNDO', 'GOMEZ, TOMAS', 'PEREZ, JUAN IGNACIO', 'LOPEZ, MATEO', 'DIAZ, SANTIAGO'];

const hex = (s: string) => Array.from(s).map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0') + '00').join('');
const ok = (x: object) => ({ resultado: 'correcto', error: '', ...x });
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const CAT = hex('cat-liga-proximo');
const equipoId = (i: number) => hex('eq' + i);
const clubId = (i: number) => hex('cl' + i);
const jugId = (i: number) => hex('ju' + i);
const partidoId = (j: number, k: number) => hex(`pa${j}-${k}`);

function equipo(i: number) {
  return {
    Id: equipoId(i), IdClub: clubId(i), IdCategoriaCompeticion: CAT, IdEquipoNotificacion: String(100 + i),
    Nombre: EQUIPOS[i].toUpperCase(), Club: CLUBES[i].toUpperCase(), Escudo: null,
    Delegacion: 'FEDERACION DE BASQUETBOL DEL AREA METROPOLITANA', Competicion: 'FORMATIVAS 2026',
    Categoria: 'LIGA PROXIMO MASCULINO', Temporada: '2026',
    PartidosJugados: 14, PartidosGanados: 14 - i * 2 > 0 ? 14 - i * 2 : 1, PartidosPerdidos: Math.min(13, i * 2),
    MediaPuntos: 78.1 - i * 3.2, MediaPuntosEncajados: 52 + i * 2.7,
  };
}

function partidos() {
  const r = rnd(7);
  const out: any[] = [];
  for (let j = 1; j <= 7; j++) {
    for (let k = 0; k < 4; k++) {
      const a = (k + j) % 8, b = (7 - k + j * 3) % 8 === a ? (a + 1) % 8 : (7 - k + j * 3) % 8;
      const terminado = j <= 5;
      const d = new Date(2026, 10, 1 + j * 7, 18 + (k % 3), 0);
      const pl = 50 + Math.round(r() * 40), pv = 45 + Math.round(r() * 40);
      out.push({
        IdPartido: partidoId(j, k), IdPartidoNotificacion: String(j * 10 + k),
        NombreEquipoLocal: EQUIPOS[a].toUpperCase(), NombreEquipoVisitante: EQUIPOS[b].toUpperCase(),
        ImgEquipoLocal: null, ImgEquipoVisitante: null,
        Fecha: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`,
        Hora: `${d.getHours()}:00:00`, CampoJuego: CLUBES[a], DireccionCampo: 'Av. Siempreviva 742, C.A.B.A.',
        Longitud: '', Latitud: '', Competicion: 'FORMATIVAS 2026', Categoria: 'LIGA PROXIMO MASCULINO',
        Estado: j === 6 && k === 0 ? 'En vivo' : terminado ? 'Terminado' : 'No comenzado',
        NombreClubLocal: CLUBES[a], NombreClubVisitante: CLUBES[b], Delegacion: 'FEDERACION DE BASQUETBOL DEL AREA METROPOLITANA',
        EsFavorito: false, FechaHora: `/Date(${d.getTime()})/`, FechaHoraUTC: `/Date(${d.getTime()})/`,
        NumeroJornada: j, Video: false, OTT: false, UrlOTT: '', TipoActa: 'ESTADÍSTICAS',
        Resultados: terminado || (j === 6 && k === 0)
          ? { ResultadoLocal: String(pl), ResultadoVisitante: String(pv), ResultadosPeriodo: [1, 2, 3, 4].map(() => ({ Local: Math.round(pl / 4), Visitante: Math.round(pv / 4) })) }
          : { ResultadoLocal: '', ResultadoVisitante: '', ResultadosPeriodo: [] },
      });
    }
  }
  return out;
}

const FASES = ok({
  faseActual: null, grupoActual: null,
  listaFasesGrupo: [
    { IdFase: hex('f1'), NombreFase: 'TORNEO CLASIFICACION', TipoFase: 'LIGA', Grupos: [{ IdGrupo: hex('g1'), NombreGrupo: 'ZONA A' }, { IdGrupo: hex('g2'), NombreGrupo: 'ZONA B' }], Rondas: [] },
    { IdFase: hex('f2'), NombreFase: 'PLAY OFF', TipoFase: 'PLAYOFF', Grupos: [{ IdGrupo: hex('g3'), NombreGrupo: 'CUADRO' }], Rondas: [{ IdRonda: hex('r1'), NombreRonda: 'SEMIFINAL' }, { IdRonda: hex('r2'), NombreRonda: 'FINAL' }] },
  ],
});

function jugador(i: number) {
  return {
    Id: jugId(i), IdCategoria: hex('c'), IdCategoriaCompeticion: CAT, IdClub: clubId(i % 8), Club: CLUBES[i % 8].toUpperCase(),
    Categoria: 'LIGA PROXIMO MASCULINO', Competicion: 'FORMATIVAS 2026', Nombre: JUG[i], Foto: null,
    Delegacion: 'FEDERACION DE BASQUETBOL DEL AREA METROPOLITANA', PartidosJugados: 14 - (i % 4), PuntosTotales: 200 - i * 15,
    MinutosPorPartido: 25 - i, PuntosPorPartido: 15.2 - i * 1.1, MediaPuntos: 15.2 - i * 1.1, NombreEquipo: EQUIPOS[i % 8].toUpperCase(), Temporada: '2026',
  };
}

function ranking(jugadores: boolean, factor = 1) {
  return Array.from({ length: 10 }, (_, i) => ({
    Equipo: EQUIPOS[i % 8].toUpperCase(), EquipoId: equipoId(i % 8), Club: CLUBES[i % 8].toUpperCase(), ClubId: clubId(i % 8),
    Jugador: jugadores ? JUG[i] : null, JugadorId: jugadores ? jugId(i) : null, ComponenteClubId: null,
    Partidos: 14, Total: Math.round((300 - i * 20) * factor), Media: +(((300 - i * 20) * factor) / 14).toFixed(1), Escudo: null, Foto: null,
  }));
}

function lineaBox(eq: number, i: number, r: () => number) {
  const c2 = Math.round(r() * 6), t2 = c2 + Math.round(r() * 5), c3 = Math.round(r() * 3), t3 = c3 + Math.round(r() * 4), c1 = Math.round(r() * 4), t1 = c1 + Math.round(r() * 2);
  const ro = Math.round(r() * 3), rd = Math.round(r() * 6);
  return {
    idequipo: 100 + eq, equipo: EQUIPOS[eq], componente_id: hex(`co${eq}-${i}`), nombre: JUG[(i + eq * 3) % 10], dorsal: String(4 + i * 2),
    capitan: i === 0, quintetotitular: i < 5, puntos: c1 + c2 * 2 + c3 * 3, tiro1p: t1, tiro2p: t2, tiro3p: t3, canasta1p: c1, canasta2p: c2, canasta3p: c3,
    tiro1Fallado: t1 - c1, tiro2Fallado: t2 - c2, tiro3Fallado: t3 - c3, porcentaje1p: 0, porcentaje2p: 0, porcentaje3p: 0,
    rebotedefensivo: rd, reboteofensivo: ro, rebotes: ro + rd, asistencias: Math.round(r() * 5), perdidas: Math.round(r() * 4),
    recuperaciones: Math.round(r() * 4), taponescometidos: Math.round(r() * 2), taponesrecibidos: 0, faltascometidas: Math.round(r() * 4),
    faltasrecibidas: 1, valoracion: Math.round(r() * 20) - 2, masMenos: Math.round(r() * 30) - 15, milisegundos_jugados: 0, tiempo_jugado: `${10 + Math.round(r() * 25)}:00`,
  };
}

function cabecera(vivo: boolean) {
  return {
    tipo_acta: 'ESTADÍSTICAS', estado_partido: vivo ? 'EN JUEGO' : 'FINALIZADO', idlocal: 100, local: 'ITALIANO B', color_local: '#0b5bd3',
    idvisitante: 102, visitante: 'RACING ANEXO', color_visitante: '#f28c28', tanteo_local: 67, tanteo_visitante: 58,
    numperiodos: 4, periodos: [[14, 5], [18, 20], [17, 15], [18, 18]].map(([l, v], i) => ({ periodo: i + 1, tanteo_periodo_local: l, tanteo_periodo_visitante: v })),
    IdClubLocalEncriptado: clubId(0), IdClubVisitanteEncriptado: clubId(2),
  };
}

function acciones() {
  const r = rnd(3);
  const tipos = ['CANASTA-2P', 'TIRO2-FALLADO', 'REBOTE-DEFENSIVO', 'CANASTA-3P', 'ASISTENCIA', 'PERDIDA', 'RECUPERACION', 'FALTA-COMETIDA', 'CANASTA-1P', 'TIRO3-FALLADO'];
  let pl = 0, pv = 0;
  const out: any[] = [];
  let id = 1;
  for (let per = 1; per <= 4; per++) {
    out.push({ autoincremental_id: id++, numero_periodo: per, tiempo_partido: '00:10:00.0', accion_tipo: per === 1 ? 'INICIO-PARTIDO' : 'INICIO-PERIODO', equipo_id: -1, dorsal: '-1', componente_id: '-1', puntos_local: pl, puntos_visitante: pv });
    for (let k = 0; k < 25; k++) {
      const local = r() > 0.5;
      const t = tipos[Math.floor(r() * tipos.length)];
      if (t.startsWith('CANASTA')) { const p = Number(t.at(-2)); local ? (pl += p) : (pv += p); }
      const seg = 600 - k * 24;
      out.push({ autoincremental_id: id++, numero_periodo: per, tiempo_partido: `00:${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}.0`, accion_tipo: t, equipo_id: local ? 100 : 102, dorsal: String(4 + Math.floor(r() * 8) * 2), componente_id: '1', puntos_local: pl, puntos_visitante: pv });
    }
    out.push({ autoincremental_id: id++, numero_periodo: per, tiempo_partido: '00:00:00.0', accion_tipo: per === 4 ? 'FINAL-PARTIDO' : 'FINAL-PERIODO', equipo_id: -1, dorsal: '-1', componente_id: '-1', puntos_local: pl, puntos_visitante: pv });
  }
  return out;
}

function tiros() {
  const r = rnd(11);
  return Array.from({ length: 110 }, (_, i) => {
    const local = i % 2 === 0;
    const ang = (r() - 0.5) * Math.PI;
    const dist = 5 + r() * 70;
    const bx = 15.75 + Math.cos(ang) * dist, by = 75 + Math.sin(ang) * dist;
    const x = local ? bx : 280 - bx;
    return {
      equipo_id: local ? 100 : 102, local, componente_id: String(local ? 1 + (i % 5) : 11 + (i % 5)), dorsal: String(4 + (i % 5) * 2), numero_periodo: 1 + (i % 4),
      accion_tipo: dist > 67 ? (r() > 0.6 ? 'CANASTA-3P' : 'TIRO3-FALLADO') : r() > 0.5 ? 'CANASTA-2P' : 'TIRO2-FALLADO',
      posicion_x: `${((x / 280) * 100).toFixed(2)}%`, posicion_y: `${(Math.min(98, Math.max(2, (by / 150) * 100))).toFixed(2)}%`, zona: '', metido: 0, fallado: 0, icono: '',
    };
  }).map((t) => ({ ...t, metido: t.accion_tipo.startsWith('CANASTA') ? 1 : 0, fallado: t.accion_tipo.startsWith('CANASTA') ? 0 : 1 }));
}

const estEquipo = (id: number, k: number) => ({
  equipo_id: id, rebotes: 44 - k * 7, asistencias: 12 - k * 3, taponescometidos: 2, recuperaciones: 16 - k * 10, canasta1p: 13 + k, tiro1p: 26 - k * 6, porcentaje1p: 50,
  canasta2p: 24 - k * 11, tiro2p: 48 - k * 17, porcentaje2p: 50, canasta3p: 2 + k * 4, tiro3p: 24 + k, porcentaje3p: 8, canastatirodecampo: 26 - k * 7, tirosdecampo: 72 - k * 16,
  porcentajetirosdecampo: 36, perdidas: 13 + k * 10, faltascometidas: 19 - k * 2,
});

export async function mockApi(endpoint: string, p: Record<string, string>): Promise<any> {
  await new Promise((r) => setTimeout(r, 150));
  const a = p.accion;
  const ps = partidos();
  switch (endpoint) {
    case 'busqueda': {
      const q = (p.texto || '').toLowerCase();
      if (a === 'buscarEquipo') return ok({ equipos: EQUIPOS.map((_, i) => equipo(i)).filter((e) => e.Nombre.toLowerCase().includes(q) || q.length >= 3), numeroMaximoResultados: 20 });
      if (a === 'buscarJugador') return ok({ jugadores: JUG.map((_, i) => jugador(i)).slice(0, 6), numeroMaximoResultados: 20 });
      if (a === 'buscarClub') return ok({ clubes: CLUBES.slice(0, 3).map((c, i) => ({ Id: clubId(i), IdClub: i, NombreClub: c.toUpperCase(), NombreDelegacion: 'FEDERACION DE BASQUETBOL DEL AREA METROPOLITANA', Escudo: null })), numeroMaximoResultados: 20 });
      if (a === 'buscarCategoria') return ok({ categorias: [{ Id: CAT, IdCompeticionCategoria: 5075, NombreCategoria: 'LIGA PROXIMO MASCULINO', NombreCompeticion: 'FORMATIVAS 2026', NombreDelegacion: 'FEDERACION DE BASQUETBOL DEL AREA METROPOLITANA' }], numeroMaximoResultados: 20 });
      if (a === 'buscarPartido') return ok({ partidos: ps.slice(0, 5), numeroMaximoResultados: 20 });
      break;
    }
    case 'categoria':
      if (a === 'detalleCategoria') return ok({ categoria: { Id: CAT, IdCompeticionCategoria: 5075, NombreCategoria: 'LIGA PROXIMO MASCULINO', NombreCompeticion: 'FORMATIVAS 2026', NombreDelegacion: 'FEDERACION DE BASQUETBOL DEL AREA METROPOLITANA' } });
      if (a === 'fasesGrupos') return FASES;
      if (a === 'horariosJornadas') return ok({ jornadaActual: 5, partidos: ps });
      if (a === 'clasificacion') return ok({ clasificacion: EQUIPOS.map((n, i) => ({ IdEquipo: equipoId(i), Posicion: i + 1, PartidosJugados: 14, PartidosGanados: 14 - i * 2 > 0 ? 14 - i * 2 : 1, PartidosPerdidos: Math.min(13, i * 2), Puntos: 28 - i * 2, Escudo: null, NombreEquipo: n.toUpperCase(), CocienteVictorias: (14 - i * 2) / 14 })) });
      if (a === 'estadisticaEquipo') return ok({ tipo_acta: 'ESTADÍSTICAS', EquiposPuntos: ranking(false, 4), EquiposValoracion: ranking(false, 4.5), EquiposRebotes: ranking(false, 2), EquiposAsistencia: ranking(false, 0.8), EquiposRecuperaciones: ranking(false, 0.7), EquiposTapones: ranking(false, 0.2), EquiposTirosLibres: ranking(false, 0.9), EquiposCanastasDos: ranking(false, 1.5), EquiposCanastasTres: ranking(false, 0.4), EquiposMasMenos: ranking(false, 0) });
      if (a === 'estadisticaJugadores') return ok({ tipo_acta: 'ESTADÍSTICAS', DatosTupla: ranking(true, p.ventana === 'Puntos' ? 1 : 0.4), DatosTripla: [] });
      break;
    case 'equipo': {
      const i = Math.max(0, EQUIPOS.findIndex((_, k) => equipoId(k) === p.id_equipo));
      if (a === 'detalleEquipo') {
        if (p.id_equipo === hex('x-old')) return ok({ equipo: { ...equipo(0), Id: hex('x-old'), Competicion: 'TORNEO APB APERTURA 2026', PartidosJugados: 0 }, jornadas: null });
        return ok({ equipo: { ...equipo(i), PartidosJugados: 0, PartidosGanados: 0, PartidosPerdidos: 0 }, jornadas: null });
      }
      if (a === 'fasesGrupos') return ok({ ...FASES, faseActual: hex('f1'), grupoActual: hex('g1') });
      if (a === 'horariosJornadas') {
        if (p.id_equipo === hex('x-old')) {
          // Torneo Apertura: mismos cruces 5 meses antes, todos terminados.
          return ok({ jornadaActual: 7, partidos: ps.map((x) => {
            const d = new Date(Number(/\d+/.exec(x.FechaHora)![0]) - 150 * 86400_000);
            return { ...x, IdPartido: x.IdPartido + 'AA', Estado: 'Terminado', Fecha: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`, FechaHora: `/Date(${d.getTime()})/`,
              Resultados: x.Resultados?.ResultadoLocal ? x.Resultados : { ResultadoLocal: '40', ResultadoVisitante: '38', ResultadosPeriodo: [] } };
          }) });
        }
        return ok({ jornadaActual: 5, partidos: ps });
      }
      if (a === 'clasificacion') return mockApi('categoria', { accion: 'clasificacion' });
      if (a === 'jugadores') return ok({ misjugadores: JUG.map((_, k) => jugador(k)), opcion: [] });
      break;
    }
    case 'jugador': {
      const i = Math.max(0, JUG.findIndex((_, k) => jugId(k) === p.id_jugador));
      if (a === 'detalleJugador') return ok({ jugador: jugador(i), equipo: equipo(i % 8), equiposJugador: [{ IdEquipo: equipoId(i % 8), NombreEquipo: EQUIPOS[i % 8].toUpperCase() }, { IdEquipo: equipoId((i + 1) % 8), NombreEquipo: EQUIPOS[(i + 1) % 8].toUpperCase() + ' (JUVENILES)' }], idComponenteClub: hex('cc'), idTemporadaActual: hex('t') });
      if (a === 'datosGlobalesJugadorEquipo') return ok({ tipoActa: 'ESTADÍSTICAS', minutosMediaJugador: 23.2, minutosMedia: 19.4, PuntosMediaJugador: 14.9, PuntosMedia: 6.2, ValoracionMediaJugador: 17.7, ValoracionMedia: 5.6, RebotesMediaJugador: 8.6, RebotesMedia: 4, RebotesOfensivosMediaJugador: 3.4, RebotesOfensivosMedia: 1.1, AsistenciasMediaJugador: 2.1, AsistenciasMedia: 1.3, TirosTripleMediaJugador: 0.9, TirosTripleMedia: 0.5, TirosLibresMediaJugador: 2.47, TirosLibresMedia: 0.96, TaponesCometidoMediaJugador: 0.8, TaponesCometidoMedia: 0.2 });
      if (a === 'datosMediasJugadorPartidos') return ok({ listaDatosPartido: ps.filter((x) => x.Estado === 'Terminado' && (x.NombreEquipoLocal === EQUIPOS[i % 8].toUpperCase() || x.NombreEquipoVisitante === EQUIPOS[i % 8].toUpperCase())).map((x, k) => ({ Local: k % 2 === 0, Valoracion: 18 - k, MasMenos: 12 - k * 3, Puntos: 17 - k, TirosLibresAnotados: 4, TirosCampoAnotados: 5, TirosTripleAnotados: 1, TirosLibresTotales: 7, TirosCampoTotales: 9, TirosTripleTotales: 3, RebotesTotal: '9', Asistencia: '2', Recuperaciones: '1', Perdidas: '3', FaltaCometida: 3, NombreEquipoRival: x.NombreEquipoVisitante, IdEquipoRival: equipoId(1), FechaPartido: x.Fecha, TiempoJuego: '23:37', IdPartido: x.IdPartido })) });
      break;
    }
    case 'club': {
      const i = Math.max(0, CLUBES.findIndex((_, k) => clubId(k) === p.id_club));
      if (a === 'equipos') return ok({ equipos: [
        { ...equipo(0), Categoria: 'MINI MIXTO', Competicion: 'TORNEO APB CLAUSURA 2026', PartidosJugados: 0 },
        { ...equipo(0), Id: hex('x-old'), Categoria: 'MINI MIXTO', Competicion: 'TORNEO APB APERTURA 2026', PartidosJugados: 0 },
        { ...equipo(3), Nombre: 'ITALIANO B', Categoria: 'INFANTILES MASCULINO', Competicion: 'TORNEO APB CLAUSURA 2026', PartidosJugados: 0 },
        { ...equipo(0), Id: equipoId(0) + '00', Categoria: 'PRE MINI MIXTO', Competicion: 'TORNEO APB CLAUSURA 2026', PartidosJugados: 0 },
        { ...equipo(0), Id: equipoId(0) + '0000', Categoria: 'MAYORES MASCULINO', Competicion: 'TORNEO APB CLAUSURA 2026', PartidosJugados: 0 },
      ], NombreClub: CLUBES[i].toUpperCase(), Escudo: null, NombreDelegacion: 'FEDERACION DE BASQUETBOL DE ENTRE RIOS' });
      if (a === 'partidosClub') return ok({ mispartidos: ps.filter((x) => x.Estado !== 'Terminado').slice(0, 5) });
      break;
    }
    case 'envivo/partido': {
      if (ps.some((x) => x.IdPartido === p.id_partido && x.Estado === 'No comenzado')) return ok({ partido: { local: '', visitante: '' }, envivo: null });
      const vivo = p.id_partido === partidoId(6, 0);
      const ac = acciones();
      return ok({ partido: cabecera(vivo), envivo: { historialacciones: ac, jugadoresenpistalocal: [], jugadoresenpistavisitante: [] } });
    }
    case 'envivo/estadisticas': {
      const r = rnd(5);
      return ok({ estadisticas: { equipolocal: 'ITALIANO B', entrenadorlocal: 'GRECO, CLAUDIO OMAR', estadisticasequipolocal: Array.from({ length: 10 }, (_, i) => lineaBox(0, i, r)), equipovisitante: 'RACING ANEXO', entrenadorvisitante: 'ORZUZA VEGA, FACUNDO', estadisticasequipovisitante: Array.from({ length: 9 }, (_, i) => lineaBox(2, i, r)) } });
    }
    case 'envivo/mapa-de-tiro':
      return ok({ mapadetiro: { jugadoreslocales: [1, 2, 3, 4, 5].map((k) => ({ idequipo: 100, componente_id: String(k), nombre: JUG[k], dorsal: String(2 + k * 2) })), jugadoresvisitantes: [11, 12, 13, 14, 15].map((k) => ({ idequipo: 102, componente_id: String(k), nombre: JUG[k - 10], dorsal: String(2 + (k - 10) * 2) })), estadiscasequipolocal: estEquipo(100, 0), estadiscasequipovisitante: estEquipo(102, 1), tiros: tiros() } });
    case 'envivo/comparativa': {
      const r = rnd(9);
      let l = 0, v = 0;
      const ml: number[] = [], mv: number[] = [];
      for (let m = 0; m < 40; m++) { l += Math.round(r() * 3.4); v += Math.round(r() * 3); ml.push(l); mv.push(v); }
      return ok({ comparativa: { minutos: Array.from({ length: 40 }, (_, i) => i + 1), EstadisticasEquipoLocal: { marcador_minuto: ml }, EstadisticasEquipoVisitante: { marcador_minuto: mv } } });
    }
  }
  return { resultado: 'error', error: 'Sin datos de ejemplo para ' + endpoint + ' ' + (a ?? '') };
}
