import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlarmClock, Bell, CheckCircle2, Info, Sparkles, Trophy, X, XCircle } from 'lucide-react'
import { useApp, type ToastMessage, toast } from '../store/AppStore'
import { Button } from './ui'
import { notificationSound, withinQuietHours } from '../lib/reminders'
import { weakTopics } from '../lib/mastery'
import { emitSound } from '../lib/sfx'
import { cx, dateKey, withinHours } from '../lib/utils'

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */
export function ToastHost() {
  const { activeProfile } = useApp()
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ToastMessage>).detail
      setToasts((prev) => [...prev.slice(-3), detail])
      if (detail.kind === 'achievement' && activeProfile.preferences.gamification.animations) {
        window.dispatchEvent(new CustomEvent('sp:celebrate'))
      }
      // Every message has a sound; badges get theirs from the badge watcher in AppShell.
      if (detail.kind !== 'achievement') emitSound(detail.kind)
      window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== detail.id)), detail.kind === 'achievement' || detail.action ? 6500 : 4200)
    }
    window.addEventListener('sp:toast', handler)
    return () => window.removeEventListener('sp:toast', handler)
  }, [activeProfile.preferences.gamification.animations, activeProfile.preferences.notifications])

  return (
    <div className="fixed bottom-20 left-1/2 z-[90] w-[min(420px,calc(100vw-32px))] -translate-x-1/2 space-y-2 lg:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => {
        const color = t.kind === 'error' ? 'var(--accent)' : t.kind === 'warning' ? 'var(--secondary)' : t.kind === 'achievement' ? 'var(--secondary)' : 'var(--primary)'
        const Icon = t.kind === 'error' ? XCircle : t.kind === 'warning' ? Info : t.kind === 'achievement' ? Trophy : CheckCircle2
        return (
          <div key={t.id} className="overflow-hidden rounded-[calc(var(--radius)*0.7)] border p-3 shadow-2xl animate-pop-in" style={{ background: 'var(--surface-raised)', borderColor: `color-mix(in srgb, ${color} 30%, var(--border))` }} role="status">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex-shrink-0" style={{ color }}><Icon size={16} /></span>
              <div className="flex-1">
                <p className="text-xs leading-relaxed">{t.message}</p>
                {t.action ? (
                  <button
                    type="button"
                    onClick={() => { window.location.hash = `#${t.action!.to}`; setToasts((prev) => prev.filter((x) => x.id !== t.id)) }}
                    className="btn btn-primary btn-sm mt-2"
                  >
                    {t.action.label}
                  </button>
                ) : null}
              </div>
              <button onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} aria-label="Dismiss notification" className="faint hover:text-[color:var(--text)]"><X size={13} /></button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Celebration confetti                                                */
/* ------------------------------------------------------------------ */
export function CelebrationHost() {
  const { activeProfile } = useApp()
  const [burst, setBurst] = useState(0)

  useEffect(() => {
    const handler = () => {
      if (!activeProfile.preferences.gamification.animations || !activeProfile.preferences.dashboard.showConfetti) return
      setBurst((b) => b + 1)
      window.setTimeout(() => setBurst((b) => Math.max(0, b - 1)), 1900)
    }
    window.addEventListener('sp:celebrate', handler)
    return () => window.removeEventListener('sp:celebrate', handler)
  }, [activeProfile.preferences.gamification.animations, activeProfile.preferences.dashboard.showConfetti])

  if (!burst) return null
  const colors = ['var(--primary)', 'var(--secondary)', 'var(--accent)', '#9d8cff', '#4fd6b4']
  return (
    <div className="pointer-events-none fixed inset-0 z-[95] overflow-hidden" aria-hidden>
      {Array.from({ length: 42 }, (_, i) => (
        <span
          key={`${burst}-${i}`}
          className="absolute block"
          style={{
            left: `${(i * 37) % 100}%`,
            top: '-10px',
            width: i % 3 === 0 ? 10 : 6,
            height: i % 3 === 0 ? 6 : 10,
            borderRadius: i % 2 ? '50%' : 2,
            background: colors[i % colors.length],
            animation: `confettiFall ${1.3 + (i % 5) * 0.13}s cubic-bezier(.2,.7,.3,1) ${(i % 8) * 0.04}s forwards`,
            transform: `rotate(${i * 23}deg)`,
          }}
        />
      ))}
      <style>{`@keyframes confettiFall { 0% { opacity: 0; transform: translateY(-10px) rotate(0deg); } 10% { opacity: 1; } 100% { opacity: 0; transform: translateY(95vh) rotate(540deg); } }`}</style>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pop quiz scheduler                                                  */
/* ------------------------------------------------------------------ */
interface PopPreview {
  subjectName: string
  link: string
  questions: number
  minutes: number
  topicReason: string
  preview: boolean
}

export function PopQuizHost() {
  const { activeProfile, activeStudent, activeMastery, updatePopRuntime } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [preview, setPreview] = useState<PopPreview | null>(null)
  const prefs = activeProfile.preferences.popQuiz
  const notifications = activeProfile.preferences.notifications
  const isStudent = activeProfile.role === 'student'
  const blockedRoute = location.pathname === '/quiz' || location.pathname === '/focus'

  const weak = useMemo(() => weakTopics(activeMastery, 6).filter((w) => !prefs.subjects.length || prefs.subjects.includes(w.subjectId)), [activeMastery, prefs.subjects])

  const buildPreview = (isPreview: boolean): PopPreview | null => {
    const allowedSubjects = activeStudent.subjects.filter((s) => !prefs.subjects.length || prefs.subjects.includes(s.id))
    if (!allowedSubjects.length) return null
    let subject = allowedSubjects[0]
    let topicKeys: string[] = []
    let reason = 'A short retrieval moment keeps this subject warm.'
    if (prefs.weakPriority && weak.length) {
      const chosen = weak[Math.floor(Math.random() * Math.min(3, weak.length))]
      const found = allowedSubjects.find((s) => s.id === chosen.subjectId)
      if (found) {
        subject = found
        topicKeys = [chosen.topicKey]
        reason = `${chosen.topicName} is due for retrieval (${chosen.mastery}% evidence-backed mastery). A tiny check now is more useful than rereading later.`
      }
    }
    if (!topicKeys.length) {
      const topics = subject.chapters.flatMap((c) => c.topics)
      const strong = skillsFromMastery(activeMastery, subject.id)
      const useStrong = strong.length > 0 && Math.random() < 0.22
      const chosen = useStrong ? strong[Math.floor(Math.random() * strong.length)] : topics[Math.floor(Math.random() * topics.length)]
      topicKeys = chosen ? [chosen.key] : topics.slice(0, 2).map((t) => t.key)
      reason = useStrong ? 'You have strong evidence here — a quick spiral review keeps it from fading.' : 'A short mixed check on this subject keeps your evidence current.'
    }
    const count = prefs.questionCount
    const ranked = (prefs.difficulty === 'standard' || prefs.difficulty === 'hard') && count >= 5
    const query = new URLSearchParams({
      subjectId: subject.id,
      topics: topicKeys.join(','),
      count: String(count),
      difficulty: prefs.difficulty,
      ranked: ranked ? '1' : '0',
      mode: 'pop',
      types: prefs.types.join(','),
      time: String(prefs.timeLimitSeconds),
    })
    return {
      subjectName: subject.name,
      link: `/quiz?${query.toString()}`,
      questions: count,
      minutes: Math.max(1, Math.round(prefs.timeLimitSeconds / 60)),
      topicReason: reason,
      preview: isPreview,
    }
  }

  // Scheduled checking: every 15 seconds while the app is open.
  useEffect(() => {
    if (!isStudent || !prefs.enabled) return
    const check = () => {
      if (preview) return
      if (blockedRoute) return
      const now = new Date()
      if (!withinHours(now, prefs.allowedStart, prefs.allowedEnd)) return
      if (notifications.dnd) return
      if (withinQuietHours(notifications, now)) return
      const runtime = activeStudent.popQuiz
      const shownToday = runtime.dayKey === dateKey(now) ? runtime.shownToday : 0
      if (shownToday >= prefs.maxPerDay) return
      if (runtime.lastShownAt) {
        const gap = (now.getTime() - new Date(runtime.lastShownAt).getTime()) / 60000
        if (gap < prefs.minGapMinutes) return
      }
      if (new Date(runtime.nextAt).getTime() > now.getTime()) return
      // Never interrupt an open dialog or unsaved typing.
      if (document.querySelector('.overlay')) return
      const active = document.activeElement
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || (active as HTMLElement).isContentEditable)) return
      const next = buildPreview(false)
      if (!next) return
      setPreview(next)
      const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      updatePopRuntime({
        lastShownAt: now.toISOString(),
        shownToday: shownToday + 1,
        dayKey: dateKey(now),
        nextAt: new Date(now.getTime() + prefs.minGapMinutes * 60000).toISOString(),
      })
      if (notifications.sound && prefs.sound && !notifications.dnd) notificationSound(notifications.volume)
    }
    const timer = window.setInterval(check, 15000)
    const initial = window.setTimeout(check, 4000)
    return () => { window.clearInterval(timer); window.clearTimeout(initial) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStudent, prefs, activeStudent.popQuiz, blockedRoute, preview, notifications, activeProfile.id])

  // Settings preview trigger.
  useEffect(() => {
    const handler = () => {
      const next = buildPreview(true)
      if (next) setPreview(next)
      else toast('Add a subject first so StudyPilot can build a pop quiz.', 'warning')
    }
    window.addEventListener('sp:popquiz-preview', handler)
    return () => window.removeEventListener('sp:popquiz-preview', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStudent, activeMastery, prefs])

  if (!preview) return null

  const remindLater = () => {
    updatePopRuntime({ nextAt: new Date(Date.now() + 15 * 60000).toISOString() })
    setPreview(null)
    toast('No problem. I’ll remind you in 15 minutes.', 'info')
  }
  const skip = () => {
    const minutes = prefs.mode === 'scheduled' ? prefs.frequencyMinutes : prefs.randomMin
    updatePopRuntime({ nextAt: new Date(Date.now() + Math.max(5, minutes) * 60000).toISOString(), skipped: activeStudent.popQuiz.skipped + 1 })
    setPreview(null)
    toast('Skipped — no penalty. Your plan is still here when you are ready.', 'info')
  }
  const startQuiz = () => {
    updatePopRuntime({ nextAt: new Date(Date.now() + prefs.minGapMinutes * 60000).toISOString() })
    setPreview(null)
    navigate(preview.link)
  }

  return (
    <div className="overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreview(null) }}>
      <div className={cx('modal modal-sm', prefs.animation && 'animate-pop-in')} role="dialog" aria-modal="true" aria-labelledby="popquiz-title">
        <div className="relative overflow-hidden p-6" style={{ background: 'var(--gradient)', color: '#fff' }}>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider"><Sparkles size={11} /> {preview.preview ? 'Preview' : 'A little retrieval moment'}</span>
              <button onClick={() => setPreview(null)} aria-label="Close pop quiz" className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white"><X size={16} /></button>
            </div>
            <h2 id="popquiz-title" className="display-title mt-4 text-[1.7rem] leading-tight">Quick brain stretch?</h2>
            <p className="mt-2 text-xs leading-relaxed text-white/80">{preview.topicReason}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[0.65rem] font-semibold">{preview.subjectName}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[0.65rem] font-semibold">{preview.questions} questions</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[0.65rem] font-semibold"><AlarmClock size={10} className="inline" /> about {preview.minutes} min</span>
            </div>
          </div>
          <div className="pointer-events-none absolute -bottom-8 -right-6 h-36 w-36 rounded-full border border-white/20" />
          <div className="pointer-events-none absolute -bottom-14 -right-14 h-48 w-48 rounded-full border border-white/15" />
        </div>
        <div className="p-5">
          <div className="space-y-2">
            <Button className="w-full" size="lg" onClick={startQuiz}><Sparkles size={15} /> Start quiz</Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={remindLater}><Bell size={13} /> Remind me later</Button>
              <Button variant="ghost" onClick={skip}>Skip for now</Button>
            </div>
          </div>
          <p className="mt-3 text-center text-[0.63rem] faint leading-relaxed">Skipping is always allowed. Pop quizzes never interrupt a quiz or focus session. {preview.preview ? 'This preview does not count toward your daily limit.' : `${prefs.maxPerDay - activeStudent.popQuiz.shownToday} of ${prefs.maxPerDay} prompts left today.`}</p>
        </div>
      </div>
    </div>
  )
}

function skillsFromMastery(mastery: Record<string, { subjectId: string; mastery: number | null; topicKey: string; topicName: string }>, subjectId: string) {
  return Object.values(mastery)
    .filter((m) => m.subjectId === subjectId && m.mastery !== null && m.mastery >= 72)
    .map((m) => ({ key: m.topicKey, name: m.topicName }))
}
