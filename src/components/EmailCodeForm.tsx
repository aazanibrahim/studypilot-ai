import { useEffect, useState, type FormEvent } from 'react'
import { MailCheck, Send } from 'lucide-react'
import { emailHealth, sendEmailCode, verifyEmailCode, type EmailHealth, type EmailPurpose } from '../lib/emailApi'
import { validateEmail } from '../lib/auth'
import { Alert, Button, Field, Input } from './ui'

/**
 * Two steps: enter an email and get a 6-digit code, then type the code.
 * Calls onVerified(email) once the server confirms the code.
 * `check` can refuse an email before a code is sent (e.g. "not linked on this device").
 */
export function EmailCodeForm({
  purpose,
  onVerified,
  check,
  submitLabel = 'Send code',
}: {
  purpose: EmailPurpose
  onVerified: (email: string) => void
  check?: (email: string) => string | null
  submitLabel?: string
}) {
  const [health, setHealth] = useState<EmailHealth | null>(null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [devCode, setDevCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void emailHealth().then(setHealth)
  }, [])

  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    setError(null)
    const problem = validateEmail(email) ?? check?.(email) ?? null
    if (problem) return setError(problem)
    setBusy(true)
    const result = await sendEmailCode(email, purpose)
    setBusy(false)
    if (result.error) return setError(result.error)
    setDevCode(result.devCode ?? null)
    setCode('')
    setStep('code')
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const problem = await verifyEmailCode(email, code, purpose)
    setBusy(false)
    if (problem) return setError(problem)
    onVerified(email.trim().toLowerCase())
  }

  if (health && !health.available) {
    return <Alert tone="warning" title="Email server not running">Email codes need the StudyPilot server. Start the app with <code>npm run dev:live</code> (or run <code>npm run server</code> next to <code>npm run dev</code>).</Alert>
  }

  return (
    <div>
      {step === 'email' ? (
        <form className="flex flex-wrap items-end gap-2" onSubmit={send}>
          <Field label="Email" className="min-w-[200px] flex-1">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" autoComplete="email" />
          </Field>
          <Button type="submit" loading={busy} disabled={!email}><Send size={13} /> {submitLabel}</Button>
        </form>
      ) : (
        <form className="space-y-2" onSubmit={verify}>
          {devCode ? (
            <Alert tone="info" title="Local mode — no email was sent">
              This server has no Gmail/SMTP settings, so the code is shown here instead: <strong className="tracking-widest">{devCode}</strong>. Add SMTP settings to <code>.env.local</code> to send real emails.
            </Alert>
          ) : (
            <p className="flex items-center gap-1.5 text-xs muted"><MailCheck size={13} /> We sent a 6-digit code to <strong>{email}</strong>. It expires in 10 minutes. Check spam if it is not there.</p>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Code" className="w-36">
              <Input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" autoFocus />
            </Field>
            <Button type="submit" loading={busy} disabled={code.length !== 6}>Verify</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setStep('email'); setError(null) }}>Change email</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => void send()} disabled={busy}>Resend</Button>
          </div>
        </form>
      )}
      {error ? <p className="mt-2 text-xs" style={{ color: 'var(--accent)' }}>{error}</p> : null}
    </div>
  )
}
