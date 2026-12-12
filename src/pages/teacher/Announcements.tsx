import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Megaphone, Send, Users } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { relativeDay } from '../../lib/utils'
import { Button, Card, Field, Input, SectionHeader, Select, Textarea } from '../../components/ui'

export function TeacherAnnouncementsPage() {
  const { state, activeProfile, addAnnouncement } = useApp()
  const classrooms = useMemo(() => {
    const ids = activeProfile.classroomIds ?? []
    return state.classrooms.filter((c) => !ids.length || ids.includes(c.id))
  }, [state.classrooms, activeProfile.classroomIds])
  const [classFilter, setClassFilter] = useState('all')
  const [draft, setDraft] = useState({ classroomId: classrooms[0]?.id ?? '', title: '', body: '' })
  const announcements = state.announcements.filter((a) => classrooms.some((c) => c.id === a.classroomId) && (classFilter === 'all' || a.classroomId === classFilter))

  const post = () => {
    if (!draft.title.trim() || !draft.body.trim() || !draft.classroomId) return
    addAnnouncement({ classroomId: draft.classroomId, title: draft.title.trim(), body: draft.body.trim() })
    setDraft({ ...draft, title: '', body: '' })
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div>
        <p className="eyebrow">Class communication</p>
        <h1 className="display-title mt-1 text-3xl md:text-4xl">Announcements</h1>
        <p className="mt-1.5 max-w-xl text-sm faint">Post short, supportive class updates. These are local demonstration messages shown in the classroom view — not real messaging between real people.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <Card className="card-pad h-fit">
          <SectionHeader title="New announcement" description="Keep it specific and actionable" icon={<Megaphone size={16} />} />
          <div className="mt-3 space-y-3">
            <Field label="Classroom"><Select value={draft.classroomId} onChange={(e) => setDraft({ ...draft, classroomId: e.target.value })}>{classrooms.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.studentIds.length} students</option>)}</Select></Field>
            <Field label="Title"><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Revision clinic on Thursday" /></Field>
            <Field label="Message"><Textarea rows={7} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="What, when, why and how students can prepare." /></Field>
            <Button onClick={post} disabled={!draft.title.trim() || !draft.body.trim()} className="w-full"><Send size={14} /> Publish announcement</Button>
            <p className="text-[0.65rem] faint">Published announcements are visible in the classroom page and stored in this browser. They do not send email or push messages.</p>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{announcements.length} announcement{announcements.length === 1 ? '' : 's'}</p>
            <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="!w-auto"><option value="all">All classrooms</option>{classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </div>
          {announcements.length ? announcements.map((a) => {
            const classroom = classrooms.find((c) => c.id === a.classroomId)
            return (
              <Card key={a.id} className="card-pad">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5"><span className="badge badge-primary">{classroom?.name}</span><span className="badge"><Users size={10} /> {classroom?.studentIds.length} students</span></div>
                    <p className="mt-2 text-sm font-semibold">{a.title}</p>
                    <p className="text-[0.63rem] faint">Posted {relativeDay(a.createdAt)}</p>
                  </div>
                  <Link to={`/classroom?class=${a.classroomId}`} className="btn btn-ghost btn-sm">Classroom</Link>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-[0.75rem] muted leading-relaxed">{a.body}</p>
              </Card>
            )
          }) : <Card><div className="py-12 text-center"><Megaphone size={26} className="mx-auto faint" /><p className="mt-2 text-sm font-semibold">No announcements</p><p className="mt-1 text-xs faint">Post one using the form.</p></div></Card>}
        </div>
      </div>
    </div>
  )
}
