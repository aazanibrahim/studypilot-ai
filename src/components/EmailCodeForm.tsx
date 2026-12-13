import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2, Mail, Send, ShieldCheck } from 'lucide-react'
import { Alert, Button, Field, Input } from './ui'
import { getEmailHealth, normaliseEmail, requestEmailCode, validateEmail, verifyEmailCode, type EmailPurpose } from '../lib/emailApi'

export function EmailCodeForm({
  purpose,
  onVerified,
  onReset,
  initialEmail = '',
  description,
  verifyLabel = 'Verify email',
}: {
  purpose: EmailPurpose
  onVerified: (email: string) => string | null | Promise<string | null>
  onReset?: () => void
  initialEmail?: string
  description?: string
  verifyLabel?: string
}) {
  const [email, setEmail] = useState(initialEmail)
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [verified, setVerified] = useState<string | null>(null)
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [inboxUrl, setInboxUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const codeRef = useRef<HTMLInputElement>(null)
  const emailError = email ? validateEmail(email) : null

  useEffect(() => {
    if (!cooldown) return
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  useEffect(() => {
    let alive = true
    getEmailHealth().then((health) => {
      if (alive) {
        setConfigured(health?.configured ?? null)
        setInboxUrl(health?.inboxUrl ?? null)
      }
    })
    return () => { alive = false }
  }, [])

  const changeEmail = (value: string) => {
    setEmail(value)
    setError(null)
    setSent(false)
    setCode('')
    if (verified) {
      setVerified(null)
      onReset?.()
    }
  }

  const send = async () => {
    const problem = validateEmail(email)
    if (problem) {
      setError(problem)
      return
    }
    if (configured === false) {
      setError('Email delivery is not configured. Add RESEND_API_KEY and EMAIL_FROM to .env.local, then restart the server.')
      return
    }
    setBusy(true)
    setError(null)
    const result = await requestEmailCode(normaliseEmail(email), purpose)
    setBusy(false)
    if (!result.ok) {
      setError(result.message ?? 'Could not send the code.')
      return
    }
    setSent(true)
    if (result.inboxUrl) setInboxUrl(result.inboxUrl)
    setCooldown(60)
    codeRef.current?.focus()
  }

  const verify = async (event?: FormEvent) => {
    event?.preventDefault()
    if (code.length !== 6) {
      setError('Enter the 6-digit code.')
      return
    }
    setBusy(true)
    setError(null)
    const result = await verifyEmailCode(email, code)
    if (!result.ok) {
      setBusy(false)
      setError(result.message ?? 'Could not verify that code.')
      setCode('')
      codeRef.current?.focus()
      return
    }
    const outcome = await onVerified(normaliseEmail(email))
    setBusy(false)
    if (typeof outcome === 'string') {
      setError(outcome)
      return
    }
    setVerified(normaliseEmail(email))
  }

  if (verified) {
    return (
      <div className="rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--primary)', background: 'var(--primary-faint)' }}>
        <p className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 size={16} style={{ color: 'var(--primary)' }} /> Email verified</p>
        <p className="mt-1 text-xs muted">{verified}</p>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => { setVerified(null); setSent(false); setCode(''); onReset?.() }}>Use a different email</Button>
      </div>
    )
  }

  return (
    <div className="rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
      <p className="flex items-center gap-2 text-sm font-semibold"><Mail size={14} /> Email verification</p>
      <p className="mt-0.5 text-[0.68rem] faint">{description ?? `We send a 6-digit code to prove this inbox is yours. It expires in 10 minutes.`}</p>
      <form onSubmit={verify} className="mt-3 space-y-3">
        <Field label="Email address" htmlFor="verify-email" hint={emailError ?? ' '}>
          <div className="flex gap-2">
            <Input id="verify-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => changeEmail(e.target.value)} placeholder="you@example.com" aria-invalid={Boolean(emailError)} />
            <Button type="button" variant="secondary" onClick={send} disabled={busy || cooldown > 0 || configured === false || Boolean(emailError)}>
              <Send size={13} /> {cooldown > 0 ? `${cooldown}s` : sent ? 'Resend' : 'Send code'}
            </Button>
          </div>
        </Field>
        {sent ? (
          <Field label="6-digit code" htmlFor="verify-code" hint="Check the newest email, including spam.">
            <div className="flex gap-2">
              <input
                className="input numeric tracking-[0.35em]"
                id="verify-code"
                ref={codeRef}
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                maxLength={6}
              />
              <Button type="submit" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : verifyLabel}</Button>
            </div>
          </Field>
        ) : null}
        {configured === false ? (
          <Alert tone="warning">
            <span className="flex items-start gap-2"><ShieldCheck size={14} className="mt-0.5 flex-shrink-0" /><span><strong>Email delivery is not configured.</strong> Add SMTP settings or <code>RESEND_API_KEY</code> + <code>EMAIL_FROM</code> to <code>.env.local</code>, then restart the server. No verification codes are shown on screen.</span></span>
          </Alert>
        ) : null}
        {sent && inboxUrl ? (
          <Alert tone="info">
            <span className="flex items-start gap-2"><Mail size={14} className="mt-0.5 flex-shrink-0" /><span>The email was delivered to the local mail provider. <a href={inboxUrl} target="_blank" rel="noreferrer" className="font-semibold underline">Open the inbox</a> to read the code.</span></span>
          </Alert>
        ) : null}
        {error ? <Alert tone="danger">{error}</Alert> : null}
      </form>
    </div>
  )
}
