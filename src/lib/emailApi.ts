export type EmailPurpose = 'signup' | 'signin' | 'link'

export interface EmailCodeRequest {
  ok: boolean
  message?: string
  devCode?: string
  delivery?: 'email' | 'dev'
  expiresIn?: number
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
      devCode: typeof data.devCode === 'string' ? data.devCode : undefined,
      delivery: data.delivery === 'dev' ? 'dev' : 'email',
      expiresIn: typeof data.expiresIn === 'number' ? data.expiresIn : 600,
    }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Could not send the code.' }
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
