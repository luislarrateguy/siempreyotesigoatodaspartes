/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "proxy" (default, usa /api), "direct" (llama a Indalweb desde el navegador) o "mock" (datos de ejemplo). */
  readonly VITE_API_MODE?: 'proxy' | 'direct' | 'mock';
}
