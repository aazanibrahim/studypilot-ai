import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Clock3, Flame, GraduationCap,
  Heart, LockKeyhole, Plus, ShieldCheck, Target, TrendingUp, TriangleAlert, Users, X
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../../store/AppStore'
import { buildParentSummary, parentReportRows } from '../../lib/parent'
import { focusLockProgress } from '../../lib/economy'
import { FOCUS_TARGETS, focusTargetLabel, normaliseWebsite } from '../../data/focusTargets'
import type { GoalMetric } from '../../types'
import { minutesLabel, relativeDay } from '../../lib/utils'
import { Avatar, Button, Card, EmptyState, Field, Input, Progress, SectionHeader, Select, Tabs } from '../../components/ui'
import { MasteryBar, TaskRow } from '../../components/study'

type Tab = 'overview' | 'work' | 'progress' | 'focus'

export function ParentChildrenPage() {
  const { state, activeProfile, setFocusLock } = useApp()
  const [params, setParams] = useSearchParams()
  const linked = (activeProfile.linkedChildren ?? []).map((id) => state.profiles.find((p) => p.id === id && p.role === 'student')).filter(Boolean)
  const initial = params.get('child') ?? linked[0]?.id ?? ''
  const [childId, setChildId] = useState(initial)
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'focus' ? 'focus' : 'overview')
  const child = linked.find((p) => p?.id === childId) ?? linked[0]
  const data = child ? state.students[child.id] : null
  const summary = child && data ? buildParentSummary(child, data) : null
  const rows = data ? parentReportRows(data) : []
  const [lockMetric, setLockMetric] = useState<GoalMetric>('minutes')
  const [lockAmount, setLockAmount] = useState(30)
  const [blocked, setBlocked] = useState<string[]>([])
  const [customSite, setCustomSite] = useState('')
  const lockProgress = data?.focusLock?.enabled ? focusLockProgress(data, data.focusLock) : null

  useEffect(() => {
    const rule = data?.focusLock
    setLockMetric(rule?.metric ?? 'minutes')
    setLockAmount(rule?.amount ?? 30)
    setBlocked(rule?.blockedTargets ?? [])
    setCustomSite('')
  }, [childId, data?.focusLock?.updatedAt])

  const toggleTarget = (id: string) => {
    setBlocked((prev) => prev.includes(id) ? prev.filter((target) => target !== id) : [...prev, id])
  }

  const addCustomSite = () => {
    const site = normaliseWebsite(customSite)
    if (!site.includes('.')) return
    const id = `site:${site}`
    setBlocked((prev) => prev.includes(id) ? prev : [...prev, id])
    setCustomSite('')
  }

  const saveFocusGoal = () => {
    if (!child) return
    setFocusLock(child.id, {
      enabled: true,
      metric: lockMetric,
      amount: lockAmount,
      blockedTargets: blocked,
      setBy: activeProfile.displayName,
      updatedAt: new Date().toISOString(),
    })
  }
  const activity = useMemo(() => {
    if (!data) return []
    return Array.from({ length: 14 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (13 - i))
      const mins = data.sessions.filter((s) => new Date(s.date).toDateString() === date.toDateString()).reduce((s, x) => s + x.minutes, 0)
      return { day: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), minutes: mins }
    })
  }, [data])
  const gradeData = data ? [...data.grades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((g) => ({ date: new Date(g.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), percent: Math.round((g.score / g.max) * 100), title: g.title, subject: data.subjects.find((s) => s.id === g.subjectId)?.name })) : []

  const selectChild = (id: string) => {
    setChildId(id)
    const next = new URLSearchParams(params)
    next.set('child', id)
    setParams(next, { replace: true })
  }

  if (!linked.length || !child || !data || !summary) {
    return <Card><EmptyState icon={<Users size={24} />} title="No linked children" description="This demonstration parent has no child profiles." /></Card>
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Family learning view</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Children</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Academic evidence stays read-only. The one exception is the parent-set focus goal and its blocked app/site list, which the child can see but not edit.</p>
        </div>
        <Link to={`/reports?child=${child.id}`} className="btn btn-primary"><ClipboardList size={14} /> Open report</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {linked.map((p) => {
          if (!p) return null
          const d = state.students[p.id]
          const s = d ? buildParentSummary(p, d) : null
          return (
            <button key={p.id} onClick={() => selectChild(p.id)} className="rounded-[calc(var(--radius)*0.8)] border p-4 text-left transition-all hover:-translate-y-0.5" style={{ borderColor: child.id === p.id ? 'var(--primary)' : 'var(--border)', background: child.id === p.id ? 'var(--primary-faint)' : 'var(--surface)' }}>
              <div className="flex items-center gap-3">
                <Avatar avatar={p.avatar} size={44} ring={child.id === p.id} />
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{p.displayName}</p><p className="text-[0.65rem] faint">Grade {p.gradeLevel} · shared demonstration family</p></div>
                {child.id === p.id ? <span className="badge badge-primary">Selected</span> : null}
              </div>
              {s ? <p className="mt-2 line-clamp-2 text-[0.68rem] muted leading-relaxed">{s.wins[0]} {s.attention[0]}</p> : null}
            </button>
          )
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="h-1.5" style={{ background: 'var(--gradient)' }} />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <Avatar avatar={child.avatar} size={52} ring />
            <div><h2 className="display-title text-2xl">{child.displayName}</h2><p className="text-[0.7rem] faint">Grade {child.gradeLevel} · {summary.metrics.openTasks} open tasks · {summary.metrics.overdue} overdue</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="badge"><Clock3 size={10} /> {minutesLabel(summary.metrics.weekMinutes)} this week</span>
            <span className="badge"><Target size={10} /> {summary.metrics.accuracy !== null ? `${summary.metrics.accuracy}% quiz accuracy` : 'No quiz data'}</span>
            <span className="badge"><Flame size={10} /> {summary.metrics.streak}-day streak</span>
          </div>
        </div>
      </Card>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'work', label: 'Workload', count: summary.metrics.openTasks }, { id: 'progress', label: 'Progress' }, { id: 'focus', label: 'Focus goal', count: data.focusLock?.enabled ? 1 : undefined }]} />

      {tab === 'overview' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Academic snapshot" description="From the child’s shared learning evidence" icon={<GraduationCap size={16} />} />
              <div className="mt-4 grid gap-3">
                {rows.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center gap-3">
                    <span className="w-24 truncate text-xs font-medium">{r.name}</span>
                    <div className="flex-1"><MasteryBar name="" mastery={r.mastery} color={r.color} compact /></div>
                    <span className="w-16 text-right text-[0.65rem] faint">{r.grade !== null ? `Grade ${r.grade}%` : '—'}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[0.63rem] faint">Mastery is only shown when there is real evidence. “Not assessed” is honest, not a zero.</p>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="card-pad">
                <SectionHeader title="Doing well" description="Strengths worth noticing" icon={<TrendingUp size={15} />} />
                <ul className="mt-2 space-y-1.5 text-[0.7rem] muted leading-relaxed">{summary.wins.slice(0, 3).map((w) => <li key={w} className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: '#2f9e6e' }} />{w}</li>)}</ul>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Gentle focus" description="Where support helps most" icon={<Target size={15} />} />
                <ul className="mt-2 space-y-1.5 text-[0.7rem] muted leading-relaxed">{summary.attention.slice(0, 3).map((w) => <li key={w} className="flex gap-1.5"><TriangleAlert size={11} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--secondary)' }} />{w}</li>)}</ul>
              </Card>
            </div>

            <Card className="card-pad">
              <SectionHeader title="Study activity · last 14 days" description="Consistency matters more than one long session" icon={<Clock3 size={15} />} />
              <div className="mt-3 h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activity} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <defs><linearGradient id="parentStudy" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} interval={2} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => [`${v} min`, 'Study']} />
                    <Area type="monotone" dataKey="minutes" stroke="var(--primary)" strokeWidth={2} fill="url(#parentStudy)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Upcoming" description="Exams and deadlines" icon={<CalendarDays size={15} />} />
              <div className="mt-2">
                {data.tasks.filter((t) => !t.completed).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime()).slice(0, 4).map((t) => <TaskRow key={t.id} task={t} subject={data.subjects.find((s) => s.id === t.subjectId)} compact format={activeProfile.preferences.study.dateFormat} />)}
              </div>
              {summary.nextExam ? <p className="mt-2 rounded-lg p-2 text-[0.68rem]" style={{ background: 'var(--accent-soft)' }}>{summary.nextExam.title} is {relativeDay(summary.nextExam.due)}.</p> : null}
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Suggested support" description="Small, respectful actions" icon={<Heart size={15} />} />
              <div className="mt-2 space-y-2">{summary.suggestions.slice(0, 3).map((s, i) => <p key={i} className="rounded-lg border p-2.5 text-[0.68rem] muted leading-relaxed" style={{ borderColor: 'var(--border)' }}>{s}</p>)}</div>
            </Card>
            <Card className="card-pad">
              <div className="flex items-start gap-2"><ShieldCheck size={14} className="mt-0.5" style={{ color: 'var(--primary)' }} /><p className="text-[0.65rem] faint leading-relaxed">Academic access is read-only and limited to the fictional linked family. The only writable control is the parent focus goal. Student notes, answers and personal appearance settings are not exposed.</p></div>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'work' ? (
        <Card className="card-pad">
          <SectionHeader title="Workload" description={`${data.tasks.length} total tasks · ${summary.metrics.taskCompletion}% completed · read-only`} icon={<ClipboardList size={16} />} />
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div>
              <p className="field-label">Open</p>
              {data.tasks.filter((t) => !t.completed).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime()).map((t) => <TaskRow key={t.id} task={t} subject={data.subjects.find((s) => s.id === t.subjectId)} format={activeProfile.preferences.study.dateFormat} />)}
              {!summary.metrics.openTasks ? <p className="text-xs faint">No open work.</p> : null}
            </div>
            <div>
              <p className="field-label">Recently completed</p>
              {data.tasks.filter((t) => t.completed).slice(0, 8).map((t) => <TaskRow key={t.id} task={t} subject={data.subjects.find((s) => s.id === t.subjectId)} compact format={activeProfile.preferences.study.dateFormat} />)}
              {!data.tasks.some((t) => t.completed) ? <p className="text-xs faint">No completed work yet.</p> : null}
            </div>
          </div>
        </Card>
      ) : null}

      {tab === 'progress' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Grade trend" description="Recorded assessments, not a prediction" icon={<TrendingUp size={16} />} />
            {gradeData.length ? (
              <div className="mt-3 h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={gradeData} margin={{ top: 5, right: 5, left: -22, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => [`${v}%`, 'Score']} labelFormatter={(_l, payload) => payload?.[0]?.payload?.title ?? ''} />
                    <Line type="monotone" dataKey="percent" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={<GraduationCap size={22} />} title="No grades recorded" description="This space will show recorded assessment trends when the child adds grades." />}
            <div className="mt-4 overflow-x-auto">
              <table className="table-base min-w-[520px]">
                <thead><tr><th>Subject</th><th>Mastery</th><th>Grade avg</th><th>Quiz accuracy</th><th>Study time</th></tr></thead>
                <tbody>{rows.map((r) => <tr key={r.id}><td className="font-medium">{r.name}</td><td>{r.mastery !== null ? `${r.mastery}%` : 'Not assessed'}</td><td>{r.grade !== null ? `${r.grade}%` : '—'}</td><td>{r.accuracy !== null ? `${r.accuracy}%` : '—'}</td><td>{minutesLabel(r.minutes)}</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Goals & habits" description="Read-only view" icon={<Target size={15} />} />
              <div className="mt-3 space-y-2 text-[0.7rem]">
                <div className="flex justify-between"><span className="faint">Study streak</span><span className="font-semibold">{summary.metrics.streak} days</span></div>
                <div className="flex justify-between"><span className="faint">Quiz attempts</span><span className="font-semibold">{data.attempts.length}</span></div>
                <div className="flex justify-between"><span className="faint">Flashcards due</span><span className="font-semibold">{summary.metrics.dueCards}</span></div>
                <div className="flex justify-between"><span className="faint">Average grade</span><span className="font-semibold">{summary.metrics.avgGrade !== null ? `${Math.round(summary.metrics.avgGrade)}%` : '—'}</span></div>
                <div className="flex justify-between"><span className="faint">Work completion</span><span className="font-semibold">{summary.metrics.taskCompletion}%</span></div>
              </div>
              <div className="mt-3"><p className="text-[0.65rem] faint">Completion</p><Progress value={summary.metrics.taskCompletion} className="mt-1" /></div>
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Strengths & practice" description="Evidence-backed" icon={<BookOpen size={15} />} />
              {summary.strength ? <div className="mt-2"><p className="text-[0.65rem] faint">Strength</p><p className="text-xs font-semibold">{summary.strength.topicName} · {summary.strength.mastery}%</p></div> : null}
              {summary.focus ? <div className="mt-2"><p className="text-[0.65rem] faint">Practice area</p><p className="text-xs font-semibold">{summary.focus.topicName} · {summary.focus.mastery}%</p></div> : null}
              <p className="mt-2 text-[0.62rem] faint">A practice area is temporary and evidence-based. It is never a permanent label.</p>
            </Card>
            <Link to={`/reports?child=${child.id}`} className="btn btn-primary w-full"><ClipboardList size={13} /> Full weekly report <ArrowRight size={12} /></Link>
          </div>
        </div>
      ) : null}

      {tab === 'focus' ? (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <Card className="card-pad">
            <SectionHeader title={`Focus goal for ${child.displayName.split(' ')[0]}`} description="Choose a daily goal and the apps or websites that stay blocked until it is complete." icon={<LockKeyhole size={16} />} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Goal measured in">
                <Select value={lockMetric} onChange={(e) => setLockMetric(e.target.value as GoalMetric)}>
                  <option value="minutes">Study minutes</option>
                  <option value="coins">Coins earned</option>
                  <option value="quizzes">Quizzes completed</option>
                </Select>
              </Field>
              <Field label="Goal amount" hint={lockMetric === 'minutes' ? 'Minutes of study today' : lockMetric === 'coins' ? 'Quiz coins earned today' : 'Quizzes completed today'}>
                <Input type="number" min={1} max={lockMetric === 'minutes' ? 240 : lockMetric === 'coins' ? 500 : 10} value={lockAmount} onChange={(e) => setLockAmount(Math.max(1, Math.round(Number(e.target.value) || 1)))} />
              </Field>
            </div>

            <div className="mt-4">
              <p className="field-label">Blocked apps</p>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_TARGETS.filter((target) => target.kind === 'app').map((target) => {
                  const on = blocked.includes(target.id)
                  return <button key={target.id} onClick={() => toggleTarget(target.id)} className="rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold" style={{ borderColor: on ? 'var(--primary)' : 'var(--border)', background: on ? 'var(--primary-faint)' : 'var(--surface)', color: on ? 'var(--primary)' : 'var(--text-muted)' }} aria-pressed={on}>{target.label}</button>
                })}
              </div>
            </div>

            <div className="mt-3">
              <p className="field-label">Blocked websites</p>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_TARGETS.filter((target) => target.kind === 'website').map((target) => {
                  const on = blocked.includes(target.id)
                  return <button key={target.id} onClick={() => toggleTarget(target.id)} className="rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold" style={{ borderColor: on ? 'var(--primary)' : 'var(--border)', background: on ? 'var(--primary-faint)' : 'var(--surface)', color: on ? 'var(--primary)' : 'var(--text-muted)' }} aria-pressed={on}>{target.label}</button>
                })}
              </div>
            </div>

            <div className="mt-3">
              <p className="field-label">Custom website</p>
              <div className="flex gap-2">
                <Input value={customSite} onChange={(e) => setCustomSite(e.target.value)} placeholder="example.com" aria-label="Custom website domain" />
                <Button variant="secondary" onClick={addCustomSite}><Plus size={13} /> Add</Button>
              </div>
              {blocked.some((id) => id.startsWith('site:') && !FOCUS_TARGETS.some((target) => target.id === id)) ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {blocked.filter((id) => id.startsWith('site:') && !FOCUS_TARGETS.some((target) => target.id === id)).map((id) => (
                    <span key={id} className="badge"><span>{id.slice(5)}</span><button onClick={() => toggleTarget(id)} aria-label={`Remove ${id.slice(5)}`}><X size={10} /></button></span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={saveFocusGoal}><LockKeyhole size={13} /> Save focus goal</Button>
              {data.focusLock?.enabled ? <Button variant="ghost" onClick={() => setFocusLock(child.id, null)}>Remove goal</Button> : null}
            </div>
            <div className="mt-3 rounded-xl border p-3 text-[0.68rem] leading-relaxed" style={{ borderColor: 'var(--border)' }}>
              <p className="font-semibold">How the goal is enforced</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 muted">
                <li>Inside StudyPilot: Shop, Community, Leaderboard and Achievements stay locked until the goal is met.</li>
                <li>In Chrome: with the <strong>StudyPilot Focus Guard</strong> extension installed on the child&apos;s browser, the websites above are blocked until the goal is met, then unblocked. They lock again the next day.</li>
                <li>Phone and desktop apps can&apos;t be blocked from a browser — their websites are blocked instead. Use the device&apos;s parental controls for the apps themselves.</li>
              </ul>
              <p className="mt-1.5 faint">The extension picks up a new or changed goal the next time {child.displayName.split(' ')[0]} signs in to StudyPilot in that browser.</p>
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Current focus rule" description={data.focusLock?.enabled ? `Set by ${data.focusLock.setBy}` : 'No parent focus goal yet'} icon={<ShieldCheck size={15} />} />
            {data.focusLock?.enabled && lockProgress ? (
              <div className="mt-3">
                <div className="flex items-end justify-between gap-3">
                  <p className="display-title text-2xl">{lockProgress.value.toLocaleString()} / {lockProgress.target.toLocaleString()} <span className="text-sm font-semibold faint">{lockProgress.unit}</span></p>
                  <span className="text-xs font-semibold numeric">{lockProgress.percent}%</span>
                </div>
                <Progress value={lockProgress.percent} className="mt-2" />
                <p className="mt-2 text-[0.68rem] muted">{lockProgress.percent >= 100 ? 'Goal complete. The focus list is unlocked for today.' : `${lockProgress.remaining} ${lockProgress.unit} still needed today.`}</p>
                <div className="mt-3">
                  <p className="field-label">Blocked on the child’s space</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.focusLock.blockedTargets.length ? data.focusLock.blockedTargets.map((id) => <span key={id} className="badge"><LockKeyhole size={9} /> {focusTargetLabel(id)}</span>) : <span className="text-xs faint">No targets selected. The goal still applies to social and reward areas.</span>}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs faint">Set a goal on the left. The child can see the blocked list but cannot edit it.</p>
            )}
            <div className="mt-4 rounded-lg border p-2.5 text-[0.65rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
              <p className="font-semibold" style={{ color: 'var(--text)' }}>Honesty note</p>
              <p className="mt-1">StudyPilot only controls its own tabs. It cannot close or block other apps or browser tabs; that requires an operating-system or browser-level parental-control app.</p>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
