import { useRef, useState, type FormEvent } from 'react'
import { BrainCircuit, Compass, KeyRound, LogIn, ShieldCheck, Target, UserPlus, Users } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useAuth } from '../store/AuthStore'
import { DEMO_ACCOUNTS, DEMO_PIN, validatePin, validateUsername } from '../lib/auth'
import { roleLabel } from '../lib/utils'
import { Alert, Avatar, Button, Field, Input, Modal } from '../components/ui'
import { GoogleSignInButton, googleSignInAvailable } from '../components/GoogleSignIn'
import { EmailCodeForm } from '../components/EmailCodeForm'

export function LoginPage() {
  const { state } = useApp()
  const { accounts, signIn, startSignUp, register, signInWithGoogle } = useAuth()
  const [forgotOpen, setForgotOpen] = useState(false)
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const pinRef = useRef<HTMLInputElement>(null)

  const demoAccounts = DEMO_ACCOUNTS
    .map((demo) => ({ ...demo, profile: state.profiles.find((p) => p.id === demo.profileId) }))
    .filter((d) => d.profile && accounts.some((a) => a.username === d.username))
  const unclaimed = state.profiles.filter((p) => !accounts.some((a) => a.profileId === p.id))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!username.trim() || !pin) {
      setError('Enter your username (or linked email) and PIN.')
      return
    }
    const result = signIn(username, pin)
    if (!result.ok) {
      setError(result.message)
      setPin('')
      pinRef.current?.focus()
    }
  }

  const pickDemo = (name: string) => {
    setUsername(name)
    setPin('')
    setError(null)
    pinRef.current?.focus()
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[0.9fr_1.1fr]" style={{ background: 'var(--bg)' }}>
      <aside className="hero-art relative hidden lg:flex flex-col justify-between p-10 xl:p-14">
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-white/15 backdrop-blur"><Compass size={24} /></span>
            <div>
              <p className="text-lg font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>StudyPilot AI</p>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/65">Your smart study space</p>
            </div>
          </div>
          <h1 className="display-title mt-14 max-w-md text-[2.8rem] leading-[1.03] xl:text-[3.3rem]">Know what to study next.</h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/75">
            Subjects, homework, notes, quizzes and an AI study helper in one place. StudyPilot looks at your real deadlines and quiz results and builds today’s plan.
          </p>
          <div className="mt-8 space-y-3 max-w-sm">
            {[
              { icon: Target, text: 'A daily plan from your deadlines and free time' },
              { icon: BrainCircuit, text: 'Mastery that grows only from real answers' },
              { icon: Users, text: 'Separate student, teacher and parent views' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15"><item.icon size={16} /></span>
                <span className="text-xs text-white/85">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="relative z-10 text-[0.65rem] text-white/55 max-w-sm leading-relaxed">
          Made for the GlenTech Summit I AI Hackathon. All demo people and marks are fictional. Accounts and study data stay in this browser.
        </p>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center gap-2 border-b px-5 py-4 md:px-8 lg:hidden" style={{ borderColor: 'var(--border)' }}>
          <span className="grid h-8 w-8 place-items-center rounded-[10px] text-white" style={{ background: 'var(--gradient)' }}><Compass size={17} /></span>
          <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-display)' }}>StudyPilot</span>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-8 md:px-8">
          <div className="animate-fade-up">
            <p className="eyebrow">Welcome back</p>
            <h2 className="display-title mt-2 text-3xl">Sign in</h2>

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <Field label="Username or email" htmlFor="login-username">
                <Input id="login-username" value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))} autoComplete="username" autoFocus placeholder="e.g. maya" maxLength={120} />
              </Field>
              <Field label={<span className="flex items-center justify-between"><span>PIN</span><button type="button" onClick={() => setForgotOpen(true)} className="text-[0.68rem] font-semibold normal-case tracking-normal" style={{ color: 'var(--primary)' }}>Forgot PIN?</button></span>} htmlFor="login-pin">
                <input className="input" id="login-pin" ref={pinRef} type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} autoComplete="current-password" placeholder="••••" />
              </Field>
              {error ? <Alert tone="danger">{error}</Alert> : null}
              <Button type="submit" size="lg" className="w-full"><LogIn size={16} /> Sign in</Button>
            </form>

            {googleSignInAvailable ? (
              <div className="mt-4">
                <div className="mb-3 flex items-center gap-3 text-[0.65rem] faint"><span className="h-px flex-1" style={{ background: 'var(--border)' }} />or<span className="h-px flex-1" style={{ background: 'var(--border)' }} /></div>
                <GoogleSignInButton onCredential={(credential) => setError(signInWithGoogle(credential))} />
                <p className="mt-1.5 text-center text-[0.62rem] faint">Works after you link Google in Settings. StudyPilot keeps only a scrambled Google id — never your name, email or photo.</p>
              </div>
            ) : null}

            <div className="mt-3 flex items-center justify-center gap-1 text-xs">
              <span className="faint">New here?</span>
              <button type="button" onClick={startSignUp} className="font-semibold" style={{ color: 'var(--primary)' }}><UserPlus size={12} className="mr-1 inline" />Create an account</button>
            </div>

            <ForgotPinModal open={forgotOpen} onClose={() => setForgotOpen(false)} />

            {demoAccounts.length ? (
              <div className="mt-7 rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <p className="flex items-center gap-1.5 text-xs font-semibold"><KeyRound size={13} /> Demo accounts · PIN <code className="rounded px-1" style={{ background: 'var(--primary-soft)' }}>{DEMO_PIN}</code></p>
                <p className="mt-0.5 text-[0.68rem] faint">Fictional profiles for judges and testers. Tap one to fill the username.</p>
                <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {demoAccounts.map(({ username: name, profile }) => (
                    <button key={name} type="button" onClick={() => pickDemo(name)} className="flex items-center gap-2 rounded-lg border p-2 text-left transition-colors hover:border-[color:var(--primary)]" style={{ borderColor: username === name ? 'var(--primary)' : 'var(--border)' }}>
                      <Avatar avatar={profile!.avatar} size={26} name={profile!.displayName} />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold">{name}</span>
                        <span className="block truncate text-[0.62rem] faint">{roleLabel(profile!.role)}{profile!.gradeLevel ? ` · Grade ${profile!.gradeLevel}` : ''}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {unclaimed.length ? <ClaimProfiles profiles={unclaimed} onClaim={register} /> : null}

            <p className="mt-6 flex items-start gap-1.5 text-[0.68rem] faint leading-relaxed">
              <ShieldCheck size={12} className="mt-0.5 flex-shrink-0" />
              Sign-in protects profiles on a shared device. It is not an online account: everything stays in this browser, and PINs are stored only as scrambled hashes. Use a made-up practice PIN.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

/** Profiles made before sign-in existed (or imported) can be given a username and PIN here. */
function ClaimProfiles({ profiles, onClaim }: { profiles: { id: string; displayName: string; avatar: string; role: 'student' | 'teacher' | 'parent' }[]; onClaim: (profileId: string, username: string, pin: string) => string | null }) {
  const [open, setOpen] = useState<string | null>(null)
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)

  const save = (e: FormEvent, profileId: string) => {
    e.preventDefault()
    const message = validateUsername(username) ?? validatePin(pin) ?? onClaim(profileId, username, pin)
    setError(message)
  }

  return (
    <div className="mt-4 rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)' }}>
      <p className="text-xs font-semibold">Profiles on this device without sign-in</p>
      <p className="mt-0.5 text-[0.68rem] faint">Give each one a username and PIN to open it.</p>
      <div className="mt-3 space-y-2">
        {profiles.map((profile) => (
          <div key={profile.id} className="rounded-lg border p-2" style={{ borderColor: 'var(--border)' }}>
            <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => { setOpen(open === profile.id ? null : profile.id); setError(null); setUsername(''); setPin('') }}>
              <Avatar avatar={profile.avatar} size={24} name={profile.displayName} />
              <span className="flex-1 truncate text-xs font-semibold">{profile.displayName}</span>
              <span className="text-[0.62rem] faint">{roleLabel(profile.role)} · Set up</span>
            </button>
            {open === profile.id ? (
              <form className="mt-2 grid gap-2 sm:grid-cols-[1fr_0.8fr_auto]" onSubmit={(e) => save(e, profile.id)}>
                <Input value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))} placeholder="Username" maxLength={20} aria-label="New username" />
                <Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="PIN" aria-label="New PIN" />
                <Button type="submit" size="sm">Save</Button>
                {error ? <p className="text-[0.68rem] sm:col-span-3" style={{ color: 'var(--accent)' }}>{error}</p> : null}
              </form>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Forgot PIN: prove access to the linked email with a code, then choose a new PIN. */
function ForgotPinModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { accounts, resetPinWithEmail } = useAuth()
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const close = () => {
    setVerifiedEmail(null)
    setPin('')
    setConfirm('')
    setError(null)
    onClose()
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!verifiedEmail) return
    if (pin !== confirm) return setError('PINs do not match.')
    const message = resetPinWithEmail(verifiedEmail, pin)
    if (message) setError(message)
    else close()
  }
  return (
    <Modal open={open} onClose={close} title="Reset your PIN" description="We email a code to the address linked to your account. Only accounts with a verified email can be reset this way." size="sm">
      {!verifiedEmail ? (
        <EmailCodeForm
          purpose="reset"
          check={(email) => (accounts.some((a) => a.email === email.trim().toLowerCase()) ? null : 'No account on this device has that email linked. Ask a parent or teacher, or create a new account.')}
          onVerified={setVerifiedEmail}
        />
      ) : (
        <form className="space-y-3" onSubmit={save}>
          <p className="text-xs muted">Email confirmed: <strong>{verifiedEmail}</strong>. Choose a new 4–6 digit PIN.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="New PIN"><Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} autoComplete="new-password" autoFocus /></Field>
            <Field label="Repeat new PIN"><Input type="password" inputMode="numeric" value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 6))} autoComplete="new-password" /></Field>
          </div>
          {error ? <p className="text-xs" style={{ color: 'var(--accent)' }}>{error}</p> : null}
          <Button type="submit" className="w-full" disabled={!pin || !confirm}>Save PIN and sign in</Button>
        </form>
      )}
    </Modal>
  )
}
