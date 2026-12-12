import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, Award, BookOpen, CalendarDays, ChevronRight, ClipboardList, Clock3, Download,
  GraduationCap, Megaphone, Plus, Send, Sparkles, Target, Trophy, Users
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { GradeEntry, StudentData } from '../../types'
import { subjectMastery } from '../../lib/mastery'
import { averageAccuracy } from '../../lib/ai'
import { addDays, dateKey, downloadFile, formatDate, minutesLabel, relativeDay, uid } from '../../lib/utils'
import { buildParentSummary, parentReportRows } from '../../lib/parent'
import { Avatar, Button, Card, Field, Input, Modal, Progress, SectionHeader, Select, Tabs, Textarea } from '../../components/ui'

type Tab = 'overview' | 'roster' | 'topics' | 'announcements'

export function ClassroomPage() {
  const { state, activeProfile, addTeacherAssignment, addAnnouncement, addGradeToStudent } = useApp()
  const [params, setParams] = useSearchParams()
  const classrooms = useMemo(() => {
    const ids = activeProfile.classroomIds ?? []
    return state.classrooms.filter((c) => !ids.length || ids.includes(c.id))
  }, [state.classrooms, activeProfile.classroomIds])
  const initial = params.get('class') ?? classrooms[0]?.id ?? ''
  const [classroomId, setClassroomId] = useState(initial)
  const classroom = classrooms.find((c) => c.id === classroomId) ?? classrooms[0]
  const [tab, setTab] = useState<Tab>('overview')
  const [selectedStudent, setSelectedStudent] = useState<{ sid: string; name: string; avatar: string; isDemo: boolean } | null>(null)
  const [gradeDraft, setGradeDraft] = useState({ subjectId: '', title: '', score: '75', max: '100' })
  const [announcementDraft, setAnnouncementDraft] = useState({ title: '', body: '' })

  if (!classroom) {
    return <Card className="card-pad"><p className="text-sm faint">No classrooms linked to this teacher profile.</p></Card>
  }

  const selectClassroom = (id: string) => {
    setClassroomId(id)
    const next = new URLSearchParams(params)
    next.set('class', id)
    setParams(next, { replace: true })
  }

  const rows = classroom.studentIds.map((sid) => {
    const profile = state.profiles.find((p) => p.id === sid)
    const data = state.students[sid]
    const peer = state.community.find((c) => c.id === sid)
    const isDemo = Boolean(profile && data)
    const avgAccuracy = data ? averageAccuracy(data) : peer?.accuracy ?? null
    const overdue = data ? data.tasks.filter((t) => !t.completed && new Date(t.due).getTime() < Date.now()).length : 0
    const assessed = data ? Object.values(data.mastery).filter((m) => m.mastery !== null) : []
    const mastery = assessed.length ? Math.round(assessed.reduce((s, m) => s + (m.mastery ?? 0), 0) / assessed.length) : null
    const monthlyQuizzes = data ? data.attempts.filter((a) => new Date(a.completedAt).getMonth() === new Date().getMonth()).length : peer?.monthlyQuizCount ?? 0
    return {
      id: sid,
      name: profile?.displayName ?? peer?.name ?? 'Student',
      avatar: profile?.avatar ?? peer?.avatar ?? 'fox',
      grade: profile?.gradeLevel ?? peer?.gradeLevel ?? classroom.gradeLevel,
      isDemo,
      data,
      peer,
      accuracy: avgAccuracy,
      overdue,
      mastery,
      monthlyQuizzes,
      email: null,
    }
  })

  const weakTopics = [...classroom.topics].sort((a, b) => a.mastery - b.mastery)
  const selectedData = selectedStudent?.isDemo ? state.students[selectedStudent.sid] : null
  const selectedProfile = selectedStudent?.isDemo ? state.profiles.find((p) => p.id === selectedStudent.sid) : null
  const selectedPeer = selectedStudent && !selectedStudent.isDemo ? state.community.find((c) => c.id === selectedStudent.sid) : null
  const classAverage = Math.round(classroom.topics.reduce((s, t) => s + t.mastery, 0) / Math.max(1, classroom.topics.length))
  const assignments = state.assignments.filter((a) => a.classroomId === classroom.id)
  const announcements = state.announcements.filter((a) => a.classroomId === classroom.id)

  const support = rows.filter((r) => (r.mastery !== null && r.mastery < 65) || r.overdue > 0 || (r.accuracy !== null && r.accuracy < 70))
  const recognition = [...rows].filter((r) => r.monthlyQuizzes > 0).sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0) || b.monthlyQuizzes - a.monthlyQuizzes).slice(0, 3)

  const assignRevision = (topic: string) => {
    addTeacherAssignment({
      classroomId: classroom.id,
      title: `Targeted revision quiz: ${topic}`,
      type: 'homework',
      due: addDays(new Date(), 2).toISOString(),
      instructions: `Class-wide weak-topic intervention on ${topic}. Take the focused quiz, read every explanation, then record one thing you will do differently next time.`,
    })
  }

  const postAnnouncement = () => {
    if (!announcementDraft.title.trim() || !announcementDraft.body.trim()) return
    addAnnouncement({ classroomId: classroom.id, title: announcementDraft.title, body: announcementDraft.body })
    setAnnouncementDraft({ title: '', body: '' })
  }

  const openStudent = (row: typeof rows[number]) => {
    setSelectedStudent({ sid: row.id, name: row.name, avatar: row.avatar, isDemo: row.isDemo })
    setGradeDraft({ subjectId: row.data?.subjects[0]?.id ?? '', title: '', score: '75', max: '100' })
  }

  const saveMark = () => {
    if (!selectedStudent || !selectedData || !gradeDraft.title.trim()) return
    const subjectId = gradeDraft.subjectId || selectedData.subjects[0]?.id
    if (!subjectId) return
    const grade: GradeEntry = { id: uid('grade'), subjectId, title: gradeDraft.title, score: Number(gradeDraft.score) || 0, max: Number(gradeDraft.max) || 100, date: new Date().toISOString(), weight: 1 }
    addGradeToStudent(selectedStudent.sid, grade)
    setGradeDraft({ ...gradeDraft, title: '' })
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Classroom command centre</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Classrooms</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Rosters, collective weak topics, support signals, announcements and assignments. Published work flows into the linked demonstration student profiles.</p>
        </div>
        <div className="flex gap-2"><Link to={`/assignments?class=${classroom.id}`} className="btn btn-primary"><Plus size={14} /> Assign work</Link><Button variant="ghost" onClick={() => setTab('announcements')}><Megaphone size={14} /> Announce</Button></div>
      </div>

      <div className="flex flex-wrap gap-2">
        {classrooms.map((c) => <button key={c.id} className="chip" data-active={c.id === classroom.id} onClick={() => selectClassroom(c.id)}>{c.name}</button>)}
      </div>

      <Card className="overflow-hidden">
        <div className="h-1.5" style={{ background: 'var(--gradient)' }} />
        <div className="grid gap-4 p-5 md:grid-cols-[1.5fr_1fr] md:p-6">
          <div>
            <div className="flex flex-wrap gap-1.5"><span className="badge badge-primary">{classroom.name}</span><span className="badge">{classroom.subjectName}</span><span className="badge">Grade {classroom.gradeLevel}</span><span className="badge">{classroom.studentIds.length} students</span></div>
            <h2 className="display-title mt-2 text-2xl">{classroom.name} · collective mastery {classAverage}%</h2>
            <p className="mt-1.5 text-sm muted">Weakest topic: <strong>{weakTopics[0]?.name}</strong> ({weakTopics[0]?.mastery}%). {support.length ? `${support.length} student${support.length > 1 ? 's' : ''} have a support signal from evidence.` : 'No support signals from current evidence.'} Next deadline {relativeDay(classroom.nextDeadline)}.</p>
            <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" onClick={() => assignRevision(weakTopics[0].name)}><Target size={12} /> Assign weak-topic revision</Button><Link to={`/assignments?class=${classroom.id}`} className="btn btn-ghost btn-sm"><ClipboardList size={12} /> Schedule an exam or test</Link></div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold">{classAverage}%</p><p className="text-[0.58rem] faint">mastery</p></div>
            <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold">{assignments.filter((a) => a.status === 'active').length}</p><p className="text-[0.58rem] faint">active work</p></div>
            <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold">{support.length}</p><p className="text-[0.58rem] faint">to check</p></div>
          </div>
        </div>
      </Card>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { id: 'overview', label: 'Overview' },
        { id: 'roster', label: 'Roster', count: rows.length },
        { id: 'topics', label: 'Weak topics', count: weakTopics.length },
        { id: 'announcements', label: 'Announcements', count: announcements.length },
      ]} />

      {tab === 'overview' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Students to check in with" description="Evidence signals only; these are invitations to look closer, not labels" icon={<AlertTriangle size={16} />} />
            {support.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="table-base min-w-[560px]">
                  <thead><tr><th>Student</th><th>Signal</th><th>Accuracy</th><th>Overdue</th><th /></tr></thead>
                  <tbody>
                    {support.map((r) => (
                      <tr key={r.id}>
                        <td><span className="flex items-center gap-2"><Avatar avatar={r.avatar} size={26} /><span className="font-medium">{r.name}</span>{!r.isDemo ? <span className="badge" style={{ fontSize: '0.54rem' }}>sample</span> : null}</span></td>
                        <td className="text-[0.7rem] faint">{r.overdue ? `${r.overdue} overdue task${r.overdue > 1 ? 's' : ''}` : r.mastery !== null && r.mastery < 65 ? `Overall mastery ${r.mastery}%` : `Recent accuracy ${r.accuracy}%`}</td>
                        <td className="numeric">{r.accuracy !== null ? `${r.accuracy}%` : '—'}</td>
                        <td className="numeric">{r.isDemo ? r.overdue : '—'}</td>
                        <td><Button size="sm" variant="ghost" onClick={() => openStudent(r)}>Review</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="py-6 text-center text-xs faint">No support signals from current evidence.</p>}
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Recognition wall" description="Monthly retrieval practice" icon={<Trophy size={15} />} />
            <div className="mt-3 space-y-2">
              {recognition.map((r, i) => <div key={r.id} className="flex items-center gap-2 text-xs"><span className="faint w-3">{i + 1}</span><Avatar avatar={r.avatar} size={22} /><span className="flex-1 truncate">{r.name}</span><span className="faint">{r.monthlyQuizzes} quizzes</span><span className="badge" style={{ fontSize: '0.55rem' }}>{r.accuracy}%</span></div>)}
              {!recognition.length ? <p className="text-xs faint">No month quiz evidence yet.</p> : null}
            </div>
          </Card>
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Active work" description={`${assignments.length} total in this classroom`} icon={<ClipboardList size={15} />} action={<Link to={`/assignments?class=${classroom.id}`} className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Manage</Link>} />
            <div className="mt-2">
              {assignments.map((a) => (
                <div key={a.id} className="flex items-center gap-2 border-b py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <span className="badge" style={{ fontSize: '0.56rem' }}>{a.type}</span>
                  <div className="min-w-0 flex-1"><p className="text-xs font-medium truncate">{a.title}</p><p className="text-[0.62rem] faint">due {relativeDay(a.due)} · {a.submissions}/{classroom.studentIds.length} submissions</p></div>
                  <span className="text-[0.62rem] faint">{formatDate(a.due, activeProfile.preferences.study.dateFormat)}</span>
                </div>
              ))}
              {!assignments.length ? <p className="py-5 text-center text-xs faint">No assignments yet.</p> : null}
            </div>
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Classroom details" description="Demonstration configuration" icon={<GraduationCap size={15} />} />
            <div className="mt-3 space-y-2 text-[0.7rem]">
              <div className="flex justify-between"><span className="faint">Subject</span><span>{classroom.subjectName}</span></div>
              <div className="flex justify-between"><span className="faint">Grade</span><span>{classroom.gradeLevel}</span></div>
              <div className="flex justify-between"><span className="faint">Students</span><span>{classroom.studentIds.length}</span></div>
              <div className="flex justify-between"><span className="faint">Next deadline</span><span>{formatDate(classroom.nextDeadline, activeProfile.preferences.study.dateFormat)}</span></div>
            </div>
            <p className="mt-3 text-[0.62rem] faint leading-relaxed">Classroom data is fictional. Student support signals are computed from quiz evidence, task completion and mastery — never protected characteristics.</p>
          </Card>
        </div>
      ) : null}

      {tab === 'roster' ? (
        <Card className="card-pad">
          <SectionHeader title={`${classroom.name} roster`} description="Click a student for evidence, marks and support context" icon={<Users size={16} />} />
          <div className="mt-3 overflow-x-auto">
            <table className="table-base min-w-[660px]">
              <thead><tr><th>Student</th><th>Grade</th><th>Quiz accuracy</th><th>Overall mastery</th><th>Overdue</th><th>Type</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><span className="flex items-center gap-2"><Avatar avatar={r.avatar} size={28} /><span className="font-medium">{r.name}</span></span></td>
                    <td className="faint">{r.grade}</td>
                    <td className="numeric">{r.accuracy !== null ? `${r.accuracy}%` : '—'}</td>
                    <td>{r.mastery !== null ? <div className="flex items-center gap-2"><Progress value={r.mastery} className="!h-1.5 w-16" /><span className="text-[0.68rem]">{r.mastery}%</span></div> : <span className="faint text-[0.68rem]">Not assessed</span>}</td>
                    <td className="numeric">{r.isDemo ? r.overdue : '—'}</td>
                    <td><span className="badge" style={{ fontSize: '0.55rem' }}>{r.isDemo ? 'Linked demo' : 'Sample profile'}</span></td>
                    <td><Button size="sm" variant="ghost" onClick={() => openStudent(r)}>Open</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {tab === 'topics' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Collective topic mastery" description="Sorted weakest first. Use targeted intervention, not generic revision." icon={<Target size={16} />} />
            <div className="mt-4 space-y-3">
              {weakTopics.map((t) => (
                <div key={t.name} className="flex flex-wrap items-center gap-3">
                  <div className="min-w-[180px] flex-1"><p className="text-xs font-medium">{t.name}</p><Progress value={t.mastery} color={t.mastery < 60 ? 'var(--accent)' : undefined} className="mt-1" /></div>
                  <span className="text-sm font-bold numeric w-12">{t.mastery}%</span>
                  <Button size="sm" variant={t.mastery < 65 ? 'primary' : 'ghost'} onClick={() => assignRevision(t.name)}>Assign revision</Button>
                </div>
              ))}
            </div>
          </Card>
          <Card className="card-pad">
            <SectionHeader title="How to read this" description="Shared evidence, not judgement" icon={<Sparkles size={15} />} />
            <p className="mt-2 text-[0.72rem] muted leading-relaxed">Class mastery is a demonstration aggregate of fictional class topic scores. A low average is a teaching cue, not a fixed ability label. When you assign a revision task it appears in linked demo students’ My Work with teacher attribution and reminders.</p>
            <div className="mt-3 rounded-lg p-2.5 text-[0.65rem] faint" style={{ background: 'var(--primary-faint)' }}>AI caution: this brief is rule-based and uses stored class data. It cannot see context outside the app. Professional judgement comes first.</div>
          </Card>
        </div>
      ) : null}

      {tab === 'announcements' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="card-pad">
            <SectionHeader title="Post an announcement" description={`Visible in ${classroom.name}`} icon={<Megaphone size={16} />} />
            <Field label="Title" className="mt-3"><Input value={announcementDraft.title} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, title: e.target.value })} placeholder="e.g. Revision clinic on Thursday" /></Field>
            <Field label="Message" className="mt-3"><Textarea rows={5} value={announcementDraft.body} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, body: e.target.value })} placeholder="Clear, supportive instructions…" /></Field>
            <Button className="mt-3" onClick={postAnnouncement}><Send size={13} /> Publish announcement</Button>
            <p className="mt-2 text-[0.65rem] faint">Announcements are stored locally and shown in this classroom view. They are not real messages between real people.</p>
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Past announcements" description={`${announcements.length} in this classroom`} />
            <div className="mt-2 space-y-2">
              {announcements.map((a) => (
                <div key={a.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--border)' }}>
                  <p className="text-xs font-semibold">{a.title}</p>
                  <p className="text-[0.6rem] faint">{relativeDay(a.createdAt)}</p>
                  <p className="mt-1 text-[0.7rem] muted leading-relaxed">{a.body}</p>
                </div>
              ))}
              {!announcements.length ? <p className="py-5 text-center text-xs faint">No announcements yet.</p> : null}
            </div>
          </Card>
        </div>
      ) : null}

      <Modal open={Boolean(selectedStudent)} onClose={() => setSelectedStudent(null)} title={selectedStudent ? `${selectedStudent.name} · student context` : ''} description={selectedStudent?.isDemo ? 'This is a linked demonstration student. Changes to marks flow into their own grade tracker.' : 'This is a fictional sample profile with public demo statistics only.'} size="lg">
        {selectedStudent ? (
          <div>
            <div className="flex items-center gap-3"><Avatar avatar={selectedStudent.avatar} size={48} ring /><div><p className="text-sm font-semibold">{selectedStudent.name}</p><p className="text-[0.68rem] faint">Grade {selectedProfile?.gradeLevel ?? selectedPeer?.gradeLevel} · {classroom.name}</p></div></div>
            {selectedData ? (
              <>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-[0.6rem] faint">Quiz accuracy</p><p className="text-lg font-bold">{averageAccuracy(selectedData) ?? '—'}%</p></div>
                  <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-[0.6rem] faint">Study time</p><p className="text-lg font-bold">{minutesLabel(selectedData.sessions.reduce((s, x) => s + x.minutes, 0))}</p></div>
                  <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}><p className="text-[0.6rem] faint">Open tasks</p><p className="text-lg font-bold">{selectedData.tasks.filter((t) => !t.completed).length}</p></div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="field-label">Subject mastery</p>
                    <div className="space-y-2">{selectedData.subjects.map((s) => { const m = subjectMastery(s, selectedData.mastery); return <div key={s.id}><div className="flex justify-between text-[0.68rem]"><span>{s.name}</span><span>{m.value !== null ? `${m.value}%` : 'Not assessed'}</span></div><Progress value={m.value ?? 0} color={s.color} className="mt-1 !h-1" /></div> })}</div>
                  </div>
                  <div>
                    <p className="field-label">Recent quiz evidence</p>
                    <div className="space-y-1.5">{selectedData.attempts.slice(0, 4).map((a) => <div key={a.id} className="flex justify-between text-[0.68rem]"><span className="truncate">{a.title}</span><span className="badge" style={{ fontSize: '0.56rem' }}>{a.accuracy}%</span></div>)}</div>
                    {!selectedData.attempts.length ? <p className="text-xs faint">No quiz evidence.</p> : null}
                  </div>
                </div>
                <div className="mt-4 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <p className="field-label">Record a class mark</p>
                  <div className="grid gap-2 sm:grid-cols-4">
                    <Select value={gradeDraft.subjectId} onChange={(e) => setGradeDraft({ ...gradeDraft, subjectId: e.target.value })}>{selectedData.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
                    <Input value={gradeDraft.title} onChange={(e) => setGradeDraft({ ...gradeDraft, title: e.target.value })} placeholder="Assessment" className="sm:col-span-2" />
                    <div className="flex gap-1"><Input type="number" value={gradeDraft.score} onChange={(e) => setGradeDraft({ ...gradeDraft, score: e.target.value })} aria-label="Score" /><Input type="number" value={gradeDraft.max} onChange={(e) => setGradeDraft({ ...gradeDraft, max: e.target.value })} aria-label="Out of" /></div>
                  </div>
                  <Button size="sm" className="mt-2" onClick={saveMark} disabled={!gradeDraft.title.trim()}>Save mark</Button>
                  <p className="mt-1 text-[0.62rem] faint">This writes to the student’s shared demonstration data, so it appears in their Progress view.</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selectedData.tasks.filter((t) => !t.completed && new Date(t.due).getTime() < Date.now()).map((t) => <span key={t.id} className="badge badge-danger">{t.title} overdue</span>)}
                </div>
                {selectedProfile ? (
                  <Button size="sm" variant="ghost" className="mt-3" onClick={() => {
                    const summary = buildParentSummary(selectedProfile, selectedData)
                    const rows = parentReportRows(selectedData)
                    const text = [
                      `StudyPilot student progress report — ${selectedProfile.displayName}`,
                      `Grade ${selectedProfile.gradeLevel} · generated ${new Date().toLocaleString()}`,
                      '',
                      'Academic snapshot',
                      ...rows.map((r) => `- ${r.name}: mastery ${r.mastery !== null ? `${r.mastery}%` : 'not assessed'}; grade ${r.grade !== null ? `${r.grade}%` : '—'}; quiz accuracy ${r.accuracy !== null ? `${r.accuracy}%` : '—'}; study time ${minutesLabel(r.minutes)}`),
                      '',
                      'What is going well',
                      ...summary.wins.map((w) => `- ${w}`),
                      '',
                      'Support considerations',
                      ...summary.attention.map((w) => `- ${w}`),
                      '',
                      'Suggested next steps',
                      ...summary.suggestions.map((w) => `- ${w}`),
                      '',
                      'Honesty note: derived from fictional in-browser demonstration evidence. This is not a formal assessment or diagnosis.',
                    ].join('\n')
                    downloadFile(`studypilot-student-report-${selectedProfile.displayName.replace(/\s+/g, '-').toLowerCase()}.txt`, text, 'text/plain')
                  }}><Download size={12} /> Download progress report</Button>
                ) : null}
              </>
            ) : selectedPeer ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.6rem] faint">Monthly quizzes</p><p className="text-lg font-bold">{selectedPeer.monthlyQuizCount}</p></div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.6rem] faint">Public accuracy</p><p className="text-lg font-bold">{selectedPeer.accuracy}%</p></div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.6rem] faint">Streak</p><p className="text-lg font-bold">{selectedPeer.streak}d</p></div>
              </div>
            ) : null}
            <p className="mt-3 text-[0.63rem] faint">Teacher and student settings remain independent. A teacher cannot overwrite a student’s theme, private notes or learning preferences.</p>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
