import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, BarChart3, BookOpen, ChevronRight, ClipboardList, GraduationCap, Megaphone,
  Sparkles, Target, TrendingUp, Trophy, Users, Zap
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { Classroom } from '../../types'
import { levelForXp } from '../../lib/achievements'
import { subjectMastery } from '../../lib/mastery'
import { studyStreak } from '../../lib/priority'
import { addDays, average, gradeToStage, greeting, minutesLabel, relativeDay, uid } from '../../lib/utils'
import { Avatar, Button, Card, Progress, SectionHeader, Stat } from '../../components/ui'
import { WidgetGrid } from '../../components/WidgetGrid'

export function TeacherDashboard() {
  const { state, activeProfile, updatePrefs, resetCategory, addTeacherAssignment } = useApp()
  const navigate = useNavigate()
  const classrooms = useMemo(() => {
    const ids = activeProfile.classroomIds ?? []
    return state.classrooms.filter((c) => !ids.length || ids.includes(c.id))
  }, [state.classrooms, activeProfile.classroomIds])
  const assignments = state.assignments.filter((a) => classrooms.some((c) => c.id === a.classroomId))
  const activeAssignments = assignments.filter((a) => a.status === 'active')
  const totalStudents = new Set(classrooms.flatMap((c) => c.studentIds)).size
  const averageMastery = Math.round(average(classrooms.flatMap((c) => c.topics.map((t) => t.mastery))))
  const openSubmissions = activeAssignments.reduce((s, a) => s + a.submissions, 0)
  const teacherProfile = activeProfile
  const level = levelForXp(0)
  const support = useMemo(() => {
    const rows: { id: string; name: string; avatar: string; grade: number; classroom: string; reasons: string[]; score: number; isDemo: boolean }[] = []
    for (const classroom of classrooms) {
      for (const sid of classroom.studentIds) {
        const profile = state.profiles.find((p) => p.id === sid && p.role === 'student')
        const data = state.students[sid]
        if (profile && data) {
          const overdue = data.tasks.filter((t) => !t.completed && new Date(t.due).getTime() < Date.now())
          const assessed = Object.values(data.mastery).filter((m) => m.mastery !== null)
          const avg = assessed.length ? Math.round(average(assessed.map((m) => m.mastery ?? 0))) : null
          const recent = data.attempts[0]
          const reasons: string[] = []
          let score = 0
          if (overdue.length) { reasons.push(`${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}`); score += overdue.length * 15 }
          if (avg !== null && avg < 65) { reasons.push(`${avg}% evidence-backed mastery`); score += 100 - avg }
          if (recent && recent.accuracy < 70) { reasons.push(`Last quiz ${recent.accuracy}%`); score += 70 - recent.accuracy }
          if (reasons.length) rows.push({ id: sid, name: profile.displayName, avatar: profile.avatar, grade: profile.gradeLevel ?? 0, classroom: classroom.name, reasons, score, isDemo: true })
        } else {
          const peer = state.community.find((c) => c.id === sid)
          if (peer && peer.accuracy < 86) {
            rows.push({ id: sid, name: peer.name, avatar: peer.avatar, grade: peer.gradeLevel, classroom: classroom.name, reasons: [`Public demo accuracy ${peer.accuracy}%`, 'Read-only sample profile'], score: 86 - peer.accuracy + 20, isDemo: false })
          }
        }
      }
    }
    return rows.sort((a, b) => b.score - a.score).slice(0, 4)
  }, [classrooms, state])
  const weakest = useMemo(() => [...classrooms.flatMap((c) => c.topics.map((t) => ({ ...t, classroom: c.name, classroomId: c.id })))].sort((a, b) => a.mastery - b.mastery).slice(0, 5), [classrooms])
  const recentAnnouncements = state.announcements.filter((a) => classrooms.some((c) => c.id === a.classroomId)).slice(0, 3)
  const totalSubmissionsExpected = activeAssignments.reduce((s, a) => s + (classrooms.find((c) => c.id === a.classroomId)?.studentIds.length ?? 0), 0)

  const assignRevision = (classroom: Classroom, topic: string) => {
    addTeacherAssignment({
      classroomId: classroom.id,
      title: `Targeted revision: ${topic}`,
      type: 'homework',
      due: addDays(new Date(), 2).toISOString(),
      instructions: `Class weak-topic intervention. Complete the focused ${topic} retrieval quiz, then review every explanation. This was assigned because class mastery is below 70%.`,
    })
  }

  const labels: Record<string, string> = {
    hero: 'Teacher greeting', stats: 'Class statistics', today: 'Teaching focus', ai: 'Class insight', work: 'Active assignments',
    mastery: 'Class mastery', leaderboard: 'Class recognition', achievements: 'Student recognition',
  }

  const renderWidget = (id: string) => {
    switch (id) {
      case 'hero':
        return (
          <Card className="overflow-hidden border-0">
            <div className="relative grid gap-5 p-5 md:grid-cols-[1.6fr_1fr] md:p-6" style={{ background: 'linear-gradient(125deg, color-mix(in srgb, var(--primary) 10%, var(--surface)), var(--surface) 55%, color-mix(in srgb, var(--secondary) 9%, var(--surface)))' }}>
              <div>
                <div className="flex flex-wrap gap-1.5"><span className="badge badge-primary">Teacher workspace</span><span className="badge">{classrooms.length} classrooms</span><span className="badge">{totalStudents} fictional students</span></div>
                <h1 className="display-title mt-3 text-3xl md:text-4xl">{greeting()}, {teacherProfile.displayName.split(' ').slice(-1)[0]}.</h1>
                <p className="mt-2 max-w-lg text-sm muted leading-relaxed">{activeAssignments.length} active assignments · {weakest[0] ? `class-wide focus is ${weakest[0].name.toLowerCase()} (${weakest[0].mastery}% collective mastery)` : 'no class mastery data yet'}. Teaching insights use the same evidence students see, not separate invented analytics.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={() => navigate('/assignments')}><ClipboardList size={14} /> Create assignment</Button>
                  <Button variant="ghost" onClick={() => navigate('/analytics')}><BarChart3 size={14} /> Class analytics</Button>
                  <Button variant="ghost" onClick={() => navigate('/announcements')}><Megaphone size={14} /> Post announcement</Button>
                </div>
              </div>
              <div className="flex items-center gap-4 md:flex-col md:items-end md:justify-center">
                <div className="rounded-[calc(var(--radius)*0.7)] border p-3" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 80%, transparent)' }}>
                  <p className="eyebrow">Collective mastery</p>
                  <p className="display-title mt-1 text-3xl">{averageMastery}%</p>
                  <p className="text-[0.65rem] faint">across {classrooms.flatMap((c) => c.topics).length} tracked topics</p>
                </div>
                <div className="text-right text-[0.65rem] faint"><p>{activeAssignments.length} active tasks</p><p>{openSubmissions} submissions logged</p></div>
              </div>
            </div>
          </Card>
        )
      case 'stats':
        return (
          <Card className="card-pad">
            <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
              <Stat label="Classrooms" value={classrooms.length} sub={`${totalStudents} students`} icon={<Users size={17} />} />
              <Stat label="Active work" value={activeAssignments.length} sub={`${openSubmissions} submissions`} icon={<ClipboardList size={17} />} tone="warm" />
              <Stat label="Collective mastery" value={`${averageMastery}%`} sub="Weighted class topics" icon={<Target size={17} />} />
              <Stat label="Students to check" value={support.length} sub="Evidence-based signals" icon={<AlertTriangle size={17} />} tone="accent" />
            </div>
          </Card>
        )
      case 'today':
        return (
          <Card className="card-pad h-full">
            <SectionHeader title="Teaching focus" description="What deserves attention first" icon={<Target size={16} />} action={<Link to="/analytics" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Analytics</Link>} />
            <div className="mt-3 space-y-2">
              {weakest.slice(0, 3).map((topic, i) => (
                <div key={`${topic.classroomId}-${topic.name}`} className="flex items-start gap-2.5 rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                  <span className="badge badge-accent">{i + 1}</span>
                  <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{topic.name}</p><p className="text-[0.63rem] faint">{topic.classroom} · {topic.mastery}% collective mastery</p><Progress value={topic.mastery} className="mt-1.5 !h-1" /></div>
                  <button className="text-[0.6rem] font-semibold" style={{ color: 'var(--primary)' }} onClick={() => assignRevision(classrooms.find((c) => c.id === topic.classroomId)!, topic.name)}>Assign</button>
                </div>
              ))}
            </div>
            {!weakest.length ? <p className="py-6 text-center text-xs faint">No class mastery data yet.</p> : null}
          </Card>
        )
      case 'ai':
        return (
          <Card className="card-pad h-full">
            <div className="flex items-center gap-2"><span className="icon-badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Sparkles size={16} /></span><div><p className="text-sm font-semibold">Class insight</p><p className="text-[0.62rem] faint">Offline rule-based teaching brief</p></div></div>
            {weakest[0] ? (
              <div className="mt-3 rounded-xl border p-3" style={{ borderColor: 'color-mix(in srgb, var(--primary) 18%, var(--border))', background: 'var(--primary-faint)' }}>
                <p className="text-xs font-semibold">{weakest[0].classroom} is weakest on {weakest[0].name}</p>
                <p className="mt-1 text-[0.7rem] muted leading-relaxed">Collective mastery is {weakest[0].mastery}%. Students needing support: {support.slice(0, 2).map((s) => s.name).join(', ') || 'none flagged by available evidence'}. Recommended next step: a 10-minute retrieval starter on {weakest[0].name}, then a targeted revision task. This brief is generated from stored class topic data — not a live language model.</p>
                <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => assignRevision(classrooms.find((c) => c.id === weakest[0].classroomId)!, weakest[0].name)}>Assign targeted revision</Button><Button size="sm" variant="ghost" onClick={() => navigate('/analytics')}>See evidence</Button></div>
              </div>
            ) : <p className="mt-3 text-xs faint">Add class topic evidence to generate a brief.</p>}
            <p className="mt-2 text-[0.6rem] faint">AI can make mistakes. Professional judgement and student context always come first.</p>
          </Card>
        )
      case 'work':
        return (
          <Card className="card-pad">
            <SectionHeader title="Active assignments" description={`${activeAssignments.length} open · ${totalSubmissionsExpected} potential submissions`} action={<Link to="/assignments" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Manage</Link>} />
            <div className="mt-2">
              {activeAssignments.slice(0, 5).map((a) => {
                const classroom = classrooms.find((c) => c.id === a.classroomId)
                const submitted = classroom ? Math.round((a.submissions / Math.max(1, classroom.studentIds.length)) * 100) : 0
                return (
                  <div key={a.id} className="flex items-center gap-2 border-b py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <span className="badge" style={{ fontSize: '0.56rem' }}>{a.type}</span>
                    <div className="min-w-0 flex-1"><p className="text-xs font-medium truncate">{a.title}</p><p className="text-[0.62rem] faint">{classroom?.name} · due {relativeDay(a.due)} · {a.submissions} submissions</p></div>
                    <div className="w-16"><Progress value={submitted} className="!h-1" /></div>
                  </div>
                )
              })}
              {!activeAssignments.length ? <p className="py-5 text-center text-xs faint">No active assignments. Create one for a fictional classroom.</p> : null}
            </div>
          </Card>
        )
      case 'mastery':
        return (
          <Card className="card-pad h-full">
            <SectionHeader title="Class mastery overview" description="Lowest collective topics across your classrooms" icon={<BarChart3 size={16} />} />
            <div className="mt-3 space-y-2.5">
              {weakest.slice(0, 5).map((topic) => (
                <div key={`${topic.classroomId}-${topic.name}`}>
                  <div className="flex justify-between text-[0.7rem]"><span className="font-medium truncate">{topic.name} <span className="faint">· {topic.classroom}</span></span><span className="numeric">{topic.mastery}%</span></div>
                  <Progress value={topic.mastery} color={topic.mastery < 60 ? 'var(--accent)' : undefined} className="mt-1 !h-1.5" />
                </div>
              ))}
            </div>
          </Card>
        )
      case 'leaderboard':
        return <TeacherRecognition classrooms={classrooms} />
      case 'achievements':
        return (
          <Card className="card-pad">
            <SectionHeader title="Students to check in with" description="Evidence-based, never a permanent label" icon={<AlertTriangle size={16} />} action={<Link to="/classroom" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Roster</Link>} />
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {support.map((s) => (
                <div key={s.id} className="flex items-start gap-2 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <Avatar avatar={s.avatar} size={32} name={s.name} />
                  <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{s.name}</p><p className="text-[0.6rem] faint">{s.classroom} · Grade {s.grade}</p><p className="mt-1 text-[0.63rem] muted">{s.reasons.join(' · ')}</p>{!s.isDemo ? <p className="mt-0.5 text-[0.58rem] faint">Sample profile (read-only)</p> : null}</div>
                </div>
              ))}
              {!support.length ? <p className="text-xs faint">No support signals from available evidence.</p> : null}
            </div>
          </Card>
        )
      default:
        return null
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-[0.7rem] faint">
        <span className="badge badge-primary"><GraduationCap size={11} /> Professional teacher space</span>
        <span>Separate dashboard, widgets, theme and reminders from every other profile.</span>
      </div>
      <WidgetGrid widgets={activeProfile.preferences.dashboard.widgets} labels={labels} onLayoutChange={(widgets) => updatePrefs('dashboard', { widgets })} onReset={() => resetCategory('dashboard')} renderWidget={renderWidget} />

      <Card className="card-pad">
        <SectionHeader title="Classrooms" description="Open a classroom for the roster, weak topics and teaching actions" icon={<Users size={16} />} action={<Link to="/classroom" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>All classrooms</Link>} />
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {classrooms.map((c) => (
            <Link key={c.id} to={`/classroom?class=${c.id}`} className="group rounded-[calc(var(--radius)*0.7)] border p-3.5 transition-all hover:-translate-y-0.5" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
              <div className="flex items-center justify-between"><span className="badge badge-primary">{c.name}</span><ChevronRight size={13} className="faint group-hover:text-[color:var(--primary)]" /></div>
              <p className="mt-2 text-xs font-semibold">{c.subjectName} · Grade {c.gradeLevel}</p>
              <p className="text-[0.63rem] faint">{c.studentIds.length} students · next deadline {relativeDay(c.nextDeadline)}</p>
              <div className="mt-2 space-y-1">
                {[...c.topics].sort((a, b) => a.mastery - b.mastery).slice(0, 2).map((t) => <div key={t.name} className="flex justify-between text-[0.62rem]"><span className="truncate faint">{t.name}</span><span>{t.mastery}%</span></div>)}
              </div>
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Recent announcements" description="Visible to the classrooms you selected" icon={<Megaphone size={15} />} action={<Link to="/announcements" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Post</Link>} />
          <div className="mt-2 space-y-2">
            {recentAnnouncements.map((a) => (
              <div key={a.id} className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-xs font-semibold">{a.title}</p><p className="mt-0.5 text-[0.65rem] faint">{classrooms.find((c) => c.id === a.classroomId)?.name} · {relativeDay(a.createdAt)}</p><p className="mt-1 line-clamp-2 text-[0.68rem] muted">{a.body}</p></div>
            ))}
            {!recentAnnouncements.length ? <p className="py-5 text-center text-xs faint">No announcements yet.</p> : null}
          </div>
        </Card>
        <Card className="card-pad">
          <SectionHeader title="Teaching resources" description="Useful, connected actions" icon={<BookOpen size={15} />} />
          <div className="mt-2 space-y-1.5">
            {[{ label: 'Create an assignment', to: '/assignments', icon: ClipboardList }, { label: 'Class analytics & brief', to: '/analytics', icon: BarChart3 }, { label: 'Post an announcement', to: '/announcements', icon: Megaphone }].map((a) => (
              <Link key={a.label} to={a.to} className="flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs" style={{ borderColor: 'var(--border)' }}><span className="flex items-center gap-2"><a.icon size={12} /> {a.label}</span><ArrowRight size={11} className="faint" /></Link>
            ))}
          </div>
          <p className="mt-3 text-[0.62rem] faint leading-relaxed">Teacher views share the same fictional academic data as linked student profiles. Publishing work appears in their My Work and notifications.</p>
        </Card>
      </div>
    </div>
  )
}

function TeacherRecognition({ classrooms }: { classrooms: Classroom[] }) {
  const { state } = useApp()
  const rows = classrooms.flatMap((c) => c.studentIds.map((sid) => {
    const profile = state.profiles.find((p) => p.id === sid)
    const data = state.students[sid]
    const peer = state.community.find((x) => x.id === sid)
    return { id: sid, name: profile?.displayName ?? peer?.name ?? 'Student', avatar: profile?.avatar ?? peer?.avatar ?? 'fox', accuracy: data?.attempts[0]?.accuracy ?? peer?.accuracy ?? 0, quizzes: data?.attempts.length ?? peer?.monthlyQuizCount ?? 0, classroom: c.name }
  })).filter((r) => r.quizzes > 0).sort((a, b) => b.accuracy - a.accuracy).slice(0, 5)
  return (
    <Card className="card-pad h-full">
      <SectionHeader title="Recognition wall" description="Effort worth naming, not just top marks" icon={<Trophy size={16} />} action={<Link to="/classroom" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Classrooms</Link>} />
      <div className="mt-2 space-y-2">
        {rows.map((r, i) => (
          <div key={`${r.id}-${i}`} className="flex items-center gap-2 text-xs"><span className="w-3 faint">{i + 1}</span><Avatar avatar={r.avatar} size={22} /><span className="flex-1 truncate">{r.name}</span><span className="faint">{r.classroom}</span><span className="badge badge-warm" style={{ fontSize: '0.58rem' }}>{r.accuracy}%</span></div>
        ))}
        {!rows.length ? <p className="text-xs faint">No quiz evidence yet.</p> : null}
      </div>
      <p className="mt-2 text-[0.62rem] faint">Only academic demonstration data is shown. Private notes and weaknesses are never broadcast.</p>
    </Card>
  )
}
