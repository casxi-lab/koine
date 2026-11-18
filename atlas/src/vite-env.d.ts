/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "1" builds the site with hash history (static hosting without SPA fallback). */
  readonly VITE_HASH_ROUTER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
