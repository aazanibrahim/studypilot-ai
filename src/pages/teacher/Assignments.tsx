import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CalendarDays, CheckCircle2, ClipboardList, Clock3, Plus, Send, Sparkles, Target, Users
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { Task } from '../../types'
import { addDays, formatDate, relativeDay, uid } from '../../lib/utils'
import { Button, Card, Field, Input, Modal, Progress, SectionHeader, Select, Tabs, Textarea } from '../../components/ui'

type Filter = 'active' | 'closed' | 'all'

export function TeacherAssignmentsPage() {
  const { state, activeProfile, addTeacherAssignment } = useApp()
  const [params] = useSearchParams()
  const classrooms = useMemo(() => {
    const ids = activeProfile.classroomIds ?? []
    return state.classrooms.filter((c) => !ids.length || ids.includes(c.id))
  }, [state.classrooms, activeProfile.classroomIds])
  const [modal, setModal] = useState(Boolean(params.get('new')))
  const [filter, setFilter] = useState<Filter>('active')
  const [classFilter, setClassFilter] = useState(params.get('class') ?? 'all')
  const [draft, setDraft] = useState({
    classroomId: params.get('class') ?? activeProfile.teacherPrefs?.defaultClassroomId ?? classrooms[0]?.id ?? '',
    title: '',
    type: (activeProfile.teacherPrefs?.defaultAssignmentType ?? 'homework') as Task['type'],
    dueDate: addDays(new Date(), activeProfile.teacherPrefs?.defaultDueDays ?? 3).toISOString().slice(0, 10),
    dueTime: activeProfile.teacherPrefs?.defaultDueTime ?? '18:00',
    instructions: '',
  })

  const assignments = state.assignments.filter((a) => classrooms.some((c) => c.id === a.classroomId) && (filter === 'all' || a.status === filter) && (classFilter === 'all' || a.classroomId === classFilter))
  const selectedClass = classrooms.find((c) => c.id === draft.classroomId)

  const publish = () => {
    if (!draft.title.trim() || !selectedClass) return
    addTeacherAssignment({ classroomId: draft.classroomId, title: draft.title.trim(), type: draft.type, due: new Date(`${draft.dueDate}T${draft.dueTime}:00`).toISOString(), instructions: draft.instructions })
    setModal(false)
    setDraft({ ...draft, title: '', instructions: '' })
  }

  const suggest = () => {
    if (!selectedClass) return
    const topic = [...selectedClass.topics].sort((a, b) => a.mastery - b.mastery)[0]
    setDraft({
      ...draft,
      title: draft.title || `${topic.name}: targeted retrieval`,
      instructions: `Class focus: ${topic.name} (collective mastery ${topic.mastery}%).\n\nTask: complete a focused retrieval quiz on ${topic.name}. Read every explanation, then write down one mistake pattern and one corrected method.\n\nCheckpoint: the class will review two worked examples next lesson.`,
    })
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Plan meaningful work</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Assignments</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Create homework, assignments, quizzes-as-practice, tests and exams. Publishing writes a real task into each linked demonstration student’s My Work and notification centre.</p>
        </div>
        <Button onClick={() => setModal(true)}><Plus size={14} /> New assignment</Button>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tabs<Filter> value={filter} onChange={setFilter} tabs={[{ id: 'active', label: 'Active' }, { id: 'closed', label: 'Closed' }, { id: 'all', label: 'All' }]} />
          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="!w-auto" aria-label="Filter by classroom">
            <option value="all">All classrooms</option>
            {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <span className="ml-auto text-[0.68rem] faint">{assignments.length} results</span>
        </div>
      </Card>

      {assignments.length ? (
        <div className="space-y-3">
          {assignments.map((a) => {
            const classroom = classrooms.find((c) => c.id === a.classroomId)
            const total = classroom?.studentIds.length ?? 0
            const pct = total ? Math.round((a.submissions / total) * 100) : 0
            return (
              <Card key={a.id} className="card-pad">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl" style={{ background: a.type === 'exam' || a.type === 'test' ? 'var(--accent-soft)' : 'var(--primary-soft)', color: a.type === 'exam' || a.type === 'test' ? 'var(--accent)' : 'var(--primary)' }}>{a.type === 'exam' ? <CalendarDays size={19} /> : a.type === 'test' ? <Target size={19} /> : <ClipboardList size={19} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5"><span className="badge badge-primary">{a.type}</span><span className="badge">{classroom?.name}</span><span className="badge">{a.status}</span></div>
                    <p className="mt-1.5 text-sm font-semibold">{a.title}</p>
                    <p className="text-[0.68rem] faint">{classroom?.subjectName} · due {formatDate(a.due, activeProfile.preferences.study.dateFormat, true, activeProfile.preferences.study.timeFormat)} · {relativeDay(a.due)}</p>
                    {a.instructions ? <p className="mt-1.5 line-clamp-2 text-[0.72rem] muted">{a.instructions}</p> : null}
                  </div>
                  <div className="w-full sm:w-40">
                    <div className="flex justify-between text-[0.63rem]"><span className="faint">Submissions</span><span>{a.submissions}/{total}</span></div>
                    <Progress value={pct} className="mt-1" />
                  </div>
                  <Link to={`/classroom?class=${a.classroomId}`} className="btn btn-ghost btn-sm">Classroom</Link>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card><div className="py-12 text-center"><ClipboardList size={28} className="mx-auto faint" /><p className="mt-2 text-sm font-semibold">No assignments match</p><p className="mt-1 text-xs faint">Create one for a demonstration classroom.</p></div></Card>
      )}

      <Card className="card-pad">
        <SectionHeader title="Quick interventions" description="One-click starting points based on class evidence" icon={<Sparkles size={15} />} />
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {classrooms.map((c) => {
            const topic = [...c.topics].sort((a, b) => a.mastery - b.mastery)[0]
            return (
              <button key={c.id} className="rounded-xl border p-3 text-left transition-transform hover:-translate-y-0.5" style={{ borderColor: 'var(--border)' }} onClick={() => { setDraft({ ...draft, classroomId: c.id, title: `${topic.name}: targeted revision quiz`, type: 'homework', instructions: `Focused retrieval on ${topic.name}. Class mastery is ${topic.mastery}%; this is a targeted support task, not a punishment.` }); setModal(true) }}>
                <p className="text-[0.62rem] faint">{c.name}</p><p className="mt-0.5 text-xs font-semibold">{topic.name} revision</p><p className="mt-0.5 text-[0.6rem] faint">class mastery {topic.mastery}%</p>
              </button>
            )
          })}
        </div>
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="Create assignment" description="Publishing creates a task in each linked demo student's My Work with teacher attribution and reminders." size="lg" footer={<><Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button><Button variant="ghost" onClick={suggest}><Sparkles size={13} /> Suggest from class evidence</Button><Button onClick={publish} disabled={!draft.title.trim() || !draft.classroomId}><Send size={13} /> Publish</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Classroom"><Select value={draft.classroomId} onChange={(e) => setDraft({ ...draft, classroomId: e.target.value })}>{classrooms.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.subjectName}</option>)}</Select></Field>
          <Field label="Type"><Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as Task['type'] })}><option value="homework">Homework / quiz practice</option><option value="assignment">Assignment</option><option value="test">Test</option><option value="exam">Exam</option><option value="revision">Revision</option></Select></Field>
          <Field label="Title" className="sm:col-span-2"><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Cells & systems retrieval quiz" /></Field>
          <Field label="Due date"><Input type="date" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} /></Field>
          <Field label="Due time"><Input type="time" value={draft.dueTime} onChange={(e) => setDraft({ ...draft, dueTime: e.target.value })} /></Field>
          <Field label="Instructions" className="sm:col-span-2"><Textarea rows={6} value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} placeholder="Clear success criteria, time expectation and how students should review their attempt." /></Field>
        </div>
        {selectedClass ? <div className="mt-3 rounded-lg p-2.5 text-[0.68rem] faint" style={{ background: 'var(--primary-faint)' }}><Users size={11} className="inline" /> This will publish to {selectedClass.studentIds.filter((sid) => state.profiles.some((p) => p.id === sid)).length} linked demonstration profile(s) in {selectedClass.name}. Fictional sample-only peers do not have editable profiles.</div> : null}
      </Modal>
    </div>
  )
}
