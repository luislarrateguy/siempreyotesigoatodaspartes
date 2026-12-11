# Arquitectura

## Resumen

```
 Navegador (SPA React)                 Cloudflare Pages                    Indalweb
 ┌──────────────────────┐   /api/*   ┌──────────────────────────┐  POST  ┌──────────────────────┐
 │ UI + router (URL)    │ ─────────▶ │ Pages Function (proxy)   │ ─────▶ │ appaficioncabb       │
 │ TanStack Query (RAM) │            │ - credencial compartida  │        │ .indalweb.net/*.ashx │
 │ localStorage:        │ ◀───────── │ - caché por endpoint     │ ◀───── │                      │
 │  favoritos, recientes│   JSON     │ - limpia la respuesta    │  JSON  │                      │
 └──────────────────────┘            └──────────────────────────┘        └──────────────────────┘
          │  <img src>  (escudos/fotos, GET públicas, directo a Indalweb)            ▲
          └──────────────────────────────────────────────────────────────────────────┘
```

Una sola cosa para deployar: un proyecto de **Cloudflare Pages** con la SPA estática + una **Pages Function** en `/api/*` (es un Worker, mismo plan gratis).

Hay un **modo directo** (`VITE_API_MODE=direct`) donde la SPA llama a Indalweb sin proxy (CORS lo permite). Sirve para GitHub Pages o para desarrollo, pero cada navegador registra su propio dispositivo y no hay caché compartida.

## Dónde vive cada estado

| Estado | Dónde | Por qué |
|---|---|---|
| Qué estoy mirando: entidad, pestaña, fase, grupo, jornada | **URL** (`/equipo/:id?tab=partidos&fase=…`) | Compartible, botón atrás funciona, recargar no pierde nada |
| Respuestas de la API | **TanStack Query** en memoria | Navegación instantánea al volver, deduplica pedidos |
| Favoritos (equipos, jugadores, categorías, clubes) | **localStorage** con un snapshot (nombre, escudo, categoría) | No hace falta cuenta; se muestran al instante sin llamar a la API. No usamos `misequipos.ashx` (favoritos del lado de ellos) |
| Recientes | **localStorage** (últimas 15 entidades) | Atajos en la home |
| Credencial de la API (`id_dispositivo` + `key`) | **Proxy**: KV de Cloudflare (`id_dispositivo`) + memoria/KV (`key`, vence en 1 h) | Un solo "dispositivo" para todos los usuarios; el navegador nunca ve la key |
| | Modo directo: localStorage (id) + sessionStorage (key) | Igual que la app original |
| Respuestas cacheadas compartidas | **Cache API** de Cloudflare (por datacenter) | Reduce llamadas a Indalweb |

## Caché (TTL)

El proxy cachea por `endpoint + accion + parámetros` (sin credenciales). El cliente usa los mismos tiempos como `staleTime`.

| Datos | TTL proxy | Cliente |
|---|---|---|
| Búsquedas | 10 min | 10 min |
| Estructura de categoría (detalle, fases, jornadas) | 6 h | 1 h |
| Partidos, clasificación y estadísticas de categoría/equipo | 3 min | 2 min |
| Ficha de equipo/jugador/club, plantel | 15 min | 10 min |
| Partido **finalizado** (acta, mapa, etc.) | 7 días | ∞ |
| Partido **en juego** | 10 s | refresco automático cada 15 s |
| Imágenes | las sirve Indalweb (max-age 4 h) | navegador |

El proxy decide el TTL de un partido mirando `estado_partido` en la respuesta.

## Proxy (Pages Function)

- `POST /api/:endpoint` con form o JSON de parámetros **sin** credenciales; lista blanca de endpoints y acciones de solo lectura.
- Agrega `id_dispositivo` y `key`; si no hay dispositivo, lo registra una vez (`plataforma=web`) y lo guarda en KV.
- Renueva la key con `accion=acceso` cuando vence (55 min) o cuando la respuesta dice que es inválida (reintenta 1 vez).
- Quita de la respuesta `key`, `id_dispositivo`, `ruta`, `publicidad`.
- Sin KV configurado funciona igual, pero registra un dispositivo por instancia (aviso en el log).

## Frontend

- React + Vite + TypeScript, React Router, TanStack Query. Sin librería de UI: CSS propio, mobile-first, modo oscuro automático.
- `src/api/`: tipos de la API + cliente (`proxy` o `direct`) + normalización (fechas `/Date(…)/`, números que vienen como string).
- Navegación pensada para saltar: todo nombre de equipo, club, jugador, categoría o partido es un link.
- Home = favoritos + recientes + búsqueda unificada (los 5 tipos a la vez).
