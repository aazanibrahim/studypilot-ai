import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownRight, ArrowUpRight, BookOpen, CalendarCheck2, Clock3, Crown, Flame, GraduationCap,
  Plus, Sparkles, Target, Trash2, TrendingUp
} from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, PolarAngleAxis,
  PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { useApp } from '../../store/AppStore'
import { letterGrade, overallAverage, predictGrade, subjectGradeAverage } from '../../lib/grades'
import { subjectMastery, weakTopics, strongTopics as getStrongTopics } from '../../lib/mastery'
import { studyStreak, weeklyStudyMinutes } from '../../lib/priority'
import { averageAccuracy } from '../../lib/ai'
import { addDays, dateKey, formatDate, minutesLabel, round, uid } from '../../lib/utils'
import { Button, Card, EmptyState, Field, Input, Modal, Progress, Ring, SectionHeader, Select } from '../../components/ui'

export function ProgressPage() {
  const { activeProfile, activeStudent, activeMastery, addGrade, deleteGrade } = useApp()
  const prefs = activeProfile.preferences.study
  const [range, setRange] = useState<7 | 30 | 90>(30)
  const [gradeModal, setGradeModal] = useState(false)
  const [draft, setDraft] = useState({ subjectId: activeStudent.subjects[0]?.id ?? '', title: '', score: '80', max: '100', date: dateKey() })

  const now = new Date()
  const streak = studyStreak(activeStudent.sessions, now)
  const weekMinutes = weeklyStudyMinutes(activeStudent.sessions, now)
  const totalMinutes = activeStudent.sessions.reduce((s, x) => s + x.minutes, 0)
  const accuracy = averageAccuracy(activeStudent)
  const avgGrade = overallAverage(activeStudent.grades)
  const weak = weakTopics(activeMastery, 5)
  const strong = getStrongTopics(activeMastery, 5)
  const assessed = Object.values(activeMastery).filter((m) => m.mastery !== null)
  const overall = predictGrade(activeStudent.grades, null)
  const completedTasks = activeStudent.tasks.filter((t) => t.completed).length
  const taskCompletion = activeStudent.tasks.length ? Math.round((completedTasks / activeStudent.tasks.length) * 100) : 0
  const studyGoalProgress = Math.min(100, Math.round((weekMinutes / Math.max(1, prefs.dailyGoalMinutes * 7)) * 100))
  const dueCards = activeStudent.flashcards.filter((c) => new Date(c.due).getTime() <= now.getTime()).length

  const activityData = useMemo(() => Array.from({ length: range }, (_, i) => {
    const date = addDays(now, i - range + 1)
    const minutes = activeStudent.sessions.filter((s) => dateKey(new Date(s.date)) === dateKey(date)).reduce((sum, s) => sum + s.minutes, 0)
    const quizzes = activeStudent.attempts.filter((a) => dateKey(new Date(a.completedAt)) === dateKey(date)).length
    return { date: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), short: date.toLocaleDateString(undefined, { weekday: 'short' }), minutes, quizzes }
  }), [activeStudent, range, now])

  const accuracyData = [...activeStudent.attempts].reverse().slice(-12).map((a, i) => ({ name: `${i + 1}`, accuracy: a.accuracy, title: a.title, date: formatDate(a.completedAt, prefs.dateFormat) }))

  const subjectData = activeStudent.subjects.map((subject) => {
    const mastery = subjectMastery(subject, activeMastery)
    const grade = subjectGradeAverage(activeStudent.grades, subject)
    const attempts = activeStudent.attempts.filter((a) => a.subjectId === subject.id)
    const acc = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.accuracy, 0) / attempts.length) : null
    return { id: subject.id, name: subject.name, color: subject.color, mastery: mastery.value ?? 0, masteryRaw: mastery.value, grade: grade !== null ? Math.round(grade) : 0, gradeRaw: grade, accuracy: acc ?? 0, accuracyRaw: acc, assessed: mastery.assessed, total: mastery.total }
  })

  const radarData = subjectData.filter((s) => s.masteryRaw !== null).map((s) => ({ subject: s.name, mastery: s.mastery }))

  const gradeRows = activeStudent.subjects.map((subject) => {
    const prediction = predictGrade(activeStudent.grades, subject.id)
    return { subject, prediction }
  })

  const saveGrade = () => {
    const score = Number(draft.score)
    const max = Number(draft.max) || 100
    if (!draft.title.trim() || Number.isNaN(score)) return
    addGrade({ id: uid('grade'), subjectId: draft.subjectId, title: draft.title, score, max, date: new Date(`${draft.date}T12:00:00`).toISOString(), weight: 1 })
    setGradeModal(false)
    setDraft({ ...draft, title: '', score: '80' })
  }

  const gradeDisplay = (value: number | null) => {
    if (value === null) return '—'
    return prefs.gradingSystem === 'letter' ? `${letterGrade(value, prefs.boundaries)} (${Math.round(value)}%)` : `${Math.round(value)}%`
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Evidence, not vibes</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">My Progress</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Study habits, quiz performance, topic mastery and a transparent grade estimate. Every number is computed from your stored activity.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setGradeModal(true)}><Plus size={14} /> Add grade</Button>
          <Link to="/learn?tab=quiz" className="btn btn-primary"><Sparkles size={14} /> Get more evidence</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="card-pad">
          <div className="flex items-start justify-between">
            <div><p className="eyebrow">Grade average</p><p className="display-title mt-1 text-2xl">{gradeDisplay(avgGrade)}</p><p className="text-[0.65rem] faint mt-1">{activeStudent.grades.length} recorded assessments</p></div>
            <span className="icon-badge"><GraduationCap size={17} /></span>
          </div>
        </Card>
        <Card className="card-pad">
          <div className="flex items-start justify-between">
            <div><p className="eyebrow">Quiz accuracy</p><p className="display-title mt-1 text-2xl">{accuracy !== null ? `${accuracy}%` : '—'}</p><p className="text-[0.65rem] faint mt-1">{activeStudent.attempts.length} attempts · {assessed.length} topics assessed</p></div>
            <span className="icon-badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Target size={17} /></span>
          </div>
        </Card>
        <Card className="card-pad">
          <div className="flex items-start justify-between">
            <div><p className="eyebrow">Study time</p><p className="display-title mt-1 text-2xl">{minutesLabel(totalMinutes)}</p><p className="text-[0.65rem] faint mt-1">{minutesLabel(weekMinutes)} this week · {streak}d streak</p></div>
            <span className="icon-badge" style={{ background: 'color-mix(in srgb, var(--secondary) 15%, transparent)', color: 'var(--secondary)' }}><Clock3 size={17} /></span>
          </div>
        </Card>
        <Card className="card-pad">
          <div className="flex items-start justify-between">
            <div><p className="eyebrow">Task completion</p><p className="display-title mt-1 text-2xl">{taskCompletion}%</p><p className="text-[0.65rem] faint mt-1">{completedTasks} of {activeStudent.tasks.length} tasks complete</p></div>
            <span className="icon-badge" style={{ background: 'color-mix(in srgb, #2f9e6e 13%, transparent)', color: '#2f9e6e' }}><CalendarCheck2 size={17} /></span>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Study activity" description="Recorded focus and manual sessions. Empty days are data too." action={<div className="flex gap-1">{([7, 30, 90] as const).map((r) => <button key={r} className="chip" data-active={range === r} onClick={() => setRange(r)}>{r}d</button>)}</div>} icon={<Flame size={16} />} />
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData} margin={{ top: 5, right: 5, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} interval={range > 14 ? Math.ceil(range / 8) : 0} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip formatter={(value: number, name: string) => [name === 'minutes' ? `${value} min` : value, name === 'minutes' ? 'Study' : 'Quizzes']} />
                <Bar dataKey="minutes" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={range === 90 ? 8 : 26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="surface-inset p-3"><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Weekly goal</p><div className="mt-2 flex items-center gap-2"><Progress value={studyGoalProgress} /><span className="text-[0.65rem] faint">{studyGoalProgress}%</span></div></div>
            <div className="surface-inset p-3"><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Flashcards due</p><p className="mt-1 text-sm font-semibold">{dueCards} ready for review</p></div>
            <div className="surface-inset p-3"><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Consistency</p><p className="mt-1 text-sm font-semibold">{streak} day streak</p></div>
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeader title="Subject mastery" description="Only topics with real evidence" icon={<Target size={16} />} />
          {radarData.length >= 3 ? (
            <div className="mt-2 h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="68%">
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-faint)', fontSize: 10 }} />
                  <Radar dataKey="mastery" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} strokeWidth={2} />
                  <Tooltip formatter={(v: number) => [`${v}%`, 'Mastery']} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={<Target size={22} />} title="Not enough assessed subjects" description="At least three subjects with evidence are needed for a radar view. Try baseline quizzes in your other subjects." action={<Link to="/learn?tab=quiz" className="btn btn-secondary btn-sm">Build a quiz</Link>} />
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Subject performance" description="Mastery, grade average and quiz accuracy side by side. Missing bars mean not assessed — not zero." icon={<BookOpen size={16} />} />
          <div className="mt-4 overflow-x-auto">
            <table className="table-base min-w-[560px]">
              <thead><tr><th>Subject</th><th>Mastery</th><th>Grade avg</th><th>Quiz acc.</th><th>Assessed topics</th></tr></thead>
              <tbody>
                {subjectData.map((s) => (
                  <tr key={s.id}>
                    <td><span className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-20"><Progress value={s.mastery} color={s.color} className="!h-1.5" /></div>
                        <span className="text-[0.68rem] numeric">{s.masteryRaw !== null ? `${s.mastery}%` : '—'}</span>
                      </div>
                    </td>
                    <td className="numeric">{s.gradeRaw !== null ? `${s.grade}%` : '—'}</td>
                    <td className="numeric">{s.accuracyRaw !== null ? `${s.accuracy}%` : '—'}</td>
                    <td className="faint">{s.assessed}/{s.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card className="card-pad">
          <SectionHeader title="Strongest topics" description="Protect these with spaced review" icon={<TrendingUp size={16} />} />
          <div className="mt-3 space-y-2.5">
            {strong.length ? strong.map((s) => (
              <div key={s.topicKey}>
                <div className="flex justify-between text-xs"><span className="font-medium">{s.topicName}</span><span className="numeric">{s.mastery}%</span></div>
                <Progress value={s.mastery ?? 0} className="mt-1 !h-1.5" />
              </div>
            )) : <p className="text-xs faint">No strong topics yet. They will appear automatically as evidence grows.</p>}
          </div>
          <hr className="divider my-4" />
          <SectionHeader title="Focus topics" description="Lowest evidence-backed mastery" icon={<Target size={15} />} />
          <div className="mt-3 space-y-2">
            {weak.length ? weak.slice(0, 4).map((s) => <div key={s.topicKey} className="flex items-center justify-between text-xs"><span>{s.topicName}</span><span className="badge badge-accent">{s.mastery}%</span></div>) : <p className="text-xs faint">No weak topics identified yet.</p>}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Grade tracker & future estimate" description="Transparent weighted trend. These are estimates, never guarantees." icon={<GraduationCap size={16} />} action={<Button size="sm" variant="ghost" onClick={() => setGradeModal(true)}><Plus size={12} /> Record grade</Button>} />
          {activeStudent.grades.length ? (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Current weighted</p><p className="display-title mt-1 text-xl">{gradeDisplay(overall.current)}</p></div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Estimated +2 weeks</p><p className="display-title mt-1 text-xl" style={{ color: 'var(--primary)' }}>{gradeDisplay(overall.predicted)}</p><p className="text-[0.6rem] faint mt-1">{overall.confidence} confidence</p></div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Trend</p><p className="display-title mt-1 text-xl flex items-center gap-1">{overall.slopePerWeek >= 0 ? <ArrowUpRight size={18} style={{ color: '#2f9e6e' }} /> : <ArrowDownRight size={18} style={{ color: 'var(--accent)' }} />}{Math.abs(overall.slopePerWeek).toFixed(1)} pts/wk</p></div>
              </div>
              <div className="mt-4 h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[...activeStudent.grades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((g) => ({ date: new Date(g.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), score: round((g.score / g.max) * 100, 1), title: g.title, subject: activeStudent.subjects.find((s) => s.id === g.subjectId)?.name }))} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value: number) => [`${value}%`, 'Score']} labelFormatter={(_label, payload) => payload?.[0]?.payload?.title ?? ''} />
                    <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--primary)' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <details className="mt-2 text-[0.7rem] faint">
                <summary className="cursor-pointer font-semibold">How is the estimate calculated?</summary>
                <p className="mt-1.5 leading-relaxed">{overall.method} Current data: {overall.sampleSize} recorded assessments. Confidence rises with more evidence. StudyPilot does not use the estimate to label you — it only helps you plan.</p>
              </details>
              <div className="mt-4 overflow-x-auto">
                <table className="table-base min-w-[500px]">
                  <thead><tr><th>Subject</th><th>Current</th><th>Estimate</th><th>Trend</th><th>Evidence</th></tr></thead>
                  <tbody>
                    {gradeRows.filter((r) => r.prediction.current !== null).map(({ subject, prediction }) => (
                      <tr key={subject.id}>
                        <td className="font-medium">{subject.name}</td>
                        <td className="numeric">{prediction.current !== null ? `${Math.round(prediction.current)}%` : '—'}</td>
                        <td className="numeric" style={{ color: 'var(--primary)' }}>{prediction.predicted !== null ? `${Math.round(prediction.predicted)}%` : 'Need 2+ grades'}</td>
                        <td className="numeric">{prediction.slopePerWeek >= 0 ? '+' : ''}{prediction.slopePerWeek}/wk</td>
                        <td className="faint">{prediction.sampleSize} · {prediction.confidence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <EmptyState icon={<GraduationCap size={22} />} title="No grades recorded yet" description="Add assessments to unlock the grade tracker, letter boundaries and a transparent trend estimate." action={<Button size="sm" onClick={() => setGradeModal(true)}>Record a grade</Button>} />
          )}
        </Card>

        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="Quiz accuracy trend" description={accuracy !== null ? `${accuracy}% overall` : 'No attempts yet'} icon={<Target size={15} />} />
            {accuracyData.length ? (
              <div className="mt-3 h-[170px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={accuracyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <defs><linearGradient id="accuracyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => [`${v}%`, 'Accuracy']} />
                    <Area type="monotone" dataKey="accuracy" stroke="var(--primary)" fill="url(#accuracyFill)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="py-6 text-center text-xs faint">Complete a quiz to start the trend.</p>}
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Recent grades" description="Delete mistakes freely" action={<button className="text-[0.68rem] font-semibold" style={{ color: 'var(--primary)' }} onClick={() => setGradeModal(true)}>Add</button>} />
            <div className="mt-2 max-h-[240px] overflow-y-auto">
              {[...activeStudent.grades].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8).map((g) => (
                <div key={g.id} className="flex items-center gap-2 border-b py-2 last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <div className="min-w-0 flex-1"><p className="text-[0.7rem] font-medium truncate">{g.title}</p><p className="text-[0.6rem] faint">{activeStudent.subjects.find((s) => s.id === g.subjectId)?.name} · {formatDate(g.date, prefs.dateFormat)}</p></div>
                  <span className="text-xs font-semibold numeric">{Math.round((g.score / g.max) * 100)}%</span>
                  <button className="icon-btn !h-6 !w-6" onClick={() => deleteGrade(g.id)} aria-label="Delete grade"><Trash2 size={10} /></button>
                </div>
              ))}
              {!activeStudent.grades.length ? <p className="py-4 text-center text-xs faint">No grades yet.</p> : null}
            </div>
          </Card>
          <Card className="card-pad">
            <div className="flex items-center gap-2 text-xs"><Crown size={14} style={{ color: 'var(--secondary)' }} /><span className="font-semibold">Achievement progress</span><span className="ml-auto faint">{activeStudent.achievements.length} unlocked</span></div>
            <div className="mt-2 flex flex-wrap gap-1.5">{activeStudent.achievements.slice(0, 6).map((a) => <span key={a.id} className="badge badge-warm">{a.id.replace(/_/g, ' ')}</span>)}</div>
          </Card>
        </div>
      </div>

      <div className="rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
        <strong style={{ color: 'var(--text-muted)' }}>Honest limitations:</strong> grade estimates use a simple weighted linear trend across your recorded grades. They do not model examiner difficulty, missing work or future performance. Mastery is a separate evidence estimate from answered questions. Neither is a guarantee.
      </div>

      <Modal open={gradeModal} onClose={() => setGradeModal(false)} title="Record a grade" description="Only the active profile sees private grades. They never appear in community or leaderboards." footer={<><Button variant="ghost" onClick={() => setGradeModal(false)}>Cancel</Button><Button onClick={saveGrade}>Save grade</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Subject" className="sm:col-span-2"><Select value={draft.subjectId} onChange={(e) => setDraft({ ...draft, subjectId: e.target.value })}>{activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Field label="Assessment" className="sm:col-span-2"><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Mid-unit assessment" /></Field>
          <Field label="Score"><Input type="number" value={draft.score} onChange={(e) => setDraft({ ...draft, score: e.target.value })} /></Field>
          <Field label="Out of"><Input type="number" value={draft.max} onChange={(e) => setDraft({ ...draft, max: e.target.value })} /></Field>
          <Field label="Date" className="sm:col-span-2"><Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
        </div>
        <p className="mt-3 text-[0.68rem] faint">Letter boundaries ({prefs.boundaries.A}/{prefs.boundaries.B}/{prefs.boundaries.C}/{prefs.boundaries.D}) can be customised in Settings → Study preferences.</p>
      </Modal>
    </div>
  )
}
