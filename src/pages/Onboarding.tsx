import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  GraduationCap,
  Moon,
  Sparkles,
  Star,
  Sun,
  Monitor,
  Target,
  Trophy,
  UserRound,
  Users,
  Wand2,
  Bell,
  BrainCircuit,
  ShieldCheck,
} from 'lucide-react'
import { toast, useApp, type OnboardingInput } from '../store/AppStore'
import { useAuth } from '../store/AuthStore'
import { EmailCodeForm } from '../components/EmailCodeForm'
import { normaliseUsername, PIN_MAX_LENGTH, validatePin, validateUsername } from '../lib/auth'
import type { Role } from '../types'
import { AVATARS, SUBJECT_PRESETS } from '../data/seed'
import { FREE_AVATARS } from '../data/shop'
import { THEME_PRESETS } from '../data/themes'
import { getTopicsForSubject } from '../data/questions'
import { gradeToStage } from '../lib/utils'
import { Avatar, Button, Field, Input, Select, Slider, Toggle } from '../components/ui'

const DAYS = [
  { key: 'mon', label: 'M' },
  { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' },
  { key: 'thu', label: 'T' },
  { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
  { key: 'sun', label: 'S' },
]

const STUDY_STYLES = [
  { id: 'visual', label: 'Pictures & diagrams', emoji: '🗺️' },
  { id: 'practice', label: 'Practice questions', emoji: '✍️' },
  { id: 'reading', label: 'Reading & notes', emoji: '📖' },
  { id: 'audio', label: 'Listening & talking', emoji: '🎧' },
  { id: 'play', label: 'Games & rewards', emoji: '🎮' },
  { id: 'group', label: 'Study with others', emoji: '👥' },
]

const PRESETS = [
  { id: 'one_day', label: '1 day before', offset: 1440 },
  { id: 'three_hours', label: '3 hours before', offset: 180 },
  { id: 'one_hour', label: '1 hour before', offset: 60 },
  { id: 'thirty', label: '30 minutes before', offset: 30 },
  { id: 'one_week', label: '1 week before', offset: 10080 },
]

const POP_FREQ = [
  { value: 30, label: 'Every 30 min' },
  { value: 60, label: 'Every hour' },
  { value: 90, label: 'Every 90 min' },
  { value: 120, label: 'Every 2 hours' },
  { value: 1440, label: 'Once a day' },
]

export function Onboarding() {
  const { completeOnboarding, finishOnboarding } = useApp()
  const { accounts, register, cancelSignUp, signingUp } = useAuth()
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [verifiedEmail, setVerifiedEmail] = useState('')
  const usernameError = username ? validateUsername(username) ?? (accounts.some((a) => a.username === normaliseUsername(username)) ? 'That username is already used on this device.' : null) : null
  const pinError = pin ? validatePin(pin) : null
  const confirmError = pinConfirm && pinConfirm !== pin ? 'PINs do not match.' : null
  const emailReady = !signingUp || Boolean(verifiedEmail)
  const credentialsReady = Boolean(username && pin && pinConfirm && !usernameError && !pinError && !confirmError && emailReady)
  // Leave sign-up: back to the sign-in screen, or back into the app when adding a profile while signed in.
  const leave = () => (signingUp ? cancelSignUp() : finishOnboarding())
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [role, setRole] = useState<Role>('student')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState('fox')
  const [grade, setGrade] = useState(8)
  const [subjectKeys, setSubjectKeys] = useState<string[]>(['mathematics', 'english', 'science'])
  const [learningStyles, setLearningStyles] = useState<string[]>(['practice'])
  const [dailyGoal, setDailyGoal] = useState(45)
  const [available, setAvailable] = useState(60)
  const [days, setDays] = useState<string[]>(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'])
  const [weakTopics, setWeakTopics] = useState<string[]>([])
  const [notifications, setNotifications] = useState(true)
  const [examOffsets, setExamOffsets] = useState<number[]>([1440, 30])
  const [homeworkOffsets, setHomeworkOffsets] = useState<number[]>([60])
  const [popQuiz, setPopQuiz] = useState(true)
  const [popFrequency, setPopFrequency] = useState(90)
  const [popQuestions, setPopQuestions] = useState(4)
  const [community, setCommunity] = useState(true)
  const [leaderboard, setLeaderboard] = useState(true)
  const [themePreset, setThemePreset] = useState('ocean')
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>('system')

  const stage = gradeToStage(grade)
  const weakOptions = useMemo(() => {
    return subjectKeys.flatMap((key) => {
      const name = SUBJECT_PRESETS.find((s) => s.key === key)?.name ?? key
      return getTopicsForSubject(key).map((t) => ({ key: t.key, name: `${name} · ${t.name}` }))
    })
  }, [subjectKeys])

  const steps = ['Role', 'Grade & subjects', 'Learning rhythm', 'Reminders', 'Your look']
  const isStudent = role === 'student'

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

  const submit = () => {
    const availableMinutes: Record<string, number> = {}
    for (const day of DAYS) availableMinutes[day.key] = days.includes(day.key) ? available : 0
    const input: OnboardingInput = {
      role,
      name,
      avatar,
      grade,
      subjectKeys: isStudent ? subjectKeys : [],
      themePreset,
      themeMode,
      learningStyles,
      dailyGoalMinutes: isStudent ? dailyGoal : 15,
      availableMinutes,
      weakTopicKeys: isStudent ? weakTopics : [],
      notificationsEnabled: notifications,
      examReminderOffsets: examOffsets,
      homeworkReminderOffsets: homeworkOffsets,
      popQuizEnabled: isStudent ? popQuiz : false,
      popQuizFrequency: popFrequency,
      popQuizQuestions: popQuestions,
      communityOptIn: isStudent ? community : false,
      leaderboardOptIn: isStudent ? leaderboard : false,
    }
    const profileId = completeOnboarding(input)
    const error = register(profileId, username, pin, verifiedEmail || undefined)
    if (error) toast(error, 'warning')
    navigate('/')
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[0.9fr_1.1fr]" style={{ background: 'var(--bg)' }}>
      <aside className="hero-art relative hidden lg:flex flex-col justify-between p-10 xl:p-14">
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-white/15 backdrop-blur">
              <Compass size={24} />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>StudyPilot AI</p>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/65">Your smart study space</p>
            </div>
          </div>
          <h1 className="display-title mt-14 max-w-md text-[2.8rem] leading-[1.03] xl:text-[3.3rem]">
            A study space that notices what you need next.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/75">
            Tell us a little about how you learn. StudyPilot adapts the dashboard, pace, quizzes, reminders and appearance to one person: you. No real personal data needed.
          </p>

          <div className="mt-8 space-y-3 max-w-sm">
            {[
              { icon: BrainCircuit, text: 'Evidence-based mastery — never a one-off label' },
              { icon: Target, text: 'A plan built from real deadlines and available time' },
              { icon: Star, text: 'Optional rewards that celebrate genuine improvement' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15"><item.icon size={16} /></span>
                <span className="text-xs text-white/85">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <div className="mb-5 flex items-end gap-2">
            {[1, 2, 3, 4, 5].map((n) => <span key={n} className="h-1.5 rounded-full bg-white/25" style={{ width: n <= step + 1 ? 38 : 18, background: n <= step + 1 ? '#fff' : undefined }} />)}
          </div>
          <p className="text-[0.65rem] text-white/55 max-w-sm leading-relaxed">
            Fictional demonstration app for GlenTech Summit I AI Hackathon. No real names, photographs or sensitive personal information are needed. Your account and study data stay in this browser.
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between border-b px-5 py-4 md:px-8" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] text-white" style={{ background: 'var(--gradient)' }}><Compass size={17} /></span>
            <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-display)' }}>StudyPilot</span>
          </div>
          <div className="hidden lg:flex items-center gap-2 text-[0.7rem] faint">
            <span>{step + 1} of {steps.length}{step >= 2 ? ' · optional' : ''}</span>
            <span className="h-1 w-24 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
              <span className="block h-full" style={{ width: `${((step + 1) / steps.length) * 100}%`, background: 'var(--primary)' }} />
            </span>
          </div>
          <button onClick={leave} className="text-xs font-semibold transition-opacity hover:opacity-70" style={{ color: 'var(--text-muted)' }}>
            ← Back to sign in
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 py-7 md:px-8 md:py-10">
          <div className="animate-fade-up" key={step}>
            {step === 0 ? (
              <>
                <p className="eyebrow">Step 1 · Say hello</p>
                <h2 className="display-title mt-2 text-3xl">Who is this space for?</h2>
                <p className="mt-2 text-sm faint">You can switch between demonstration profiles later without losing anyone’s settings.</p>
                <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
                  {[
                    { id: 'student' as const, label: 'Student', icon: UserRound, text: 'Learn, practise, focus' },
                    { id: 'teacher' as const, label: 'Teacher', icon: BookOpen, text: 'Classrooms and insight' },
                    { id: 'parent' as const, label: 'Parent', icon: Users, text: 'Calm family overview' },
                  ].map((option) => (
                    <button key={option.id} onClick={() => setRole(option.id)} className="rounded-[calc(var(--radius)*0.8)] border p-4 text-left transition-all hover:-translate-y-0.5" style={{ borderColor: role === option.id ? 'var(--primary)' : 'var(--border)', background: role === option.id ? 'var(--primary-faint)' : 'var(--surface)' }}>
                      <div className="flex items-center justify-between"><option.icon size={20} style={{ color: role === option.id ? 'var(--primary)' : 'var(--text-faint)' }} />{role === option.id ? <Check size={15} style={{ color: 'var(--primary)' }} /> : null}</div>
                      <p className="mt-3 text-sm font-semibold">{option.label}</p>
                      <p className="mt-0.5 text-[0.68rem] faint">{option.text}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Field label="Display name" hint="A username or nickname is perfect. Please use fictional sample data.">
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={role === 'student' ? 'e.g. Maya Chen' : role === 'teacher' ? 'e.g. Mr. Rivera' : 'e.g. Jordan Chen'} maxLength={28} autoFocus />
                  </Field>
                  <Field label="Avatar">
                    <div className="flex flex-wrap gap-1.5">
                      {AVATARS.filter((a) => FREE_AVATARS.includes(a.id)).map((a) => (
                        <button key={a.id} onClick={() => setAvatar(a.id)} className="grid h-8 w-8 place-items-center rounded-lg border text-base transition-all" style={{ borderColor: avatar === a.id ? a.color : 'var(--border)', background: avatar === a.id ? `color-mix(in srgb, ${a.color} 16%, var(--surface))` : 'var(--surface)' }} aria-label={a.name} title={a.name}>{a.emoji}</button>
                      ))}
                    </div>
                  </Field>
                </div>
                <div className="mt-6 rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                  <p className="text-sm font-semibold">Create your sign-in</p>
                  <p className="mt-0.5 text-[0.7rem] faint">You will use this username and PIN to open your study space on this device.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <Field label="Username" hint={usernameError ?? '3-20 letters, numbers, . or _'}>
                      <Input value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))} placeholder="e.g. studyfox" maxLength={20} autoComplete="username" aria-invalid={Boolean(usernameError)} />
                    </Field>
                    <Field label="PIN" hint={pinError ?? '4–32 characters, letters or symbols allowed'}>
                      <Input type="password" value={pin} onChange={(e) => setPin(e.target.value.slice(0, PIN_MAX_LENGTH))} placeholder="PIN or passphrase" maxLength={PIN_MAX_LENGTH} autoComplete="new-password" aria-invalid={Boolean(pinError)} />
                    </Field>
                    <Field label="Repeat PIN" hint={confirmError ?? ' '}>
                      <Input type="password" value={pinConfirm} onChange={(e) => setPinConfirm(e.target.value.slice(0, PIN_MAX_LENGTH))} placeholder="repeat" maxLength={PIN_MAX_LENGTH} autoComplete="new-password" aria-invalid={Boolean(confirmError)} />
                    </Field>
                  </div>
                  {signingUp ? (
                    <div className="mt-3">
                      <EmailCodeForm purpose="signup" onVerified={(email) => { setVerifiedEmail(email); return null }} onReset={() => setVerifiedEmail('')} description="Verify your email before the account is created. We send a 6-digit code; it expires in 10 minutes." />
                    </div>
                  ) : null}
                </div>
                <p className="mt-4 flex items-start gap-1.5 text-[0.68rem] faint"><ShieldCheck size={12} className="mt-0.5 flex-shrink-0" /> Use a nickname and a made-up practice PIN - never one you use anywhere else. Accounts stay on this device, and the PIN is stored only as a scrambled hash.{signingUp ? ' A verified email is stored for email-code sign-in.' : ''}</p>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <p className="eyebrow">Step 2 · Find your level</p>
                <h2 className="display-title mt-2 text-3xl">{isStudent ? 'What are you studying?' : 'Your teaching context'}</h2>
                <p className="mt-2 text-sm faint">{isStudent ? 'The whole interface changes with grade — typography, navigation, tone and difficulty, not just colours.' : 'Teacher and parent spaces have their own dashboards, widgets and settings.'}</p>
                <p className="mt-1 text-[0.72rem] faint">This is the last step you need. The rest is optional: press <strong>Skip the rest</strong> to use recommended settings and change them later in Settings.</p>
                {isStudent ? (
                  <>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <Field label="Grade level" hint={`${stage === 'junior' ? 'Playful, big-step design' : stage === 'explorer' ? 'Gamified, curious design' : stage === 'scholar' ? 'Modern, detailed design' : 'Mature, high-density design'} selected automatically.`}>
                        <Select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => <option key={g} value={g}>Grade {g}</option>)}
                        </Select>
                      </Field>
                      <Field label="Design pack" hint="You can override this later. Your chosen colours stay yours.">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="chip" data-active="true">{stage === 'junior' ? 'Playful' : stage === 'explorer' ? 'Playful' : stage === 'scholar' ? 'Minimal' : 'Professional'}</span>
                          <span className="chip">Editable in settings</span>
                        </div>
                      </Field>
                    </div>
                    <Field label="Subjects" className="mt-5" hint="Choose as many as you study. Each becomes a full subject space with topics, work and notes.">
                      <div className="flex flex-wrap gap-2">
                        {SUBJECT_PRESETS.filter((s) => s.stages.includes(stage)).map((s) => (
                          <button key={s.key} className="chip" data-active={subjectKeys.includes(s.key)} onClick={() => {
                            const next = toggle(subjectKeys, s.key)
                            if (next.length) setSubjectKeys(next)
                          }}>
                            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.name}
                          </button>
                        ))}
                      </div>
                    </Field>
                    <div className="mt-5">
                      <p className="field-label">Topics you find tricky right now <span className="normal-case font-normal">(optional)</span></p>
                      <div className="max-h-40 overflow-y-auto rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex flex-wrap gap-1.5">
                          {weakOptions.slice(0, 24).map((t) => (
                            <button key={t.key} className="chip" data-active={weakTopics.includes(t.key)} onClick={() => setWeakTopics(toggle(weakTopics, t.key))}>{t.name}</button>
                          ))}
                        </div>
                      </div>
                      <p className="mt-1.5 text-[0.68rem] faint">StudyPilot will never treat these as permanent labels. They are simply where the plan starts. Real quiz evidence always wins.</p>
                    </div>
                  </>
                ) : (
                  <div className="mt-8 rounded-[calc(var(--radius)*0.8)] border p-5" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                    <GraduationCap size={26} style={{ color: 'var(--primary)' }} />
                    <p className="mt-3 text-sm font-semibold">{role === 'teacher' ? 'A classroom command centre, not a student dashboard' : 'A calm family view, not another gradebook'}</p>
                    <p className="mt-1.5 text-xs muted leading-relaxed">{role === 'teacher' ? 'You will see three fictional classrooms, class-level weak-topic analysis, assignment publishing, announcements and student progress. Published work appears in linked demonstration students’ My Work.' : 'You will see the children linked to this fictional family, their workload, study time, strengths and suggested ways to help — without overwriting their personal settings.'}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="badge badge-primary"><Check size={10} /> Separate navigation</span>
                      <span className="badge badge-primary"><Check size={10} /> Independent theme</span>
                      <span className="badge badge-primary"><Check size={10} /> Own widgets</span>
                    </div>
                  </div>
                )}
              </>
            ) : null}

            {step === 2 ? (
              <>
                <p className="eyebrow">Step 3 · Build your rhythm · optional</p>
                <h2 className="display-title mt-2 text-3xl">How do you like to learn?</h2>
                <p className="mt-2 text-sm faint">These preferences shape explanations, quiz mixes and the daily plan. Everything is editable later.</p>
                <div className="mt-5">
                  <p className="field-label">Learning preferences</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {STUDY_STYLES.map((s) => (
                      <button key={s.id} onClick={() => setLearningStyles(toggle(learningStyles, s.id))} className="flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs transition-colors" style={{ borderColor: learningStyles.includes(s.id) ? 'var(--primary)' : 'var(--border)', background: learningStyles.includes(s.id) ? 'var(--primary-faint)' : 'var(--surface)' }}>
                        <span className="text-base">{s.emoji}</span>
                        <span className="flex-1 font-medium">{s.label}</span>
                        {learningStyles.includes(s.id) ? <Check size={13} style={{ color: 'var(--primary)' }} /> : null}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Slider label="Daily study goal" value={dailyGoal} min={10} max={180} step={5} onChange={setDailyGoal} format={(v) => `${v} min`} />
                  <Slider label="Available per study day" value={available} min={10} max={240} step={5} onChange={setAvailable} format={(v) => `${v} min`} />
                </div>
                <div className="mt-5">
                  <p className="field-label">Which days can you study?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {DAYS.map((d, i) => (
                      <button key={`${d.key}-${i}`} className="chip" data-active={days.includes(d.key)} onClick={() => setDays(toggle(days, d.key))} aria-label={d.key}>{d.label}</button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 rounded-xl border p-3.5 text-[0.7rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
                  <Sparkles size={14} className="inline mr-1.5" style={{ color: 'var(--primary)' }} />
                  The plan fits inside your available time. It never squeezes a 90-minute task into a 15-minute window. Change a task’s date and the recommendation recalculates immediately.
                </div>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <p className="eyebrow">Step 4 · Stay in the loop · optional</p>
                <h2 className="display-title mt-2 text-3xl">Reminders that respect your day.</h2>
                <p className="mt-2 text-sm faint">Choose multiple reminders for the same exam, e.g. one week, one day and 30 minutes before. These are in-app reminders while the page is open.</p>
                <div className="mt-5 space-y-4">
                  <div className="rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)' }}>
                    <Toggle checked={notifications} onChange={setNotifications} label="Study reminders" description="Deadlines, exams, revision, focus completion and achievements." />
                    {notifications ? (
                      <div className="mt-4 space-y-3">
                        <div>
                          <p className="field-label">Exam & test reminders</p>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESETS.map((p) => <button key={p.id} className="chip" data-active={examOffsets.includes(p.offset)} onClick={() => setExamOffsets(toggle<number>(examOffsets, p.offset))}>{p.label}</button>)}
                          </div>
                        </div>
                        <div>
                          <p className="field-label">Homework reminders</p>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESETS.map((p) => <button key={p.id} className="chip" data-active={homeworkOffsets.includes(p.offset)} onClick={() => setHomeworkOffsets(toggle<number>(homeworkOffsets, p.offset))}>{p.label}</button>)}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                  {isStudent ? (
                    <div className="rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)' }}>
                      <Toggle checked={popQuiz} onChange={setPopQuiz} label="Friendly pop quizzes" description="Short, personalised retrieval challenges. Skipping is always allowed and never punished." />
                      {popQuiz ? (
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <Field label="Frequency">
                            <Select value={popFrequency} onChange={(e) => setPopFrequency(Number(e.target.value))}>
                              {POP_FREQ.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                            </Select>
                          </Field>
                          <Field label="Questions each time">
                            <Select value={popQuestions} onChange={(e) => setPopQuestions(Number(e.target.value))}>
                              {[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} questions</option>)}
                            </Select>
                          </Field>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {isStudent ? (
                    <div className="rounded-[calc(var(--radius)*0.7)] border p-4" style={{ borderColor: 'var(--border)' }}>
                      <p className="text-sm font-semibold flex items-center gap-1.5"><Trophy size={14} /> Community & competition (optional)</p>
                      <p className="mt-1 text-[0.7rem] faint">Share only demonstration-safe stats. Private grades, notes, mistakes and detailed history never appear publicly.</p>
                      <div className="mt-3 space-y-3">
                        <Toggle checked={community} onChange={setCommunity} label="Join the community" description="Show a public demo profile with avatar, XP, badges and streak." />
                        <Toggle checked={leaderboard} onChange={setLeaderboard} label="Join the monthly leaderboard" description="Rank by successful quizzes (80%+). You can opt out at any time." />
                      </div>
                    </div>
                  ) : null}
                  <p className="text-[0.66rem] faint flex gap-1.5"><Bell size={12} className="mt-0.5 flex-shrink-0" /> Browser reminders only fire while this page is open. Background push after closing the browser needs a service-worker/push service and is not simulated here.</p>
                </div>
              </>
            ) : null}

            {step === 4 ? (
              <>
                <p className="eyebrow">Step 5 · Make it yours · optional</p>
                <h2 className="display-title mt-2 text-3xl">The space should feel like you.</h2>
                <p className="mt-2 text-sm faint">Start with a preset; every colour, font, radius and animation can be changed in Settings later.</p>
                <div className="mt-4 flex gap-1.5 rounded-xl border p-1" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                  {[
                    { id: 'light' as const, label: 'Light', icon: Sun },
                    { id: 'dark' as const, label: 'Dark', icon: Moon },
                    { id: 'system' as const, label: 'System', icon: Monitor },
                  ].map((m) => (
                    <button key={m.id} onClick={() => setThemeMode(m.id)} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors" style={{ background: themeMode === m.id ? 'var(--primary)' : 'transparent', color: themeMode === m.id ? 'var(--primary-contrast)' : 'var(--text-muted)' }}><m.icon size={13} /> {m.label}</button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {THEME_PRESETS.filter((p) => p.id !== 'custom').map((p) => (
                    <button key={p.id} onClick={() => setThemePreset(p.id)} className="rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5" style={{ borderColor: themePreset === p.id ? 'var(--primary)' : 'var(--border)', background: 'var(--surface)' }}>
                      <div className="flex -space-x-1.5">
                        {p.swatch.map((c) => <span key={c} className="h-6 w-6 rounded-full border-2" style={{ background: c, borderColor: 'var(--surface)' }} />)}
                        <span className="grid h-6 w-6 place-items-center rounded-full border-2 text-[0.55rem]" style={{ borderColor: 'var(--surface)', background: 'var(--bg)', color: 'var(--text-muted)' }}>{themePreset === p.id ? <Check size={10} /> : ''}</span>
                      </div>
                      <p className="mt-2 text-xs font-semibold">{p.name}</p>
                      <p className="text-[0.6rem] faint line-clamp-1">{p.blurb}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-5 rounded-[calc(var(--radius)*0.7)] border p-4" style={{ background: 'var(--primary-faint)', borderColor: 'color-mix(in srgb, var(--primary) 20%, var(--border))' }}>
                  <p className="eyebrow">Ready to fly</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Avatar avatar={avatar} size={44} ring />
                    <div>
                      <p className="text-sm font-semibold">{name || 'Your learner'} · {role === 'student' ? `Grade ${grade}` : role === 'teacher' ? 'Teacher' : 'Parent'}</p>
                      <p className="text-[0.68rem] faint">{role === 'student' ? `${subjectKeys.length} subjects · ${dailyGoal} min daily goal · ${learningStyles.length} learning preferences` : 'Own dashboard, navigation, widgets and saved appearance'}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="badge badge-primary">{THEME_PRESETS.find((p) => p.id === themePreset)?.name}</span>
                    {examOffsets.length ? <span className="badge">{examOffsets.length} exam reminder{examOffsets.length > 1 ? 's' : ''}</span> : null}
                    {isStudent && learningStyles.includes('practice') ? <span className="badge">Practice-led</span> : null}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 pt-8">
            <Button variant="ghost" onClick={() => (step === 0 ? leave() : setStep(step - 1))}>
              <ArrowLeft size={14} /> {step === 0 ? 'Back to sign in' : 'Back'}
            </Button>
            {step < 4 ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {step >= 1 ? (
                  // Everything after grade & subjects has sensible defaults, so it can be skipped.
                  <Button variant="secondary" onClick={submit} title="Use the recommended settings. You can change any of them later in Settings.">
                    Skip the rest
                  </Button>
                ) : null}
                <Button onClick={() => setStep(step + 1)} disabled={step === 0 && (!name.trim() || !credentialsReady)}>
                  Continue <ArrowRight size={14} />
                </Button>
              </div>
            ) : (
              <Button onClick={submit} size="lg" className="shadow-glow">
                <Wand2 size={16} /> Create my study space
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
