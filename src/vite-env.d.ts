/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LIVE_AI?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
