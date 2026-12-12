import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Coffee, Expand, Flame, Headphones, Minimize2, Moon, Pause, Play, RotateCcw,
  Settings2, Sparkles, Square, Sun, Timer, Trees, Volume2, Waves, Wind, CloudRain, CheckCircle2
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { minutesLabel, relativeDay } from '../../lib/utils'
import { Button, Card, Field, Progress, SectionHeader, Select, Slider } from '../../components/ui'

type Mode = 'focus' | 'break'

const THEMES: { id: 'calm' | 'paper' | 'midnight' | 'forest'; label: string; bg: string; text: string; muted: string }[] = [
  { id: 'calm', label: 'Calm dusk', bg: 'linear-gradient(145deg, #eef4ec 0%, #dfeae1 45%, #f4eadb 100%)', text: '#1b2a24', muted: '#536a5d' },
  { id: 'paper', label: 'Warm paper', bg: 'linear-gradient(145deg, #f8f0df 0%, #efe2c9 55%, #f6ecd9 100%)', text: '#2b251b', muted: '#776a52' },
  { id: 'midnight', label: 'Midnight', bg: 'linear-gradient(145deg, #0b1220 0%, #101d33 55%, #1a1330 100%)', text: '#eef2ff', muted: '#9eabc4' },
  { id: 'forest', label: 'Forest air', bg: 'linear-gradient(145deg, #12211a 0%, #1d3a2b 50%, #2d4631 100%)', text: '#eef5e9', muted: '#a9bda6' },
]

const SOUNDS = [
  { id: 'none' as const, label: 'None', icon: Volume2 },
  { id: 'rain' as const, label: 'Rain', icon: CloudRain },
  { id: 'ocean' as const, label: 'Ocean', icon: Waves },
  { id: 'forest' as const, label: 'Forest', icon: Trees },
  { id: 'white' as const, label: 'White noise', icon: Wind },
]

export function FocusPage() {
  const { activeProfile, activeStudent, updatePrefs, recordSession } = useApp()
  const prefs = activeProfile.preferences.study
  const [mode, setMode] = useState<Mode>('focus')
  const [duration, setDuration] = useState(prefs.focusMinutes)
  const [breakDuration, setBreakDuration] = useState(prefs.breakMinutes)
  const [total, setTotal] = useState(prefs.focusMinutes * 60)
  const [remaining, setRemaining] = useState(prefs.focusMinutes * 60)
  const [running, setRunning] = useState(false)
  const [immersive, setImmersive] = useState(false)
  const [subjectId, setSubjectId] = useState(activeStudent.subjects[0]?.id ?? '')
  const [taskId, setTaskId] = useState('')
  const [ambient, setAmbient] = useState(prefs.ambientSound)
  const [ambientPlaying, setAmbientPlaying] = useState(false)
  const [volume, setVolume] = useState(prefs.ambientVolume)
  const [settingsOpen, setSettingsOpen] = useState(true)
  const [sessionDone, setSessionDone] = useState(0)
  const endAt = useRef<number | null>(null)
  const finishRef = useRef<() => void>(() => {})
  const savedRef = useRef(false)
  const theme = THEMES.find((t) => t.id === prefs.focusTheme) ?? THEMES[0]
  const accent = prefs.focusAccent || theme.text
  const tasks = activeStudent.tasks.filter((t) => !t.completed && (subjectId ? t.subjectId === subjectId : true))
  const subject = activeStudent.subjects.find((s) => s.id === subjectId)
  const focusSessions = activeStudent.sessions.filter((s) => s.mode === 'focus').slice(0, 6)
  const focusMinutesToday = activeStudent.sessions.filter((s) => s.mode === 'focus' && new Date(s.date).toDateString() === new Date().toDateString()).reduce((sum, s) => sum + s.minutes, 0)
  const dayGoal = prefs.dailyGoalMinutes
  const goalProgress = Math.min(100, Math.round((focusMinutesToday / Math.max(1, dayGoal)) * 100))
  const elapsed = total - remaining
  const progress = total ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0

  useAmbient(ambient, ambientPlaying, volume)

  const reset = (nextTotal = total) => {
    setRunning(false)
    endAt.current = null
    setRemaining(nextTotal)
  }

  const switchMode = (next: Mode) => {
    const seconds = (next === 'focus' ? duration : breakDuration) * 60
    setMode(next)
    setTotal(seconds)
    setRemaining(seconds)
    setRunning(false)
    savedRef.current = false
  }

  const start = () => {
    if (remaining <= 0) return
    setRunning(true)
    endAt.current = Date.now() + remaining * 1000
  }

  const pause = () => {
    if (endAt.current) {
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setRemaining(left)
    }
    setRunning(false)
    endAt.current = null
  }

  const logPartial = () => {
    const spent = Math.round(elapsed / 60)
    if (spent < 1 || mode !== 'focus' || savedRef.current) return
    recordSession({ subjectId: subjectId || null, taskId: taskId || null, minutes: spent, date: new Date().toISOString(), mode: 'focus', focusMinutes: spent })
    savedRef.current = true
    setRemaining(0)
    setRunning(false)
    setSessionDone((n) => n + 1)
  }

  finishRef.current = () => {
    if (savedRef.current) return
    savedRef.current = true
    if (mode === 'focus') {
      recordSession({ subjectId: subjectId || null, taskId: taskId || null, minutes: duration, date: new Date().toISOString(), mode: 'focus', focusMinutes: duration })
      setSessionDone((n) => n + 1)
      const nextBreak = breakDuration * 60
      setMode('break')
      setTotal(nextBreak)
      setRemaining(nextBreak)
      setRunning(false)
    } else {
      const nextFocus = duration * 60
      setMode('focus')
      setTotal(nextFocus)
      setRemaining(nextFocus)
      setRunning(false)
    }
  }

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      if (!endAt.current) return
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0) {
        window.clearInterval(timer)
        setRunning(false)
        finishRef.current()
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (!running) return
    const prev = document.title
    document.title = `${formatClock(remaining)} · ${mode === 'focus' ? 'Focus' : 'Break'} — StudyPilot`
    return () => { document.title = prev }
  }, [running, remaining, mode])

  useEffect(() => {
    const onFullscreen = () => { if (!document.fullscreenElement) setImmersive(false) }
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => document.removeEventListener('fullscreenchange', onFullscreen)
  }, [])

  const toggleImmersive = async () => {
    if (!immersive) {
      setImmersive(true)
      try { await document.documentElement.requestFullscreen?.() } catch { /* fullscreen may be blocked */ }
    } else {
      setImmersive(false)
      try { if (document.fullscreenElement) await document.exitFullscreen() } catch { /* ignore */ }
    }
  }

  const setFocusMinutes = (v: number) => {
    setDuration(v)
    updatePrefs('study', { focusMinutes: v })
    if (!running && mode === 'focus') { const s = v * 60; setTotal(s); setRemaining(s); savedRef.current = false }
  }
  const setBreakMinutes = (v: number) => {
    setBreakDuration(v)
    updatePrefs('study', { breakMinutes: v })
    if (!running && mode === 'break') { const s = v * 60; setTotal(s); setRemaining(s); savedRef.current = false }
  }

  const timerCard = (
    <div className="flex flex-col items-center">
      <div className="relative grid place-items-center" style={{ width: 'min(290px, 76vw)', aspectRatio: '1' }}>
        <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(${accent} ${progress}%, color-mix(in srgb, ${accent} 16%, transparent) ${progress}% 100%)` }} />
        <div className="absolute inset-[10px] rounded-full" style={{ background: theme.bg, boxShadow: 'inset 0 0 60px rgba(0,0,0,0.07)' }} />
        <div className="relative z-10 text-center" style={{ color: theme.text }}>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em]" style={{ color: theme.muted }}>{mode === 'focus' ? (running ? 'Focusing' : 'Ready to focus') : 'Break time'}</p>
          <p className="mt-1 font-bold tabular-nums leading-none" style={{ fontSize: 'clamp(2.8rem, 7vw, 4.2rem)', letterSpacing: '-0.04em' }}>{formatClock(remaining)}</p>
          <p className="mt-2 text-[0.68rem]" style={{ color: theme.muted }}>{mode === 'focus' ? `${subject?.name ?? 'No subject'} · ${duration} min` : `${breakDuration} min reset`}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {!running ? <Button onClick={start} size="lg" style={{ background: accent, color: theme.id === 'midnight' || theme.id === 'forest' ? '#0a1010' : '#fff' }}><Play size={16} /> {remaining < total ? 'Resume' : mode === 'focus' ? 'Start focus' : 'Start break'}</Button> : <Button onClick={pause} size="lg" variant="secondary"><Pause size={16} /> Pause</Button>}
        <Button variant="ghost" onClick={() => reset(mode === 'focus' ? duration * 60 : breakDuration * 60)} disabled={running && remaining === total}><RotateCcw size={14} /> Reset</Button>
        {elapsed >= 60 && mode === 'focus' && !savedRef.current ? <Button variant="ghost" onClick={logPartial}>Log partial ({Math.round(elapsed / 60)}m)</Button> : null}
        <Button variant="ghost" onClick={toggleImmersive}>{immersive ? <Minimize2 size={14} /> : <Expand size={14} />} {immersive ? 'Exit immersive' : 'Immersive'}</Button>
      </div>
      <div className="mt-3 flex gap-1.5">
        <button className="chip" data-active={mode === 'focus'} onClick={() => switchMode('focus')}><Timer size={11} /> Focus</button>
        <button className="chip" data-active={mode === 'break'} onClick={() => switchMode('break')}><Coffee size={11} /> Break</button>
      </div>
      <p className="mt-4 max-w-sm text-center text-[0.68rem] faint">Sessions are saved automatically when the timer completes. Pop quizzes never interrupt Focus Mode. Ambient textures are generated locally in your browser — no audio files are downloaded.</p>
    </div>
  )

  if (immersive) {
    return (
      <div className="fixed inset-0 z-[70] flex flex-col overflow-auto p-5 animate-fade-in" style={{ background: theme.bg, color: theme.text }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.18em]" style={{ color: theme.muted }}><Sparkles size={12} /> StudyPilot · deep focus</div>
          <button className="rounded-lg border px-2.5 py-1.5 text-[0.68rem] font-semibold" style={{ borderColor: `color-mix(in srgb, ${theme.text} 20%, transparent)`, color: theme.text }} onClick={toggleImmersive}><Minimize2 size={12} className="inline" /> Exit immersive</button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center py-8">
          {timerCard}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pb-2 text-[0.65rem]" style={{ color: theme.muted }}>
          <span>{focusMinutesToday} min focused today</span>
          <span>·</span>
          <span>{goalProgress}% of your daily goal</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1"><Headphones size={11} /> ambient: {ambient === 'none' ? 'off' : ambient}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">One block at a time</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Focus Mode</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">A distraction-free timer that logs genuine focused minutes. Customise duration, breaks, atmosphere and sound. Everything is generated or stored locally.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge badge-warm"><Flame size={11} /> {focusMinutesToday} min today</span>
          <span className="badge"><CheckCircle2 size={11} /> {activeStudent.sessions.filter((s) => s.mode === 'focus').length} sessions</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <div className="p-5 md:p-7" style={{ background: theme.bg, color: theme.text }}>
            {timerCard}
          </div>
          <div className="grid gap-3 border-t p-4 sm:grid-cols-3" style={{ borderColor: 'var(--border)' }}>
            <div><p className="eyebrow">Daily focus</p><div className="mt-1 flex items-center gap-2"><Progress value={goalProgress} /><span className="text-[0.65rem] faint">{goalProgress}%</span></div><p className="mt-1 text-[0.62rem] faint">{focusMinutesToday}/{dayGoal} min</p></div>
            <div><p className="eyebrow">Sessions finished</p><p className="mt-1 text-lg font-bold numeric">{activeStudent.sessions.filter((s) => s.mode === 'focus').length}</p><p className="text-[0.62rem] faint">all time</p></div>
            <div><p className="eyebrow">Selected work</p><p className="mt-1 truncate text-xs font-semibold">{tasks.find((t) => t.id === taskId)?.title ?? 'No specific task'}</p><p className="text-[0.62rem] faint">{subject?.name ?? 'Choose a subject'}</p></div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="Focus setup" description="What are you working on?" icon={<Settings2 size={16} />} />
            <div className="mt-3 space-y-3">
              <Field label="Subject">
                <Select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setTaskId('') }}>
                  <option value="">No subject</option>
                  {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </Field>
              <Field label="Task (optional)">
                <Select value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                  <option value="">No specific task</option>
                  {tasks.slice(0, 12).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Focus minutes" value={duration} min={5} max={90} step={5} onChange={setFocusMinutes} format={(v) => `${v} min`} />
                <Slider label="Break minutes" value={breakDuration} min={3} max={30} step={1} onChange={setBreakMinutes} format={(v) => `${v} min`} />
              </div>
              <div className="rounded-lg border p-2.5 text-[0.66rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
                {mode === 'focus' ? (remaining === total ? 'Start when ready. The timer records only completed or explicitly logged focus time.' : running ? 'Stay with one task. If you get stuck, jot the question down and keep going.' : 'Paused. Resume when you are ready — breaks are part of the method.') : 'Break mode does not add study minutes. Stand up, look away from the screen, drink water.'}
              </div>
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Atmosphere" description="Applies to the timer and immersive view" icon={<Moon size={16} />} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              {THEMES.map((t) => (
                <button key={t.id} onClick={() => updatePrefs('study', { focusTheme: t.id })} className="overflow-hidden rounded-xl border p-2 text-left transition-transform hover:-translate-y-0.5" style={{ borderColor: prefs.focusTheme === t.id ? accent : 'var(--border)' }}>
                  <div className="h-7 rounded-md" style={{ background: t.bg, border: '1px solid rgba(0,0,0,0.08)' }} />
                  <p className="mt-1.5 text-[0.65rem] font-semibold">{t.label}</p>
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-medium">Timer accent</span>
              <input type="color" value={accent} onChange={(e) => updatePrefs('study', { focusAccent: e.target.value })} className="h-7 w-12 rounded border" style={{ borderColor: 'var(--border)' }} aria-label="Timer accent colour" />
            </div>
            <div className="mt-3">
              <p className="field-label">Ambient sound</p>
              <div className="flex flex-wrap gap-1.5">
                {SOUNDS.map((s) => (
                  <button key={s.id} className="chip" data-active={ambient === s.id} onClick={() => { setAmbient(s.id); updatePrefs('study', { ambientSound: s.id }); setAmbientPlaying(s.id !== 'none') }}><s.icon size={11} /> {s.label}</button>
                ))}
              </div>
              {ambient !== 'none' ? (
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setAmbientPlaying((v) => !v)}>{ambientPlaying ? <Pause size={12} /> : <Play size={12} />} {ambientPlaying ? 'Pause' : 'Play'}</Button>
                  <span className="text-[0.65rem] faint flex items-center gap-1"><Volume2 size={11} /> volume</span>
                  <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={(e) => { const v = Number(e.target.value) / 100; setVolume(v); updatePrefs('study', { ambientVolume: v }) }} className="flex-1" aria-label="Ambient volume" />
                </div>
              ) : null}
              <p className="mt-1.5 text-[0.62rem] faint">Textures are synthesised with the Web Audio API, so there are no external audio assets or licences.</p>
            </div>
            <Button className="mt-3 w-full" variant="secondary" onClick={toggleImmersive}><Expand size={13} /> Enter immersive focus</Button>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Focus history" description="Only completed and logged sessions count" icon={<Timer size={15} />} />
          {focusSessions.length ? (
            <div className="mt-2">
              {focusSessions.map((s) => {
                const subj = activeStudent.subjects.find((x) => x.id === s.subjectId)
                return (
                  <div key={s.id} className="flex items-center gap-2.5 border-b py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <span className="grid h-7 w-7 place-items-center rounded-lg" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Timer size={12} /></span>
                    <div className="min-w-0 flex-1"><p className="text-xs font-medium">{subj?.name ?? 'General study'}</p><p className="text-[0.62rem] faint">{relativeDay(s.date)} · {s.focusMinutes ? `${s.focusMinutes} min focus block` : 'manual study'}</p></div>
                    <span className="text-xs font-semibold numeric">{minutesLabel(s.minutes)}</span>
                  </div>
                )
              })}
            </div>
          ) : <p className="py-6 text-center text-xs faint">No focus sessions yet. Your first completed block will appear here.</p>}
        </Card>
        <Card className="card-pad">
          <SectionHeader title="Why it works" description="Honest focus advice" icon={<Sun size={15} />} />
          <ul className="mt-3 space-y-2 text-[0.72rem] muted leading-relaxed">
            <li className="flex gap-2"><span style={{ color: 'var(--primary)' }}>•</span> One task per block. Multitasking feels productive and usually is not.</li>
            <li className="flex gap-2"><span style={{ color: 'var(--primary)' }}>•</span> Breaks are part of the method. Your brain consolidates during them.</li>
            <li className="flex gap-2"><span style={{ color: 'var(--primary)' }}>•</span> Twenty-five focused minutes beat two hours of half-attention.</li>
            <li className="flex gap-2"><span style={{ color: 'var(--primary)' }}>•</span> If you stop early, logging the honest partial session is better than pretending.</li>
          </ul>
          <Link to="/work" className="mt-3 inline-flex text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Pick a task from My Work →</Link>
        </Card>
      </div>
    </div>
  )
}

function useAmbient(type: string, playing: boolean, volume: number) {
  const ctxRef = useRef<AudioContext | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  useEffect(() => {
    if (!playing || type === 'none') return
    try {
      const ctx = new AudioContext()
      ctxRef.current = ctx
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let last = 0
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1
        last = (last + 0.02 * white) / 1.02
        data[i] = last * 3.5
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const filter = ctx.createBiquadFilter()
      if (type === 'rain') { filter.type = 'bandpass'; filter.frequency.value = 1600; filter.Q.value = 0.6 }
      else if (type === 'ocean') { filter.type = 'lowpass'; filter.frequency.value = 500; filter.Q.value = 0.4 }
      else if (type === 'forest') { filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 0.5 }
      else { filter.type = 'lowpass'; filter.frequency.value = 6000 }
      const gain = ctx.createGain()
      gain.gain.value = 0.0001
      gain.gain.linearRampToValueAtTime(volume * 0.22, ctx.currentTime + 0.8)
      source.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      source.start()
      gainRef.current = gain
      let lfo: number | undefined
      if (type === 'ocean') {
        lfo = window.setInterval(() => {
          if (!gainRef.current || !ctxRef.current) return
          gainRef.current.gain.linearRampToValueAtTime(volume * 0.3, ctxRef.current.currentTime + 1.4)
          gainRef.current.gain.linearRampToValueAtTime(volume * 0.12, ctxRef.current.currentTime + 3.4)
        }, 3600)
      }
      return () => {
        if (lfo) window.clearInterval(lfo)
        try { source.stop() } catch { /* already stopped */ }
        void ctx.close()
        ctxRef.current = null
        gainRef.current = null
      }
    } catch {
      return undefined
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, playing])

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.linearRampToValueAtTime(Math.max(0.0001, volume * 0.22), ctxRef.current.currentTime + 0.3)
    }
  }, [volume])
}

function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
