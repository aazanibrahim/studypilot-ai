import { useMemo, useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CalendarDays, CheckCircle2, ClipboardList, Download, FileText, GraduationCap, Heart, ShieldCheck, Target, TrendingUp
} from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { useApp } from '../../store/AppStore'
import { buildParentSummary, parentReportRows } from '../../lib/parent'
import { dailyGoalTargetLabel } from '../../lib/economy'
import { addDays, downloadFile, formatDate, minutesLabel, relativeDay } from '../../lib/utils'
import { Avatar, Button, Card, EmptyState, Field, Progress, SectionHeader, Select, Tabs, Toggle } from '../../components/ui'

type Period = 'weekly' | 'monthly'

export function ParentReportsPage() {
  const { state, activeProfile, updateProfile } = useApp()
  const [params, setParams] = useSearchParams()
  const linked = (activeProfile.linkedChildren ?? []).map((id) => state.profiles.find((p) => p.id === id && p.role === 'student')).filter(Boolean)
  const [childId, setChildId] = useState(params.get('child') ?? linked[0]?.id ?? '')
  const [period, setPeriod] = useState<Period>('weekly')
  const child = linked.find((p) => p?.id === childId) ?? linked[0]
  const data = child ? state.students[child.id] : null
  const reportPrefs = activeProfile.reportPrefs ?? { weekly: true, monthly: true, includeGrades: true, includeQuizzes: true, includeStudyTime: true, includeRecommendations: true }
  const summary = child && data ? buildParentSummary(child, data) : null
  const rows = data ? parentReportRows(data) : []
  const days = period === 'weekly' ? 7 : 30
  const start = addDays(new Date(), -days + 1)
  const sessions = data ? data.sessions.filter((s) => new Date(s.date) >= start) : []
  const studyMinutes = sessions.reduce((s, x) => s + x.minutes, 0)
  const completed = data ? data.tasks.filter((t) => t.completed && t.completedAt && new Date(t.completedAt) >= start) : []
  const attempts = data ? data.attempts.filter((a) => new Date(a.completedAt) >= start) : []
  const quizAccuracy = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.accuracy, 0) / attempts.length) : null
  const gradeData = data ? data.grades.filter((g) => new Date(g.date) >= start).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((g) => ({ date: new Date(g.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), percent: Math.round((g.score / g.max) * 100), title: g.title })) : []

  const setPref = (patch: Partial<NonNullable<typeof reportPrefs>>) => updateProfile({ reportPrefs: { ...reportPrefs, ...patch } })

  useEffect(() => {
    if (!reportPrefs.weekly && reportPrefs.monthly && period === 'weekly') setPeriod('monthly')
    if (!reportPrefs.monthly && reportPrefs.weekly && period === 'monthly') setPeriod('weekly')
  }, [reportPrefs.weekly, reportPrefs.monthly, period])

  const download = () => {
    if (!child || !data || !summary) return
    const text = [
      `StudyPilot AI — ${period === 'weekly' ? 'Weekly' : 'Monthly'} Progress Report`,
      `${child.displayName} · Grade ${child.gradeLevel}`,
      `Period: ${formatDate(start.toISOString(), activeProfile.preferences.study.dateFormat)} – ${formatDate(new Date().toISOString(), activeProfile.preferences.study.dateFormat)}`,
      '',
      'WHAT IS GOING WELL',
      ...summary.wins.map((w) => `- ${w}`),
      '',
      'WHERE SUPPORT HELPS',
      ...summary.attention.map((w) => `- ${w}`),
      '',
      'SUGGESTED SUPPORT',
      ...summary.suggestions.map((w) => `- ${w}`),
      '',
      'SNAPSHOT',
      `Study time: ${minutesLabel(studyMinutes)}`,
      `Tasks completed: ${completed.length}`,
      `Quiz accuracy: ${quizAccuracy !== null ? `${quizAccuracy}%` : 'No attempts'}`,
      `Current streak: ${summary.metrics.streak} days`,
      `Open tasks: ${summary.metrics.openTasks} (overdue: ${summary.metrics.overdue})`,
      '',
      'SUBJECTS',
      ...rows.map((r) => `- ${r.name}: mastery ${r.mastery !== null ? `${r.mastery}%` : 'not assessed'}; grade ${r.grade !== null ? `${r.grade}%` : '—'}; quiz accuracy ${r.accuracy !== null ? `${r.accuracy}%` : '—'}`),
      '',
      'HONESTY NOTE',
      summary.generatedNote,
      'This report is a demonstration using fictional data and does not constitute an educational or clinical assessment.',
    ].join('\n')
    downloadFile(`studypilot-report-${child.displayName.replace(/\s+/g, '-').toLowerCase()}-${period}.txt`, text, 'text/plain')
  }

  if (!child || !data || !summary) return <Card><EmptyState icon={<UsersIcon />} title="No linked child" description="This demonstration parent has no linked student profile." /></Card>
  if (!reportPrefs.weekly && !reportPrefs.monthly) {
    return (
      <div className="animate-fade-up space-y-5">
        <div><p className="eyebrow">Calm, evidence-based updates</p><h1 className="display-title mt-1 text-3xl md:text-4xl">Progress Reports</h1></div>
        <Card><EmptyState icon={<ClipboardList size={24} />} title="All reports are turned off" description="Choose weekly or monthly reports to re-enable them. This preference belongs to your parent profile and never changes your child’s data." action={<div className="flex gap-2"><Button onClick={() => setPref({ weekly: true })}>Enable weekly</Button><Button variant="ghost" onClick={() => setPref({ monthly: true })}>Enable monthly</Button></div>} /></Card>
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Calm, evidence-based updates</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Progress Reports</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Weekly and monthly summaries in plain language. You choose what the report includes. This never changes your child’s settings or learning data.</p>
        </div>
        <div className="flex gap-2"><Button variant="ghost" onClick={download}><Download size={13} /> Download report</Button><Link to={`/children?child=${child.id}`} className="btn btn-primary"><Heart size={13} /> {child.displayName.split(' ')[0]}’s space</Link></div>
      </div>

      <Card className="card-pad">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={child.id} onChange={(e) => { setChildId(e.target.value); const next = new URLSearchParams(params); next.set('child', e.target.value); setParams(next, { replace: true }) }} className="!w-auto">
            {linked.map((p) => p ? <option key={p.id} value={p.id}>{p.displayName} · Grade {p.gradeLevel}</option> : null)}
          </Select>
          <Tabs<Period> value={period} onChange={setPeriod} tabs={[{ id: 'weekly' as const, label: 'Weekly' }, { id: 'monthly' as const, label: 'Monthly' }].filter((t) => reportPrefs[t.id])} />
          <span className="ml-auto text-[0.68rem] faint">{formatDate(start.toISOString(), activeProfile.preferences.study.dateFormat)} → today</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Toggle checked={reportPrefs.includeGrades} onChange={(v) => setPref({ includeGrades: v })} label="Include grades" />
          <Toggle checked={reportPrefs.includeQuizzes} onChange={(v) => setPref({ includeQuizzes: v })} label="Include quizzes" />
          <Toggle checked={reportPrefs.includeStudyTime} onChange={(v) => setPref({ includeStudyTime: v })} label="Include study time" />
          <Toggle checked={reportPrefs.includeRecommendations} onChange={(v) => setPref({ includeRecommendations: v })} label="Include suggestions" />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="p-5 md:p-6" style={{ background: 'linear-gradient(125deg, color-mix(in srgb, var(--primary) 9%, var(--surface)), var(--surface) 60%, color-mix(in srgb, var(--secondary) 10%, var(--surface)))' }}>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar avatar={child.avatar} size={54} ring />
            <div className="flex-1"><p className="eyebrow">{period} report · {child.displayName}</p><h2 className="display-title mt-1 text-2xl">{summary.headline}</h2><p className="mt-1 text-[0.72rem] faint">Grade {child.gradeLevel} · {period === 'weekly' ? 'last 7 days' : 'last 30 days'} · {summary.metrics.streak}-day streak</p></div>
            <span className="badge badge-primary"><ShieldCheck size={10} /> Read-only family view</span>
          </div>
          <p className="mt-4 max-w-3xl text-[0.82rem] muted leading-relaxed">{summary.wins.slice(0, 2).join(' ')} {summary.attention[0]}</p>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card className="card-pad">
            <SectionHeader title="What is going well" description={`${period === 'weekly' ? 'This week' : 'This month'} · strength-focused`} icon={<TrendingUp size={16} />} />
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {summary.wins.map((w) => <div key={w} className="flex gap-2 rounded-lg border p-2.5 text-[0.72rem] muted" style={{ borderColor: 'var(--border)' }}><CheckCircle2 size={13} className="mt-0.5 flex-shrink-0" style={{ color: '#2f9e6e' }} />{w}</div>)}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Where support helps" description="Framed as practice, not failure" icon={<Target size={16} />} />
            <div className="mt-3 space-y-2">
              {summary.attention.map((w) => <div key={w} className="flex gap-2 rounded-lg border p-2.5 text-[0.72rem] muted" style={{ borderColor: 'var(--border)' }}><span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: 'var(--secondary)' }} />{w}</div>)}
            </div>
          </Card>

          {reportPrefs.includeGrades ? (
            <Card className="card-pad">
              <SectionHeader title="Grade trend" description={`${gradeData.length} recorded assessment${gradeData.length === 1 ? '' : 's'} in this period`} icon={<GraduationCap size={16} />} />
              {gradeData.length ? (
                <div className="mt-3 h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={gradeData} margin={{ top: 5, right: 5, left: -22, bottom: 0 }}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                      <Tooltip formatter={(v: number) => [`${v}%`, 'Score']} labelFormatter={(_l, p) => p?.[0]?.payload?.title ?? ''} />
                      <Line type="monotone" dataKey="percent" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="py-6 text-center text-xs faint">No grades recorded in this period.</p>}
              <div className="mt-3 overflow-x-auto">
                <table className="table-base min-w-[500px]">
                  <thead><tr><th>Subject</th><th>Mastery</th><th>Grade avg</th><th>Quiz accuracy</th><th>Study time</th></tr></thead>
                  <tbody>{rows.map((r) => <tr key={r.id}><td className="font-medium">{r.name}</td><td>{r.mastery !== null ? `${r.mastery}%` : 'Not assessed'}</td><td>{r.grade !== null ? `${r.grade}%` : '—'}</td><td>{r.accuracy !== null ? `${r.accuracy}%` : '—'}</td><td>{minutesLabel(r.minutes)}</td></tr>)}</tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {reportPrefs.includeRecommendations ? (
            <Card className="card-pad">
              <SectionHeader title="Suggested support" description="Practical, low-pressure ideas" icon={<Heart size={16} />} />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {summary.suggestions.map((s, i) => <div key={i} className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}><span className="badge badge-primary">{i + 1}</span><p className="mt-1.5 text-[0.7rem] muted leading-relaxed">{s}</p></div>)}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="Snapshot" description="All values from shared evidence" icon={<FileText size={15} />} />
            <div className="mt-3 space-y-2 text-[0.7rem]">
              {reportPrefs.includeStudyTime ? <div className="flex justify-between"><span className="faint">Study time</span><span className="font-semibold">{minutesLabel(studyMinutes)}</span></div> : null}
              <div className="flex justify-between"><span className="faint">Tasks completed</span><span className="font-semibold">{completed.length}</span></div>
              {reportPrefs.includeQuizzes ? <><div className="flex justify-between"><span className="faint">Quiz attempts</span><span className="font-semibold">{attempts.length}</span></div><div className="flex justify-between"><span className="faint">Quiz accuracy</span><span className="font-semibold">{quizAccuracy !== null ? `${quizAccuracy}%` : '—'}</span></div></> : null}
              <div className="flex justify-between"><span className="faint">Open tasks</span><span className="font-semibold">{summary.metrics.openTasks}</span></div>
              <div className="flex justify-between"><span className="faint">Overdue</span><span className="font-semibold">{summary.metrics.overdue}</span></div>
              <div className="flex justify-between"><span className="faint">Streak</span><span className="font-semibold">{summary.metrics.streak} days</span></div>
            </div>
            <div className="mt-3"><p className="text-[0.65rem] faint">Work completion</p><Progress value={summary.metrics.taskCompletion} className="mt-1" /></div>
          </Card>
          {reportPrefs.includeStudyTime ? (
            <Card className="card-pad">
              <SectionHeader title="Study goal" description="Daily goal set by the student" icon={<Target size={15} />} />
              <p className="mt-2 display-title text-2xl">{minutesLabel(studyMinutes)}</p>
              <p className="text-[0.65rem] faint">this {period === 'weekly' ? 'week' : 'month'} · {dailyGoalTargetLabel(child.preferences.study)} daily goal</p>
              <p className="mt-2 text-[0.68rem] muted leading-relaxed">Consistency is more valuable than a single long session. The goal belongs to the learner and can be changed only in their settings.</p>
            </Card>
          ) : null}
          <Card className="card-pad">
            <SectionHeader title="Upcoming" description="Shared calendar" icon={<CalendarDays size={15} />} />
            <div className="mt-2 space-y-1.5">
              {data.tasks.filter((t) => !t.completed).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime()).slice(0, 4).map((t) => <div key={t.id} className="flex justify-between gap-2 text-[0.68rem]"><span className="truncate">{t.title}</span><span className="faint flex-shrink-0">{relativeDay(t.due)}</span></div>)}
            </div>
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Report preferences" description="Stored separately for your profile" icon={<ClipboardList size={15} />} />
            <div className="mt-3 space-y-2">
              <Toggle checked={reportPrefs.weekly} onChange={(v) => setPref({ weekly: v })} label="Weekly reports" />
              <Toggle checked={reportPrefs.monthly} onChange={(v) => setPref({ monthly: v })} label="Monthly reports" />
            </div>
            <p className="mt-2 text-[0.62rem] faint">Changing these hides or shows report sections for your parent profile. It never changes the child’s settings. Formal email delivery is not implemented.</p>
          </Card>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
        <ShieldCheck size={14} className="mt-0.5 flex-shrink-0" />
        <p>{summary.generatedNote} The child’s private notes, individual incorrect answers and personal theme settings are not accessible in the parent interface. This demonstration uses fictional sample data only.</p>
      </div>
    </div>
  )
}

function UsersIcon() {
  return <GraduationCap size={24} />
}
