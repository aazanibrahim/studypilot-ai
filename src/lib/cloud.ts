/**
 * Optional Supabase connection for live shared data.
 *
 * Turned on by VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (the anon/publishable key is public by
 * design; Row Level Security in supabase/schema.sql decides what it can do). Never put the
 * service_role key in the app. Without these variables StudyPilot stays fully local.
 *
 * Sign-in: the same username + PIN become a Supabase login behind the scenes. No real email is
 * collected: the login address is `<username>@<VITE_SUPABASE_EMAIL_DOMAIN>` (a reserved test domain
 * by default), so "Confirm email" must be off in Supabase → Authentication → Sign In / Providers → Email.
 */
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import type { CloudDocs } from './cloudDocs'

const URL_ = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
export const CLOUD_SPACE = (import.meta.env.VITE_SUPABASE_SPACE ?? 'demo-school').trim() || 'demo-school'
const EMAIL_DOMAIN = (import.meta.env.VITE_SUPABASE_EMAIL_DOMAIN ?? 'studypilot.test').trim() || 'studypilot.test'
const TABLE = 'studypilot_docs'

export const cloudConfigured = Boolean(URL_ && KEY)

let client: SupabaseClient | null = null
export function cloud(): SupabaseClient | null {
  if (!cloudConfigured) return null
  if (!client) {
    client = createClient(URL_, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'studypilot:cloud-auth:v1' },
    })
  }
  return client
}

/** A random id for this browser tab, so it can ignore its own changes when they come back live. */
export const CLIENT_ID = Math.random().toString(36).slice(2) + Date.now().toString(36)

export function cloudEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`
}

/** Supabase needs 6+ characters; the PIN is wrapped so a 4-character PIN still works. */
export function cloudPassword(username: string, pin: string): string {
  return `studypilot:${username.trim().toLowerCase()}:${pin}`
}

export type CloudAuthResult = { ok: true; profileId: string | null } | { ok: false; message: string }

/**
 * Signs in to the cloud with username + PIN. With `createIfMissing` (only used after the PIN was
 * already checked on this device) a missing cloud login is created and tagged with the profile id.
 */
export async function cloudSignIn(username: string, pin: string, opts: { createIfMissing?: { profileId: string } } = {}): Promise<CloudAuthResult> {
  const sb = cloud()
  if (!sb) return { ok: false, message: 'Cloud sync is not set up.' }
  const email = cloudEmail(username)
  const password = cloudPassword(username, pin)
  const signedIn = await sb.auth.signInWithPassword({ email, password })
  if (!signedIn.error && signedIn.data.user) {
    const profileId = (signedIn.data.user.user_metadata?.profile_id as string | undefined) ?? null
    if (!profileId && opts.createIfMissing) await sb.auth.updateUser({ data: { profile_id: opts.createIfMissing.profileId } })
    return { ok: true, profileId: profileId ?? opts.createIfMissing?.profileId ?? null }
  }
  if (!opts.createIfMissing) return { ok: false, message: 'Wrong username or PIN, or this account is not in the cloud yet.' }
  const created = await sb.auth.signUp({ email, password, options: { data: { profile_id: opts.createIfMissing.profileId } } })
  if (created.error) {
    const taken = /already registered|already exists/i.test(created.error.message)
    return { ok: false, message: taken ? 'This username is already used in the cloud with a different PIN.' : `Cloud sign-up failed: ${created.error.message}` }
  }
  if (!created.data.session) return { ok: false, message: 'Cloud sign-up needs "Confirm email" turned off in Supabase.' }
  return { ok: true, profileId: opts.createIfMissing.profileId }
}

export async function cloudSignOut(): Promise<void> {
  await cloud()?.auth.signOut().catch(() => undefined)
}

export async function cloudChangePin(username: string, nextPin: string): Promise<void> {
  const sb = cloud()
  if (!sb) return
  const { data } = await sb.auth.getSession()
  if (!data.session) return
  await sb.auth.updateUser({ password: cloudPassword(username, nextPin) }).catch(() => undefined)
}

export async function fetchAllDocs(): Promise<CloudDocs> {
  const sb = cloud()
  if (!sb) return {}
  const { data, error } = await sb.from(TABLE).select('key, data').eq('space', CLOUD_SPACE)
  if (error) throw new Error(error.message)
  const docs: CloudDocs = {}
  for (const row of data ?? []) docs[row.key as string] = row.data
  return docs
}

export async function fetchDoc(key: string): Promise<{ found: boolean; data?: unknown }> {
  const sb = cloud()
  if (!sb) return { found: false }
  const { data, error } = await sb.from(TABLE).select('data').eq('space', CLOUD_SPACE).eq('key', key).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? { found: true, data: data.data } : { found: false }
}

export async function upsertDocs(docs: CloudDocs): Promise<void> {
  const sb = cloud()
  const rows = Object.entries(docs).map(([key, data]) => ({ space: CLOUD_SPACE, key, data, client_id: CLIENT_ID }))
  if (!sb || !rows.length) return
  const { error } = await sb.from(TABLE).upsert(rows, { onConflict: 'space,key' })
  if (error) throw new Error(error.message)
}

export async function deleteDocs(keys: string[]): Promise<void> {
  const sb = cloud()
  if (!sb || !keys.length) return
  const { error } = await sb.from(TABLE).delete().eq('space', CLOUD_SPACE).in('key', keys)
  if (error) throw new Error(error.message)
}

/** Calls back with the key of every document another device adds, changes or removes. */
export function subscribeDocs(onChange: (key: string, kind: 'upsert' | 'delete', fromThisTab: boolean) => void): () => void {
  const sb = cloud()
  if (!sb) return () => undefined
  const channel: RealtimeChannel = sb
    .channel(`studypilot-${CLOUD_SPACE}-${CLIENT_ID}`)
    // No server-side filter: Supabase cannot filter delete events, so the space is checked here.
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, (payload) => {
      const row = (payload.eventType === 'DELETE' ? payload.old : payload.new) as { space?: string; key?: string; client_id?: string }
      if (!row?.key || row.space !== CLOUD_SPACE) return
      onChange(row.key, payload.eventType === 'DELETE' ? 'delete' : 'upsert', row.client_id === CLIENT_ID)
    })
    .subscribe()
  return () => { void sb.removeChannel(channel) }
}
