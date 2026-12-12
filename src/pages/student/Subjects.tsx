import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, ChevronRight, Flame, GraduationCap, Plus, Search, Sparkles, Target, Trash2 } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { Subject } from '../../types'
import { SUBJECT_PRESETS } from '../../data/seed'
import { getTopicsForSubject } from '../../data/questions'
import { subjectGradeAverage } from '../../lib/grades'
import { subjectMastery } from '../../lib/mastery'
import { minutesLabel, uid } from '../../lib/utils'
import { Button, Card, ConfirmDialog, Field, Input, Modal, Progress, Select, Slider, SubjectIcon } from '../../components/ui'

const ICONS = ['Sigma', 'BookOpen', 'FlaskConical', 'Landmark', 'Globe2', 'Code2', 'Leaf', 'Atom', 'Orbit', 'Languages', 'Feather']
const COLORS = ['#4f7df0', '#d97852', '#36a37e', '#b08343', '#3b95b8', '#7c6bd6', '#4a9b60', '#c56c3f', '#5476c9', '#d4577b', '#9a6a9f', '#e5a53a']

function newSubject(presetKey = 'mathematics'): Subject {
  const preset = SUBJECT_PRESETS.find((p) => p.key === presetKey) ?? SUBJECT_PRESETS[0]
  const topics = getTopicsForSubject(preset.key)
  return {
    id: uid('subject'),
    key: preset.key,
    name: preset.name,
    color: preset.color,
    icon: preset.icon,
    difficulty: 2,
    goalMinutes: 60,
    chapters: [
      {
        id: uid('ch'),
        title: `Unit 1: ${topics.slice(0, 2).map((t) => t.name).join(' & ')}`,
        topics: topics.slice(0, 2).map((t) => ({ id: uid('tp'), key: t.key, name: t.name, difficulty: t.difficulty })),
      },
    ],
  }
}

export function SubjectsPage() {
  const { activeStudent, activeMastery, activeProfile, addSubject, updateSubject, deleteSubject } = useApp()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Subject | null>(null)
  const [draft, setDraft] = useState<Subject>(() => newSubject())
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const openTasks = activeStudent.tasks.filter((t) => !t.completed)
  const filtered = useMemo(
    () => activeStudent.subjects.filter((s) => s.name.toLowerCase().includes(query.toLowerCase())),
    [activeStudent.subjects, query],
  )

  const openAdd = () => {
    setEditing(null)
    setDraft(newSubject())
    setModalOpen(true)
  }
  const openEdit = (subject: Subject) => {
    setEditing(subject)
    setDraft(JSON.parse(JSON.stringify(subject)) as Subject)
    setModalOpen(true)
  }
  const save = () => {
    if (!draft.name.trim()) return
    if (editing) updateSubject(draft)
    else addSubject(draft)
    setModalOpen(false)
  }

  const totalMasteryTopics = Object.values(activeMastery).filter((m) => m.mastery !== null).length
  const totalTopics = Object.values(activeMastery).length

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your learning map</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">My Subjects</h1>
          <p className="mt-1.5 text-sm faint max-w-xl">
            {activeStudent.subjects.length} subjects · {totalTopics} tracked topics · {totalMasteryTopics} with real evidence. Each subject connects homework, exams, notes, flashcards and quizzes in one place.
          </p>
        </div>
        <Button onClick={openAdd}><Plus size={15} /> Add subject</Button>
      </div>

      <Card className="card-pad">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subjects…" className="!pl-9" aria-label="Search subjects" />
          </div>
          <div className="flex items-center gap-2 text-[0.7rem] faint">
            <span className="badge"><BookOpen size={11} /> {activeStudent.subjects.length} subjects</span>
            <span className="badge"><Target size={11} /> {openTasks.length} open tasks</span>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((subject) => {
          const mastery = subjectMastery(subject, activeMastery)
          const subjectTasks = openTasks.filter((t) => t.subjectId === subject.id)
          const avg = subjectGradeAverage(activeStudent.grades, subject)
          const attempted = activeStudent.attempts.filter((a) => a.subjectId === subject.id)
          const accuracy = attempted.length ? Math.round(attempted.reduce((s, a) => s + a.accuracy, 0) / attempted.length) : null
          return (
            <Card key={subject.id} className="card-pad group overflow-hidden hover:-translate-y-0.5 transition-transform">
              <div className="absolute inset-x-0 top-0 h-1" style={{ background: subject.color }} />
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-[13px]" style={{ background: `color-mix(in srgb, ${subject.color} 16%, var(--surface))`, color: subject.color }}>
                    <SubjectIcon icon={subject.icon} size={20} />
                  </span>
                  <div className="min-w-0">
                    <Link to={`/subjects/${subject.id}`} className="text-[0.95rem] font-semibold hover:underline truncate block" style={{ fontFamily: 'var(--font-display)' }}>{subject.name}</Link>
                    <p className="text-[0.65rem] faint">{subject.chapters.length} units · {subject.chapters.reduce((s, c) => s + c.topics.length, 0)} topics</p>
                  </div>
                </div>
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="icon-btn !h-7 !w-7" onClick={() => openEdit(subject)} aria-label={`Edit ${subject.name}`}><Sparkles size={12} /></button>
                  <button className="icon-btn !h-7 !w-7" onClick={() => setDeleteId(subject.id)} aria-label={`Delete ${subject.name}`}><Trash2 size={12} /></button>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[0.7rem]">
                  <span className="font-medium">Topic mastery</span>
                  <span className="numeric font-semibold">{mastery.value !== null ? `${mastery.value}%` : 'Not assessed yet'}</span>
                </div>
                {mastery.value !== null ? <Progress value={mastery.value} color={subject.color} className="mt-1.5" /> : <div className="mt-1.5 h-[7px] rounded-full border border-dashed" style={{ borderColor: 'var(--border)' }} />}
                <p className="mt-1 text-[0.62rem] faint">{mastery.assessed} of {mastery.total} topics have evidence</p>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg p-2" style={{ background: 'var(--primary-faint)' }}>
                  <p className="text-sm font-bold numeric">{subjectTasks.length}</p>
                  <p className="text-[0.6rem] faint">open work</p>
                </div>
                <div className="rounded-lg p-2" style={{ background: 'var(--primary-faint)' }}>
                  <p className="text-sm font-bold numeric">{avg !== null ? `${Math.round(avg)}%` : '—'}</p>
                  <p className="text-[0.6rem] faint">grade avg</p>
                </div>
                <div className="rounded-lg p-2" style={{ background: 'var(--primary-faint)' }}>
                  <p className="text-sm font-bold numeric">{accuracy !== null ? `${accuracy}%` : '—'}</p>
                  <p className="text-[0.6rem] faint">quiz acc.</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="badge"><Target size={10} /> {minutesLabel(subject.goalMinutes)} weekly goal</span>
                <Link to={`/subjects/${subject.id}`} className="inline-flex items-center gap-1 text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Open space <ArrowRight size={12} /></Link>
              </div>
            </Card>
          )
        })}

        <button onClick={openAdd} className="card flex min-h-[260px] flex-col items-center justify-center gap-3 border-dashed p-6 text-center transition-colors hover:border-[color:var(--primary)]" style={{ background: 'color-mix(in srgb, var(--surface) 60%, transparent)' }}>
          <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Plus size={22} /></span>
          <div>
            <p className="text-sm font-semibold">Add another subject</p>
            <p className="mt-1 text-[0.7rem] faint max-w-[190px]">New subjects get verified topics, a colour and question-bank coverage.</p>
          </div>
        </button>
      </div>

      <div className="flex items-start gap-2 text-[0.68rem] faint">
        <Sparkles size={13} className="mt-0.5 flex-shrink-0" />
        <p>Mastery stays “Not assessed yet” until at least three answers give real evidence. Deleting a subject removes its linked tasks, notes, flashcards, grades and evidence — export your data first if you need a copy.</p>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add a subject'}
        description="Subject colours and icons are yours. Chapters and topics can be refined on the subject page."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={!draft.name.trim()}>{editing ? 'Save changes' : 'Add subject'}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Subject name">
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Mathematics" />
          </Field>
          <Field label="Content pack" hint="Question templates come from this verified learning pack.">
            <Select value={draft.key} onChange={(e) => {
              const key = e.target.value
              const preset = SUBJECT_PRESETS.find((p) => p.key === key)
              const isNew = !editing
              setDraft((current) => {
                if (!isNew) return { ...current, key }
                const base = newSubject(key)
                return { ...base, id: current.id, color: preset?.color ?? current.color }
              })
            }}>
              {SUBJECT_PRESETS.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Difficulty">
            <Select value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: Number(e.target.value) as 1 | 2 | 3 })}>
              <option value={1}>1 · Gentle</option>
              <option value={2}>2 · Balanced</option>
              <option value={3}>3 · Challenging</option>
            </Select>
          </Field>
          <Field label="Weekly study goal">
            <Slider value={draft.goalMinutes} min={15} max={300} step={15} onChange={(v) => setDraft({ ...draft, goalMinutes: v })} format={(v) => minutesLabel(v)} />
          </Field>
        </div>
        <Field label="Colour" className="mt-4">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button key={color} onClick={() => setDraft({ ...draft, color })} className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110" style={{ background: color, borderColor: draft.color === color ? 'var(--text)' : 'transparent' }} aria-label={`Colour ${color}`}>
                {draft.color === color ? <Check size={13} className="mx-auto text-white" /> : null}
              </button>
            ))}
            <input type="color" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="h-7 w-10 rounded border" style={{ borderColor: 'var(--border)' }} aria-label="Custom colour" />
          </div>
        </Field>
        <Field label="Icon" className="mt-4">
          <div className="flex flex-wrap gap-1.5">
            {ICONS.map((icon) => (
              <button key={icon} onClick={() => setDraft({ ...draft, icon })} className="grid h-9 w-9 place-items-center rounded-lg border transition-colors" style={{ borderColor: draft.icon === icon ? draft.color : 'var(--border)', color: draft.icon === icon ? draft.color : 'var(--text-muted)', background: draft.icon === icon ? `color-mix(in srgb, ${draft.color} 12%, var(--surface))` : 'var(--surface)' }} aria-label={icon}>
                <SubjectIcon icon={icon} size={16} />
              </button>
            ))}
          </div>
        </Field>
        {!editing ? <p className="mt-4 text-[0.7rem] faint">We will create a starter unit using verified topics. You can add or rename chapters and topics from the subject page.</p> : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => { if (deleteId) deleteSubject(deleteId); setDeleteId(null) }}
        title="Delete this subject?"
        description="Homework, notes, flashcards, grades and quiz evidence linked to the subject will also be removed from this profile."
        confirmLabel="Delete subject"
        danger
      />
    </div>
  )
}
