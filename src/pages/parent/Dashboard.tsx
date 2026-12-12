import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Clock3, Flame, GraduationCap,
  Heart, MessageSquareText, ShieldCheck, Sparkles, Target, Trophy, Users
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { buildParentSummary, parentReportRows } from '../../lib/parent'
import { addDays, gradeToStage, greeting, minutesLabel, relativeDay } from '../../lib/utils'
import { Avatar, Button, Card, Progress, SectionHeader, Stat, SubjectIcon } from '../../components/ui'
import { WidgetGrid } from '../../components/WidgetGrid'
import { ExamCountdown, MasteryBar, MiniCalendar, TaskRow } from '../../components/study'

export function ParentDashboard() {
  const { state, activeProfile, updatePrefs, resetCategory } = useApp()
  const navigate = useNavigate()
  const linked = (activeProfile.linkedChildren ?? []).flatMap((id) => {
    const profile = state.profiles.find((p) => p.id === id && p.role === 'student')
    return profile ? [profile] : []
  })
  const [childId, setChildId] = useState(linked[0]?.id ?? '')
  const child = linked.find((p) => p.id === childId) ?? linked[0]
  const data = child ? state.students[child.id] : null
  useEffect(() => { if (linked.length && !linked.some((p) => p?.id === childId)) setChildId(linked[0]!.id) }, [linked, childId])
  if (!child || !data) {
    return <Card className="card-pad"><div className="py-10 text-center"><Users size={28} className="mx-auto faint" /><p className="mt-2 text-sm font-semibold">No children linked</p><p className="mt-1 text-xs faint">This demonstration parent has no linked student profiles yet.</p></div></Card>
  }
  const summary = buildParentSummary(child, data)
  const rows = parentReportRows(data)
  const openTasks = data.tasks.filter((t) => !t.completed).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
  const exam = openTasks.find((t) => t.type === 'exam' || t.type === 'test')
  const weak = summary.focus
  const format = activeProfile.preferences.study.dateFormat
  const stage = gradeToStage(child.gradeLevel)

  const labels = { hero: 'Family greeting', stats: 'Weekly statistics', today: 'Upcoming for my child', ai: 'Progress summary', work: 'Homework', subjects: 'Subjects', achievements: 'Milestones', calendar: 'Family calendar' }

  const renderWidget = (id: string) => {
    switch (id) {
      case 'hero':
        return (
          <Card className="overflow-hidden border-0">
            <div className="relative grid gap-5 p-5 md:grid-cols-[1.5fr_1fr] md:p-6" style={{ background: 'linear-gradient(125deg, color-mix(in srgb, var(--primary) 9%, var(--surface)), var(--surface) 55%, color-mix(in srgb, var(--secondary) 10%, var(--surface)))' }}>
              <div>
                <p className="eyebrow">{greeting()} · {summary.headline}</p>
                <h1 className="display-title mt-2 text-3xl md:text-4xl">A calm view of {child.displayName.split(' ')[0]}’s week.</h1>
                <p className="mt-2 max-w-lg text-sm muted leading-relaxed">{child.displayName} is in Grade {child.gradeLevel} ({stage === 'junior' ? 'playful learning stage' : stage === 'explorer' ? 'curious intermediate stage' : stage === 'scholar' ? 'guided scholar stage' : 'senior exam stage'}). {summary.wins[0]} {summary.attention[0]}</p>
                <div className="mt-4 flex flex-wrap gap-2"><Link to={`/reports?child=${child.id}`} className="btn btn-primary"><ClipboardList size={14} /> Weekly report</Link><Link to={`/children?child=${child.id}`} className="btn btn-ghost"><BookOpen size={14} /> {child.displayName.split(' ')[0]}’s learning</Link></div>
              </div>
              <div className="flex flex-col items-start gap-3 md:items-end">
                <div className="flex -space-x-2">
                  {linked.map((p) => p ? <button key={p.id} onClick={() => setChildId(p.id)} className="rounded-full border-2 transition-transform hover:-translate-y-1" style={{ borderColor: child.id === p.id ? 'var(--primary)' : 'var(--surface)' }} aria-label={`View ${p.displayName}`}><Avatar avatar={p.avatar} size={44} /></button> : null)}
                </div>
                <div className="rounded-xl border p-3 text-right" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 82%, transparent)' }}>
                  <p className="eyebrow">This week</p>
                  <p className="text-xl font-bold numeric">{minutesLabel(summary.metrics.weekMinutes)}</p>
                  <p className="text-[0.62rem] faint">study time · {summary.metrics.streak}d streak</p>
                </div>
              </div>
            </div>
          </Card>
        )
      case 'stats':
        return (
          <Card className="card-pad">
            <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
              <Stat label="Study this week" value={minutesLabel(summary.metrics.weekMinutes)} sub={`${data.sessions.length} recorded sessions`} icon={<Clock3 size={17} />} />
              <Stat label="Work completed" value={`${summary.metrics.taskCompletion}%`} sub={`${summary.metrics.openTasks} open tasks`} icon={<CheckCircle2 size={17} />} tone="warm" />
              <Stat label="Quiz accuracy" value={summary.metrics.accuracy !== null ? `${summary.metrics.accuracy}%` : '—'} sub={`${data.attempts.length} attempts`} icon={<Target size={17} />} />
              <Stat label="Current streak" value={`${summary.metrics.streak}d`} sub="Consistency, not cramming" icon={<Flame size={17} />} tone="accent" />
            </div>
          </Card>
        )
      case 'today':
        return (
          <Card className="card-pad h-full">
            <SectionHeader title="Coming up" description="Deadlines and the next exam" icon={<CalendarDays size={16} />} action={<Link to={`/children?child=${child.id}`} className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Details</Link>} />
            <div className="mt-3 space-y-2">
              {openTasks.slice(0, 4).map((t) => <TaskRow key={t.id} task={t} subject={data.subjects.find((s) => s.id === t.subjectId)} compact format={format} timeFormat={activeProfile.preferences.study.timeFormat} />)}
              {!openTasks.length ? <p className="py-5 text-center text-xs faint">No open tasks. A calm week.</p> : null}
            </div>
            {exam ? <div className="mt-3"><ExamCountdown task={exam} subject={data.subjects.find((s) => s.id === exam.subjectId)} format={format} timeFormat={activeProfile.preferences.study.timeFormat} /></div> : null}
          </Card>
        )
      case 'ai':
        return (
          <Card className="card-pad h-full">
            <div className="flex items-center gap-2"><span className="icon-badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Sparkles size={16} /></span><div><p className="text-sm font-semibold">This week at a glance</p><p className="text-[0.62rem] faint">Offline rule-based summary · not a live model</p></div></div>
            <div className="mt-3 space-y-2">
              <div className="rounded-lg p-2.5" style={{ background: 'var(--primary-faint)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">What is going well</p><p className="mt-1 text-[0.72rem] muted leading-relaxed">{summary.wins.slice(0, 2).join(' ')}</p></div>
              <div className="rounded-lg p-2.5" style={{ background: 'color-mix(in srgb, var(--secondary) 8%, var(--surface))' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Where to help</p><p className="mt-1 text-[0.72rem] muted leading-relaxed">{summary.attention.slice(0, 2).join(' ')}</p></div>
              <div className="rounded-lg p-2.5" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">One thing to try</p><p className="mt-1 text-[0.72rem] muted leading-relaxed">{summary.suggestions[0]}</p></div>
            </div>
            <Link to={`/reports?child=${child.id}`} className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold" style={{ color: 'var(--primary)' }}>Read the full report <ArrowRight size={11} /></Link>
          </Card>
        )
      case 'work':
        return (
          <Card className="card-pad">
            <SectionHeader title="Homework & study" description={`${summary.metrics.openTasks} open · ${summary.metrics.overdue} overdue`} icon={<ClipboardList size={16} />} />
            <div className="mt-2">
              {openTasks.slice(0, 5).map((t) => <TaskRow key={t.id} task={t} subject={data.subjects.find((s) => s.id === t.subjectId)} compact format={format} timeFormat={activeProfile.preferences.study.timeFormat} />)}
            </div>
            <p className="mt-2 text-[0.64rem] faint">This dashboard is read-only. Parents never change a child’s tasks, grades, theme or learning settings.</p>
          </Card>
        )
      case 'subjects':
        return (
          <Card className="card-pad h-full">
            <SectionHeader title="Subjects" description="Mastery and grades from shared evidence" icon={<BookOpen size={16} />} />
            <div className="mt-3 space-y-2.5">
              {rows.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
                  <span className="w-24 truncate text-xs">{r.name}</span>
                  <div className="flex-1"><Progress value={r.mastery ?? 0} color={r.color} className="!h-1.5" /></div>
                  <span className="text-[0.65rem] faint w-14 text-right">{r.mastery !== null ? `${r.mastery}% mastery` : 'not assessed'}</span>
                </div>
              ))}
            </div>
            {weak ? <p className="mt-3 text-[0.66rem] faint">Current gentle focus: <strong>{weak.topicName}</strong>. Framing this as practice, not failure, matters.</p> : null}
          </Card>
        )
      case 'achievements':
        return (
          <Card className="card-pad">
            <SectionHeader title="Milestones" description={`Level ${Math.floor(data.xp / 500) + 1} · ${data.xp.toLocaleString()} XP`} icon={<Trophy size={16} />} />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {data.achievements.slice(0, 6).map((a) => <span key={a.id} className="badge badge-warm">{a.id.replace(/_/g, ' ')}</span>)}
              {!data.achievements.length ? <p className="text-[0.68rem] faint">No achievements yet. Effort will show up here.</p> : null}
            </div>
            <p className="mt-2 text-[0.63rem] faint">{child.displayName.split(' ')[0]} controls public visibility of these achievements.</p>
          </Card>
        )
      case 'calendar':
        return (
          <Card className="card-pad h-full">
            <SectionHeader title="Family calendar" description="Deadlines and study days" icon={<CalendarDays size={15} />} />
            <div className="mt-3"><MiniCalendar tasks={data.tasks} sessions={data.sessions} weekStart={activeProfile.preferences.study.weekStart} compact /></div>
          </Card>
        )
      default:
        return null
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-[0.7rem] faint">
        <span className="badge badge-primary"><Heart size={11} /> Parent space</span>
        <span>Calm, read-only family overview. Your theme and notifications are separate from your children’s.</span>
        <div className="ml-auto flex gap-2">{linked.map((p) => p ? <button key={p.id} className="chip" data-active={child.id === p.id} onClick={() => setChildId(p.id)}>{p.displayName.split(' ')[0]}</button> : null)}</div>
      </div>
      <WidgetGrid widgets={activeProfile.preferences.dashboard.widgets} labels={labels} onLayoutChange={(widgets) => updatePrefs('dashboard', { widgets })} onReset={() => resetCategory('dashboard')} renderWidget={renderWidget} />

      <Card className="card-pad">
        <SectionHeader title="Support suggestions" description="Practical, low-pressure ways to help" icon={<MessageSquareText size={16} />} />
        <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {summary.suggestions.map((s, i) => (
            <div key={i} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><span className="badge badge-primary">{i + 1}</span><p className="mt-2 text-[0.72rem] muted leading-relaxed">{s}</p></div>
          ))}
        </div>
        <p className="mt-3 text-[0.64rem] faint">{summary.generatedNote} Reports use the child’s own evidence and never expose weaknesses publicly.</p>
      </Card>
    </div>
  )
}
