# Básquet AR

Web sin publicidad para seguir resultados, posiciones y estadísticas del básquet argentino, usando los mismos datos que la app oficial **CABB**. Proyecto no oficial.

- `docs/01-relevamiento.md`: cómo es la app actual y qué datos ofrece.
- `docs/02-arquitectura.md`: SPA + proxy, dónde vive cada estado, caché.
- `docs/03-api.md`: referencia de la API de Indalweb.

## Estructura

```
src/            SPA (React + Vite + TypeScript)
  api/          cliente, hooks (TanStack Query), tipos, datos de ejemplo
  pages/        Inicio, Buscar, Categoría, Equipo, Jugador, Club, Partido
  components/   piezas compartidas
functions/api/  proxy (Cloudflare Pages Function) → /api/*
shared/         lógica de la API, usada por el proxy y por el modo directo
```

## Desarrollo

```bash
npm install
npm run dev:mock     # datos de ejemplo, sin red
npm run dev:direct   # datos reales, el navegador llama directo a Indalweb
npm run pages:dev    # build + proxy local con wrangler (como en producción)
```

## Publicar en Cloudflare Pages (recomendado)

1. Subí este proyecto a un repo de GitHub.
2. En Cloudflare: **Workers & Pages → Create → Pages → Connect to Git** y elegí el repo.
   - Framework preset: *None*
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Deploy. La función de `functions/api` se publica sola junto con la web.
4. (Recomendado) Crear el KV para que el proxy reutilice siempre el mismo "dispositivo":
   **Workers & Pages → KV → Create namespace** (`CABB_KV`), y en el proyecto de Pages:
   **Settings → Bindings → Add → KV namespace**, variable `CABB_KV` → el namespace creado. Redeploy.
   Sin KV funciona igual, pero registra un dispositivo nuevo cada vez que Cloudflare arranca una instancia.

Plan gratis: 100.000 requests/día a la función (los archivos estáticos no cuentan), con caché por tipo de dato.

## Alternativa: GitHub Pages (sin proxy)

```bash
VITE_BASE=/NOMBRE-DEL-REPO/ npm run build:direct
```
y publicar `dist/` (copiando `index.html` como `404.html` para que funcionen las rutas). En este modo cada navegador registra su propio dispositivo y no hay caché compartida.

## Notas

- Escudos y fotos se cargan directo desde `appaficioncabb.indalweb.net/imagenes.ashx`.
- Favoritos y recientes se guardan en el navegador (localStorage); no hay cuentas.
- El proxy solo permite endpoints de lectura (lista blanca en `shared/indalweb.ts`).
