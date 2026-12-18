import { useRef, useState, type FormEvent } from 'react'
import { BrainCircuit, Compass, KeyRound, LogIn, Mail, ShieldCheck, Target, UserPlus, Users } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useAuth } from '../store/AuthStore'
import { DEMO_ACCOUNTS, DEMO_PIN, PIN_MAX_LENGTH, validatePin, validateUsername } from '../lib/auth'
import { roleLabel } from '../lib/utils'
import { cloudConfigured } from '../lib/cloud'
import { Alert, Avatar, Button, Field, Input } from '../components/ui'
import { GoogleSignInButton, googleSignInAvailable } from '../components/GoogleSignIn'
import { EmailCodeForm } from '../components/EmailCodeForm'

export function LoginPage() {
  const { state } = useApp()
  const { accounts, signIn, signInFromCloud, startSignUp, register, signInWithGoogle, signInWithEmail } = useAuth()
  const [cloudBusy, setCloudBusy] = useState(false)
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<'pin' | 'email'>('pin')
  const pinRef = useRef<HTMLInputElement>(null)

  const demoAccounts = DEMO_ACCOUNTS
    .map((demo) => ({ ...demo, profile: state.profiles.find((p) => p.id === demo.profileId) }))
    .filter((d) => d.profile && accounts.some((a) => a.username === d.username))
  const unclaimed = state.profiles.filter((p) => !accounts.some((a) => a.profileId === p.id))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!username.trim() || !pin) {
      setError('Enter your username and PIN.')
      return
    }
    const result = signIn(username, pin)
    if (!result.ok && result.reason === 'unknown' && cloudConfigured) {
      // Not on this device yet: the account may exist in the cloud (made on another device).
      setCloudBusy(true)
      void signInFromCloud(username, pin)
        .then((message) => {
          if (message) {
            setError(message)
            setPin('')
            pinRef.current?.focus()
          }
        })
        .catch(() => setError('Could not reach the cloud. Check your connection and try again.'))
        .finally(() => setCloudBusy(false))
      return
    }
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

            <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border p-1" style={{ borderColor: 'var(--border)' }}>
              <button type="button" onClick={() => { setMode('pin'); setError(null) }} className="rounded-lg px-3 py-2 text-xs font-semibold" style={{ background: mode === 'pin' ? 'var(--primary)' : 'transparent', color: mode === 'pin' ? 'var(--primary-contrast)' : 'var(--text-muted)' }}><KeyRound size={12} className="mr-1 inline" /> Username & PIN</button>
              <button type="button" onClick={() => { setMode('email'); setError(null) }} className="rounded-lg px-3 py-2 text-xs font-semibold" style={{ background: mode === 'email' ? 'var(--primary)' : 'transparent', color: mode === 'email' ? 'var(--primary-contrast)' : 'var(--text-muted)' }}><Mail size={12} className="mr-1 inline" /> Email code</button>
            </div>

            {mode === 'pin' ? (
              <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
                <Field label="Username" htmlFor="login-username">
                  <Input id="login-username" value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))} autoComplete="username" autoFocus placeholder="e.g. maya" maxLength={20} />
                </Field>
                <Field label="PIN" htmlFor="login-pin">
                  <input className="input" id="login-pin" ref={pinRef} type="password" value={pin} onChange={(e) => setPin(e.target.value.slice(0, PIN_MAX_LENGTH))} autoComplete="current-password" placeholder="4–32 characters" maxLength={PIN_MAX_LENGTH} />
                </Field>
                {error ? <Alert tone="danger">{error}</Alert> : null}
                <Button type="submit" size="lg" className="w-full" disabled={cloudBusy}><LogIn size={16} /> {cloudBusy ? 'Checking the cloud…' : 'Sign in'}</Button>
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <EmailCodeForm
                  purpose="signin"
                  verifyLabel="Verify & sign in"
                  description="Enter your verified email. We send a 6-digit code — no password needed."
                  onVerified={(email) => signInWithEmail(email)}
                />
                {error ? <Alert tone="danger">{error}</Alert> : null}
              </div>
            )}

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
              {cloudConfigured
                ? 'Live shared data is on: your username and PIN also sign you in to this StudyPilot’s cloud (Supabase), so you can use the same account on other devices. No real email is used. Everyone in this demo school can see its fictional data. Use a made-up practice PIN.'
                : 'Sign-in protects profiles on a shared device. It is not an online account: everything stays in this browser, and PINs are stored only as scrambled hashes. Use a made-up practice PIN.'}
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
                <Input type="password" value={pin} onChange={(e) => setPin(e.target.value.slice(0, PIN_MAX_LENGTH))} placeholder="PIN" maxLength={PIN_MAX_LENGTH} aria-label="New PIN" />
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

