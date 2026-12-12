/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LIVE_AI?: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
