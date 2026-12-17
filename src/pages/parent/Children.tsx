import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Clock3, Flame, GraduationCap,
  Heart, ShieldCheck, Target, TrendingUp, TriangleAlert, Users
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../../store/AppStore'
import { buildParentSummary, parentReportRows } from '../../lib/parent'
import { minutesLabel, relativeDay } from '../../lib/utils'
import { Avatar, Card, EmptyState, Progress, SectionHeader, Tabs, Toggle } from '../../components/ui'
import { FEATURE_INFO, FEATURE_KEYS, featureStatus } from '../../lib/features'
import { MasteryBar, TaskRow } from '../../components/study'

type Tab = 'overview' | 'work' | 'progress'

export function ParentChildrenPage() {
  const { state, activeProfile, setParentControl } = useApp()
  const [params, setParams] = useSearchParams()
  const linked = (activeProfile.linkedChildren ?? []).map((id) => state.profiles.find((p) => p.id === id && p.role === 'student')).filter(Boolean)
  const initial = params.get('child') ?? linked[0]?.id ?? ''
  const [childId, setChildId] = useState(initial)
  const [tab, setTab] = useState<Tab>('overview')
  const child = linked.find((p) => p?.id === childId) ?? linked[0]
  const data = child ? state.students[child.id] : null
  const summary = child && data ? buildParentSummary(child, data) : null
  const rows = data ? parentReportRows(data) : []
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
          <p className="mt-1.5 max-w-xl text-sm faint">Everything here is read-only. Parents can see their child’s work and progress but never change it. The one thing you can change is which reward features your child sees.</p>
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

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'work', label: 'Workload', count: summary.metrics.openTasks }, { id: 'progress', label: 'Progress' }]} />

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
              <SectionHeader title="Focus controls" description={`Choose what ${child.displayName.split(' ')[0]} can use`} icon={<ShieldCheck size={15} />} />
              <div className="mt-3 space-y-3">
                {(() => {
                  const status = featureStatus(child, state.parentControls?.[child.id])
                  return FEATURE_KEYS.map((key) => (
                    <Toggle
                      key={key}
                      checked={!status[key].blockedByParent}
                      onChange={(allowed) => setParentControl(child.id, key, allowed)}
                      label={`Allow ${FEATURE_INFO[key].label}`}
                      description={status[key].blockedByParent ? 'Blocked: hidden from your child and they cannot switch it on.' : status[key].on ? 'Allowed and switched on by your child.' : 'Allowed, but your child has it switched off.'}
                    />
                  ))
                })()}
              </div>
              <p className="mt-3 text-[0.62rem] faint leading-relaxed">Blocking hides the page from your child’s sidebar and hides its counters, so they can focus on studying. Coins, XP and results are kept, not deleted.</p>
            </Card>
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
              <div className="flex items-start gap-2"><ShieldCheck size={14} className="mt-0.5" style={{ color: 'var(--primary)' }} /><p className="text-[0.65rem] faint leading-relaxed">Academic access is read-only and limited to the fictional linked family. Parents cannot change schoolwork, grades or settings, only the focus controls above. Student notes, answers and personal appearance settings are not exposed.</p></div>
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

    </div>
  )
}
