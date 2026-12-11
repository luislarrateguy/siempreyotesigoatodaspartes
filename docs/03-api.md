# API de Indalweb (CABB) — referencia

Base: `https://appaficioncabb.indalweb.net/` (registro, imágenes, combos) y `…/v2/` (datos).
Todas las llamadas: `POST`, `Content-Type: application/x-www-form-urlencoded`, con `id_dispositivo` y `key`.
Respuesta JSON con `resultado: "correcto" | "error"` y `error: string`. CORS: `Access-Control-Allow-Origin: *`.

Los IDs son strings hex opacos (UTF-16 de un base64), salvo algunos numéricos (`IdEquipoNotificacion`, `idequipo` en el acta). Las fechas vienen como `"/Date(1773511200000)/"` o `"dd/mm/yyyy"`.

## Autenticación

| Llamada | Parámetros | Devuelve |
|---|---|---|
| `dispositivo.ashx` `accion=registrar` | `uid` (UUID), `plataforma` (`web`/`android`/`ios`), `tipo_dispositivo` (`web`/`mobile`/`tablet`), `version` (`40044`) | `id_dispositivo`, `key`, `ruta`, `publicidad`, config |
| `dispositivo.ashx` `accion=acceso` | `uid`, `plataforma`, `tipo_dispositivo`, `id_dispositivo`, `token_push`, `version` | `key` nueva |

La `key` vale 1 h (`tiempoValidezKey = 3600000`). Cualquier respuesta puede traer `key` y `ruta` nuevas.

## Datos (`/v2/`)

### busqueda.ashx
`accion` = `buscarEquipo` | `buscarJugador` | `buscarClub` | `buscarCategoria` | `buscarPartido`, `texto`, `skip` (paginado de 20).
`buscarJugador`: `texto` = apellido (por prefijo) y `nombre` = nombre opcional. "facundo martinez" en `texto` no encuentra nada; `nombre=facundo&texto=martinez` sí. La app prueba las combinaciones.
→ `equipos[]` | `jugadores[]` | `clubes[]` | `categorias[]` | `partidos[]`, `numeroMaximoResultados`.

### categoria.ashx (`id_categoria_competicion` = `Categoria.Id`)
| accion | parámetros extra | devuelve |
|---|---|---|
| `detalleCategoria` | id_categoria_competicion | `categoria` |
| `fasesGrupos` | id_categoria_competicion | `faseActual`, `grupoActual` (pueden ser null), `listaFasesGrupo[]` {IdFase, NombreFase, TipoFase `LIGA`/`PLAYOFF`, Grupos[], Rondas[]} |
| `Jornadas` | id_fase, id_grupo, id_ronda | `JornadaActual`, `ListaJornadas[]` {IdJornada, NumeroJornada, FechaJornada} |
| `horariosJornadas` | id_fase, id_grupo, id_ronda, id_categoria_competicion, fecha_inicial, fecha_final | `jornadaActual`, `partidos[]` (toda la fase) |
| `horariosFecha` | ídem con fechas `dd/mm/yyyy HH:mm` | `partidos[]` |
| `clasificacion` | id_grupo, tipo_fase, jornada, ventana | `clasificacion[]` |
| `estadisticaEquipo` | id_grupo, tipo_fase, jornada, ventana | `EquiposPuntos[]`, `EquiposValoracion[]`, `EquiposMasMenos[]`, `EquiposRebotes[]`, `EquiposAsistencia[]`, `EquiposTapones[]`, `EquiposRecuperaciones[]`, `EquiposTirosLibres[]`, `EquiposCanastasDos[]`, `EquiposCanastasTres[]` |
| `estadisticaJugadores` | id_grupo, tipo_fase, jornada, ventana (`Puntos`, `Rebotes`, `Asistencia`, `Tapones`, `Robos`, `Valoracion`, `TL`, `DosPuntos`, `TresPuntos`) | `DatosTupla[]` (o `DatosTripla[]` para tiro) |
| `mejoresJugadores` | id_grupo, tipo_fase, jornada (IdJornada), ventana | `DatosTupla[]` |

### equipo.ashx (`id_equipo`)
`detalleEquipo` → `equipo` · `fasesGrupos` → como categoría · `horariosJornadas` (id_fase, id_grupo, id_ronda, fechas) → `partidos[]` · `clasificacion` (id_grupo, tipo_fase) → `clasificacion[]` · `jugadores` → `misjugadores[]`.

Ojo:
- `horariosJornadas` de equipo devuelve **todos los partidos del grupo** (ej. 73), no solo los del equipo: hay que filtrar por `NombreEquipoLocal/Visitante`.
- Los partidos de un equipo están repartidos en varias fases ("Fase regular", "Definición C"…), y `faseActual` puede ser la que menos partidos tiene. La app consulta todas.
- `PartidosJugados/Ganados/Perdidos` suele venir en 0; el récord se calcula de los partidos.
- `TipoFase` puede ser `LIGA`, `PLAYOFF` o `CUADRO`. `Estado` puede ser `Terminado`, `No comenzado` o `Comenzado` (a veces queda así en partidos viejos).

### jugador.ashx (`id_jugador`)
`detalleJugador` → `jugador`, `equipo`, `equiposJugador[]`, `idComponenteClub`, `idTemporadaActual` · `datosGlobalesJugadorEquipo` y `datosMediasJugadorPartidos` (con id_equipo, id_componente_club, id_temporada) → medias vs. categoría / `listaDatosPartido[]`.

### club.ashx (`id_club`)
`equipos` → `equipos[]` (todas las categorías y torneos, ej. Apertura y Clausura), `NombreClub`, `Escudo` · `partidosClub` (`dias`) → `mispartidos[]` (vino vacío en clubes con partidos; no es confiable, la app arma la agenda equipo por equipo). El `Id` de `buscarClub` sirve como `id_club`.

### envivo/*.ashx (`id_partido`)
`partido` (cabecera + `envivo.historialacciones[]` + en pista) · `estadisticas` (box score) · `mejores-jugadores` · `mapa-de-tiro` (`tiros[]` con `posicion_x/y` en %, cancha completa horizontal, local ataca a la izquierda) · `comparativa` (marcador minuto a minuto) · `videos`.

### Otros
`imagenes.ashx?tipo=escudo|jugador|jugadorclub&id=…` (GET) · `descargar.ashx?tipo=estadisticas&id=…` (PDF) · `delegaciones.ashx` · `equipos-jugadores.ashx` (combos del asistente; hoy vacíos) · favoritos del servidor (`misequipos`, `misjugadores`, `mispartidos`) · login de clubes (`autenticar`, `misdatos`, `entrenador`, `registro`).
