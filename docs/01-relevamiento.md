# Relevamiento de la app CABB (v4.0.44)

App oficial "CABB" (`com.indalweb.aficionCABB`), desarrollada por Indalweb (España). Es una app **Ionic/Angular empaquetada con Cordova**: todo el frontend es JavaScript (ofuscado) dentro de `assets/www`. El backend es ASP.NET (`.ashx`) en `appaficioncabb.indalweb.net`. Indalweb usa el mismo producto para varias federaciones (FAB, FBM, FEGABA, FUBB, Venezuela…).

## Pantallas (rutas Angular)

| Ruta | Qué muestra | Pestañas |
|---|---|---|
| `inicio` | Home: "Mis equipos", "Mis jugadores", "Equipos de mi club" (si hay login), banner premium | — |
| `principal` / `seleccion-equipo-componente` | Asistente de primera vez: Federación → Competición → Categoría → Club → Equipo (→ Jugador) para agregar favoritos | — |
| `buscador/:id` | Buscador con 5 modos separados: Partidos, Equipos, Jugadores, Clubes, Categorías (paginado de a 20) | — |
| `competicion/:id` | Categoría de una competición | Partidos (por jornada o entre fechas), Clasificación, Equipos, Est. equipo, Est. jugador, Mejores jugadores (por jornada) |
| `equipo/:id` | Equipo | Partidos (por jornada o entre fechas), Clasificación, Jugadores |
| `jugador/:id` | Jugador | Medias (vs. promedio de la categoría), Partidos (partido a partido) |
| `club/:id` | Club | Equipos, Partidos (próximos N días) |
| `partido/:id` | Partido | En vivo (play-by-play + en pista), Estadísticas (box score), Mejores jugadores, Mapa de tiro, Comparativa (marcador minuto a minuto), Videos, Entrenador (solo logueados) |
| `proximos-partidos` | Próximos partidos de favoritos | — |
| `noticias`, `noticia` | Feed XML (desactivado para CABB) | — |
| `login`, `zona-usuarios`, `registrar`, `verificacion` | Zona de clubes/licencias con usuario y clave, registro con email | — |
| `configuracion`, `aviso-legal` | Idioma, notificaciones, publicidad, legales | — |

## Problemas de navegación observados en el código

- **Lineal / en cascada**: para seguir algo hay que pasar por el asistente Federación → Competición → Categoría → Club → Equipo. El combo de competiciones hoy devuelve "Información aún no disponible" para las 40 federaciones, así que el asistente está roto y solo queda el buscador.
- **Buscador fragmentado**: 5 búsquedas separadas, cada una con su pantalla.
- **Estado en memoria**: los parámetros de navegación (fase, grupo, jornada, pestaña) no están en la URL → no se puede compartir, ni volver atrás al mismo lugar.
- **Pocos cruces**: desde un partido no se llega al equipo; desde una estadística de jugador no siempre se llega al jugador.
- **Fase por defecto**: muchas categorías devuelven `faseActual: null`, y la app queda sin datos hasta que el usuario elige la fase a mano.
- **Publicidad**: AdMob (banner + intersticial + recompensa) y AdSense/Publift, configurados por el servidor en el registro del dispositivo. Premium por suscripción para quitarla.

## Datos disponibles (validado contra el servidor real, dic-2026)

- Búsquedas: equipos, jugadores, clubes, categorías, partidos.
- Categoría: fases → grupos → rondas; jornadas; partidos (con resultado por cuarto); clasificación; ranking de equipos (puntos, valoración, +/-, rebotes, asistencias, tapones, recuperaciones, TL, dobles, triples); ranking de jugadores por estadística; mejores jugadores por jornada.
- Equipo: ficha (PJ/PG/PP, promedio a favor y en contra), fases, partidos, clasificación, plantel con minutos y puntos por partido.
- Jugador: ficha, medias del jugador vs. media de la categoría, línea partido a partido.
- Club: equipos (todas las categorías), partidos de los próximos días.
- Partido: acta completa (box score), play-by-play (≈500 acciones), quinteto en pista, cuartos, mejores jugadores, mapa de tiro con coordenadas, marcador minuto a minuto, videos.
- Imágenes: escudos y fotos por `imagenes.ashx` (GET, públicas, caché 4 h).

Detalle técnico de endpoints: ver `03-api.md`.

## Usuario objetivo: padres y familias

La mayoría solo sabe que su hijo juega "en San Benito" o "en la liga de Paraná", y en qué categoría (Mini, Infantiles…). No sabe la federación, ni si el torneo es "TORNEO APB CLAUSURA 2026", ni en qué fase está. Lo que quiere ver: el último resultado, el próximo partido (cuándo y dónde) y los números del chico.

Por eso la web:
- Entra por **jugador** (apellido) o **club**, nunca por federación/competición/fase.
- En el jugador muestra arriba el último partido con su línea (pts, reb, ast, min) y el próximo con dirección y "Cómo llegar".
- En el club agrupa por **categoría**; los torneos ya terminados (Apertura) quedan plegados.
- "Seguir" deja todo eso en la pantalla de inicio.
- Los partidos sin acta de estadísticas (Mini) muestran igual resultado, cuartos, fecha y cancha.
