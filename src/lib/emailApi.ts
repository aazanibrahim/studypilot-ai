/** Browser client for the StudyPilot server's email-code endpoints (server/email.mjs). */

export type EmailPurpose = 'link' | 'reset'

export interface EmailHealth {
  available: boolean
  /** "smtp" sends real emails; "local" shows the code on screen (no SMTP configured). */
  mode: 'smtp' | 'local' | 'offline'
}

export interface SendCodeResult {
  error: string | null
  /** Only in local mode: the code, shown on screen because no email was sent. */
  devCode?: string
  mode?: 'smtp' | 'local'
}

const OFFLINE = 'Email codes need the StudyPilot server. Start it with "npm run dev:live" (or "npm run server").'

async function post(path: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

export async function emailHealth(): Promise<EmailHealth> {
  try {
    const res = await fetch('/api/email/health', { headers: { Accept: 'application/json' } })
    if (!res.ok) return { available: false, mode: 'offline' }
    const data = await res.json()
    return { available: true, mode: data.mode === 'smtp' ? 'smtp' : 'local' }
  } catch {
    return { available: false, mode: 'offline' }
  }
}

export async function sendEmailCode(email: string, purpose: EmailPurpose): Promise<SendCodeResult> {
  try {
    const { status, data } = await post('/api/email/send-code', { email, purpose })
    if (status === 404 || status >= 500 && !data.error) return { error: OFFLINE }
    if (status !== 200) return { error: typeof data.error === 'string' ? data.error : 'The code could not be sent.' }
    return { error: null, mode: data.mode === 'smtp' ? 'smtp' : 'local', devCode: typeof data.devCode === 'string' ? data.devCode : undefined }
  } catch {
    return { error: OFFLINE }
  }
}

export async function verifyEmailCode(email: string, code: string, purpose: EmailPurpose): Promise<string | null> {
  try {
    const { status, data } = await post('/api/email/verify', { email, code, purpose })
    if (status === 404) return OFFLINE
    if (status !== 200 || data.verified !== true) return typeof data.error === 'string' ? data.error : 'That code did not work.'
    return null
  } catch {
    return OFFLINE
  }
}
