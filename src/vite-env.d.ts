/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LIVE_AI?: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_SUPABASE_SPACE?: string
  readonly VITE_SUPABASE_EMAIL_DOMAIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
