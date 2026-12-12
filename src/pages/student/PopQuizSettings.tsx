import { Link } from 'react-router-dom'
import { AlarmClock, Bell, BellOff, Check, Clock3, Info, Play, RotateCcw, Sparkles, Target, Wand2 } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { QuestionType } from '../../types'
import { dateKey, formatDate, withinHours } from '../../lib/utils'
import { Button, Card, Field, Input, SectionHeader, Select, Slider, Toggle } from '../../components/ui'

const FREQUENCIES = [
  { value: 5, label: 'Every 5 minutes' },
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
  { value: 45, label: 'Every 45 minutes' },
  { value: 60, label: 'Every hour' },
  { value: 90, label: 'Every 90 minutes' },
  { value: 120, label: 'Every 2 hours' },
  { value: 180, label: 'Every 3 hours' },
  { value: 360, label: 'Every 6 hours' },
  { value: 720, label: 'Twice a day' },
  { value: 1440, label: 'Once a day' },
]

export function PopQuizSettingsPage() {
  const { activeProfile, activeStudent, activeMastery, updatePrefs, updatePopRuntime } = useApp()
  const prefs = activeProfile.preferences.popQuiz
  const grade = activeProfile.gradeLevel ?? 8
  const subject = activeProfile.preferences.study.weakTopicKeys
  const nextAt = activeStudent.popQuiz.nextAt
  const active = prefs.enabled && withinHours(new Date(), prefs.allowedStart, prefs.allowedEnd)

  const schedule = () => {
    const now = Date.now()
    const minutes = prefs.mode === 'scheduled' ? prefs.frequencyMinutes : Math.round((prefs.randomMin + prefs.randomMax) / 2)
    updatePopRuntime({ nextAt: new Date(now + Math.max(1, minutes) * 60000).toISOString(), lastShownAt: null, dayKey: dateKey() })
  }

  return (
    <div className="mx-auto max-w-5xl animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Short, optional retrieval</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Pop Quiz Settings</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Pop quizzes are personalised from your weak topics, recent learning and revision timing. They never interrupt exams, quizzes, focus sessions or unsaved forms — and skipping is free.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => window.dispatchEvent(new CustomEvent('sp:popquiz-preview'))}><Play size={13} /> Preview now</Button>
          <Link to="/settings" className="btn btn-ghost btn-sm">All settings</Link>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5" style={{ background: 'linear-gradient(115deg, color-mix(in srgb, var(--primary) 9%, var(--surface)), var(--surface))' }}>
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: prefs.enabled ? 'var(--primary-soft)' : 'var(--accent-soft)', color: prefs.enabled ? 'var(--primary)' : 'var(--accent)' }}>{prefs.enabled ? <Bell size={20} /> : <BellOff size={20} />}</span>
            <div>
              <p className="text-sm font-semibold">{prefs.enabled ? 'Pop quizzes are enabled' : 'Pop quizzes are off'}</p>
              <p className="mt-0.5 text-[0.7rem] faint">{prefs.enabled ? `${active ? 'Within your allowed hours.' : 'Outside your allowed hours right now.'} Next planned around ${formatDate(nextAt, activeProfile.preferences.study.dateFormat, true, activeProfile.preferences.study.timeFormat)}.` : 'You will not be interrupted. All other learning features remain available.'}</p>
            </div>
          </div>
          <Toggle checked={prefs.enabled} onChange={(v) => { updatePrefs('popQuiz', { enabled: v }); if (v) schedule() }} label="" />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="card-pad">
          <SectionHeader title="When they appear" description="Scheduling is stored and survives refresh" icon={<Clock3 size={16} />} />
          <div className="mt-4 grid gap-4">
            <Field label="Schedule style">
              <div className="flex gap-1.5">
                <button className="chip" data-active={prefs.mode === 'random'} onClick={() => { updatePrefs('popQuiz', { mode: 'random' }); schedule() }}>Random interval</button>
                <button className="chip" data-active={prefs.mode === 'scheduled'} onClick={() => { updatePrefs('popQuiz', { mode: 'scheduled' }); schedule() }}>Fixed frequency</button>
              </div>
            </Field>
            {prefs.mode === 'scheduled' ? (
              <>
                <Field label="Frequency preset">
                  <Select value={FREQUENCIES.some((f) => f.value === prefs.frequencyMinutes) ? prefs.frequencyMinutes : -1} onChange={(e) => { if (e.target.value === '-1') return; updatePrefs('popQuiz', { frequencyMinutes: Number(e.target.value) }); updatePopRuntime({ nextAt: new Date(Date.now() + Number(e.target.value) * 60000).toISOString() }) }}>
                    {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    {!FREQUENCIES.some((f) => f.value === prefs.frequencyMinutes) ? <option value={-1}>{prefs.frequencyMinutes} min (custom)</option> : null}
                  </Select>
                </Field>
                <Field label="Custom frequency (minutes)" hint="Any value from 5 minutes to one week.">
                  <Input type="number" min={5} max={10080} value={prefs.frequencyMinutes} onChange={(e) => updatePrefs('popQuiz', { frequencyMinutes: Math.max(5, Math.min(10080, Number(e.target.value) || 5)) })} />
                </Field>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Min interval" value={prefs.randomMin} min={5} max={480} step={5} onChange={(v) => updatePrefs('popQuiz', { randomMin: v })} format={(v) => `${v} min`} />
                <Slider label="Max interval" value={prefs.randomMax} min={10} max={720} step={5} onChange={(v) => updatePrefs('popQuiz', { randomMax: v })} format={(v) => `${v} min`} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Minimum gap"><Select value={prefs.minGapMinutes} onChange={(e) => updatePrefs('popQuiz', { minGapMinutes: Number(e.target.value) })}>{[5, 15, 30, 60, 120].map((m) => <option key={m} value={m}>{m} min</option>)}</Select></Field>
              <Field label="Maximum per day"><Select value={prefs.maxPerDay} onChange={(e) => updatePrefs('popQuiz', { maxPerDay: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Allowed from"><input type="time" className="input" value={prefs.allowedStart} onChange={(e) => updatePrefs('popQuiz', { allowedStart: e.target.value })} /></Field>
              <Field label="Allowed until"><input type="time" className="input" value={prefs.allowedEnd} onChange={(e) => updatePrefs('popQuiz', { allowedEnd: e.target.value })} /></Field>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
              <Toggle checked={activeProfile.preferences.notifications.quietHours.enabled} onChange={(v) => updatePrefs('notifications', { quietHours: { ...activeProfile.preferences.notifications.quietHours, enabled: v } })} label="Respect quiet hours" description="Pop quizzes stay silent during this window, even if they are due." />
              {activeProfile.preferences.notifications.quietHours.enabled ? (
                <div className="mt-2 flex items-center gap-2">
                  <input type="time" className="input !w-auto" value={activeProfile.preferences.notifications.quietHours.start} onChange={(e) => updatePrefs('notifications', { quietHours: { ...activeProfile.preferences.notifications.quietHours, start: e.target.value } })} aria-label="Pop quiz quiet hours start" />
                  <span className="text-xs faint">to</span>
                  <input type="time" className="input !w-auto" value={activeProfile.preferences.notifications.quietHours.end} onChange={(e) => updatePrefs('notifications', { quietHours: { ...activeProfile.preferences.notifications.quietHours, end: e.target.value } })} aria-label="Pop quiz quiet hours end" />
                </div>
              ) : null}
            </div>
            <p className="rounded-lg p-2.5 text-[0.65rem] faint leading-relaxed" style={{ background: 'var(--primary-faint)' }}>Younger learners get gentler defaults: fewer prompts, fewer questions and no pressure. You can change everything here. Today: {activeStudent.popQuiz.shownToday} shown / {prefs.maxPerDay} max; {activeStudent.popQuiz.skipped} skipped.</p>
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeader title="What gets quizzed" description="Personalised to mastery and recent learning" icon={<Target size={16} />} />
          <div className="mt-4 grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Questions"><Select value={prefs.questionCount} onChange={(e) => updatePrefs('popQuiz', { questionCount: Number(e.target.value) })}>{[3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
              <Field label="Difficulty"><Select value={prefs.difficulty} onChange={(e) => updatePrefs('popQuiz', { difficulty: e.target.value as typeof prefs.difficulty })}><option value="easy">Easy</option><option value="standard">Standard</option><option value="hard">Hard</option></Select></Field>
              <Field label="Time limit"><Select value={prefs.timeLimitSeconds} onChange={(e) => updatePrefs('popQuiz', { timeLimitSeconds: Number(e.target.value) })}>{[60, 120, 180, 240, 300].map((s) => <option key={s} value={s}>{s / 60} min</option>)}</Select></Field>
              <Field label="Ranked eligibility"><span className="badge">{prefs.difficulty === 'standard' && prefs.questionCount >= 5 ? 'Can count if 80%+' : 'Unranked practice'}</span></Field>
            </div>
            <Field label="Allowed subjects" hint="Leave all unselected to use every subject.">
              <div className="flex flex-wrap gap-1.5">
                {activeStudent.subjects.map((s) => (
                  <button key={s.id} className="chip" data-active={prefs.subjects.includes(s.id)} onClick={() => updatePrefs('popQuiz', { subjects: prefs.subjects.includes(s.id) ? prefs.subjects.filter((id) => id !== s.id) : [...prefs.subjects, s.id] })}>{s.name}</button>
                ))}
              </div>
            </Field>
            <Field label="Allowed question types">
              <div className="flex flex-wrap gap-1.5">
                {([
                  ['mcq', 'Multiple choice'], ['truefalse', 'True/false'], ['multi', 'Multiple answer'], ['short', 'Short answer'], ['math', 'Maths'],
                ] as [QuestionType, string][]).map(([id, label]) => (
                  <button key={id} className="chip" data-active={prefs.types.includes(id)} onClick={() => updatePrefs('popQuiz', { types: prefs.types.includes(id) ? (prefs.types.length > 1 ? prefs.types.filter((t) => t !== id) : prefs.types) : [...prefs.types, id] })}>{label}</button>
                ))}
              </div>
            </Field>
            <Toggle checked={prefs.weakPriority} onChange={(v) => updatePrefs('popQuiz', { weakPriority: v })} label="Prioritise weak topics" description="Occasionally revisits mastered topics too, so knowledge stays warm. Turn off for a broader mix." />
            <Toggle checked={prefs.sound} onChange={(v) => updatePrefs('popQuiz', { sound: v })} label="Chime when a pop quiz appears" description="Only while the app is open and not in Do Not Disturb." />
            <Toggle checked={prefs.animation} onChange={(v) => updatePrefs('popQuiz', { animation: v })} label="Animated entrance" description="Small pop-in animation. Respects reduced motion." />
          </div>
        </Card>
      </div>

      <Card className="card-pad">
        <SectionHeader title="How and why this works" description="Fully explainable, never a fake AI claim" icon={<Sparkles size={16} />} />
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-xs font-semibold">1 · Topic choice</p><p className="mt-1 text-[0.68rem] faint leading-relaxed">The scheduler filters your allowed subjects. If weak-topic priority is on, it prefers the lowest evidence-backed mastery. About one in five prompts revisits a strong topic for spaced retrieval.</p></div>
          <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-xs font-semibold">2 · Question choice</p><p className="mt-1 text-[0.68rem] faint leading-relaxed">Questions come from verified offline templates at grade-appropriate difficulty. Recently seen question IDs are deprioritised to avoid repeats.</p></div>
          <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-xs font-semibold">3 · Respect</p><p className="mt-1 text-[0.68rem] faint leading-relaxed">No interruption during quizzes, focus sessions or open dialogs. Allowed hours, quiet hours, minimum gap and daily limits apply. Skip never loses XP or breaks a streak.</p></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => window.dispatchEvent(new CustomEvent('sp:popquiz-preview'))}><Wand2 size={14} /> Preview a personalised pop quiz</Button>
          <Button variant="ghost" onClick={schedule}><RotateCcw size={14} /> Reschedule next prompt</Button>
          <span className="badge"><Check size={10} /> Saved automatically per profile</span>
        </div>
      </Card>

      <div className="flex items-start gap-2 rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
        <Info size={14} className="mt-0.5 flex-shrink-0" />
        <p>Pop quiz scheduling uses browser timers and persisted timestamps. It works while StudyPilot is open in a tab. It does not send OS-level alerts after the browser is fully closed. No engagement metric or “missed streak” pressure is used to force participation.</p>
      </div>
    </div>
  )
}
