export type EmailPurpose = 'signup' | 'signin' | 'link'

export interface EmailCodeRequest {
  ok: boolean
  message?: string
  expiresIn?: number
  inboxUrl?: string
}

export interface EmailHealth {
  configured: boolean
  provider: 'smtp' | 'resend' | null
  from: string | null
  inboxUrl: string | null
}

const OFFLINE_MESSAGE = 'Email verification needs the local server. Start the app with npm run dev:live.'

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error(OFFLINE_MESSAGE)
  }
  const data = await response.json().catch(() => ({})) as Record<string, unknown>
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Email verification failed. Try again.')
  return data
}

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase()
}

export function validateEmail(value: string): string | null {
  const email = normaliseEmail(value)
  if (email.length < 5 || email.length > 254) return 'Enter a valid email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Enter a valid email address.'
  return null
}

export async function requestEmailCode(email: string, purpose: EmailPurpose): Promise<EmailCodeRequest> {
  try {
    const data = await post('/api/auth/email/request', { email: normaliseEmail(email), purpose })
    return {
      ok: true,
      expiresIn: typeof data.expiresIn === 'number' ? data.expiresIn : 600,
      inboxUrl: typeof data.inboxUrl === 'string' ? data.inboxUrl : undefined,
    }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Could not send the code.' }
  }
}

export async function getEmailHealth(): Promise<EmailHealth | null> {
  try {
    const response = await fetch('/api/auth/email/health', { headers: { Accept: 'application/json' } })
    if (!response.ok) return null
    const data = await response.json() as { configured?: unknown; provider?: unknown; from?: unknown; inboxUrl?: unknown }
    return {
      configured: data.configured === true,
      provider: data.provider === 'smtp' || data.provider === 'resend' ? data.provider : null,
      from: typeof data.from === 'string' ? data.from : null,
      inboxUrl: typeof data.inboxUrl === 'string' ? data.inboxUrl : null,
    }
  } catch {
    return null
  }
}

export async function verifyEmailCode(email: string, code: string): Promise<{ ok: boolean; message?: string }> {
  try {
    await post('/api/auth/email/verify', { email: normaliseEmail(email), code })
    return { ok: true }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Could not verify the code.' }
  }
}
