import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlarmClock, ArrowDownWideNarrow, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList,
  Clock3, Columns3, Filter, List, Pencil, Plus, Search, Trash2, TriangleAlert, Wand2, X
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { Task, TaskAttachment } from '../../types'
import { addDays, dateKey, formatDate, hoursUntil, minutesLabel, relativeDay, uid } from '../../lib/utils'
import { categoryForTask, offsetLabel, REMINDER_OFFSETS } from '../../lib/reminders'
import { parseTaskText } from '../../lib/taskImport'
import { Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, MoreOptions, SectionHeader, Select, Tabs, Textarea } from '../../components/ui'
import { TaskImportModal } from '../../components/TaskImportModal'
import { TaskAttachments } from '../../components/TaskAttachments'
import { TaskRow } from '../../components/study'

type View = 'list' | 'board' | 'calendar' | 'exams'

export function WorkPage() {
  const { activeProfile, activeStudent, addTask, updateTask, deleteTask, toggleTask } = useApp()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<View>('list')
  const [query, setQuery] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'overdue' | 'completed'>('all')
  const [sort, setSort] = useState<'due' | 'priority' | 'created'>('due')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [draft, setDraft] = useState(defaultDraft(activeStudent.subjects[0]?.id ?? '', activeProfile.preferences.notifications.categories.homework?.offsets ?? [60]))
  const [selectedDate, setSelectedDate] = useState(dateKey())
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [importOpen, setImportOpen] = useState(false)
  const [quickText, setQuickText] = useState('')
  const [quickError, setQuickError] = useState('')

  // Deep link: /work?new=homework or ?new=exam
  const newParam = params.get('new')
  useEffect(() => {
    if (!newParam) return
    const type = (newParam === 'exam' || newParam === 'test' || newParam === 'assignment' || newParam === 'revision' ? newParam : 'homework') as Task['type']
    setModal(true)
    setEditing(null)
    setDraft(defaultDraft(activeStudent.subjects[0]?.id ?? '', activeProfile.preferences.notifications.categories[categoryForTask({ type } as Task)]?.offsets ?? [60], type))
    params.delete('new')
    setParams(params, { replace: true })
  }, [newParam, activeStudent.subjects, activeProfile.preferences.notifications.categories, params, setParams])

  const now = new Date()
  const subjects = activeStudent.subjects
  const subjectFor = (id: string) => subjects.find((s) => s.id === id)

  const filtered = useMemo(() => {
    let list = activeStudent.tasks.filter((t) => {
      if (subjectFilter !== 'all' && t.subjectId !== subjectFilter) return false
      if (statusFilter === 'open' && t.completed) return false
      if (statusFilter === 'completed' && !t.completed) return false
      if (statusFilter === 'overdue' && (t.completed || new Date(t.due).getTime() >= now.getTime())) return false
      if (query && !`${t.title} ${t.description}`.toLowerCase().includes(query.toLowerCase())) return false
      return true
    })
    list = [...list].sort((a, b) => {
      if (sort === 'priority') return b.priority - a.priority || new Date(a.due).getTime() - new Date(b.due).getTime()
      if (sort === 'created') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      return new Date(a.due).getTime() - new Date(b.due).getTime()
    })
    return list
  }, [activeStudent.tasks, subjectFilter, statusFilter, query, sort, now])

  const open = activeStudent.tasks.filter((t) => !t.completed)
  const overdue = open.filter((t) => new Date(t.due).getTime() < now.getTime())
  const dueToday = open.filter((t) => dateKey(new Date(t.due)) === dateKey(now))
  const completed = activeStudent.tasks.filter((t) => t.completed)
  const exams = open.filter((t) => t.type === 'exam' || t.type === 'test').sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
  const completionRate = activeStudent.tasks.length ? Math.round((completed.length / activeStudent.tasks.length) * 100) : 0

  const openNew = (type: Task['type'] = 'homework') => {
    setEditing(null)
    setDraft(defaultDraft(subjects[0]?.id ?? '', activeProfile.preferences.notifications.categories[categoryForTask({ type } as Task)]?.offsets ?? [60], type))
    setQuickText('')
    setQuickError('')
    setModal(true)
  }

  const openEdit = (task: Task) => {
    setEditing(task)
    setDraft({
      title: task.title,
      description: task.description,
      subjectId: task.subjectId,
      type: task.type,
      dueDate: task.due.slice(0, 10),
      dueTime: new Date(task.due).toTimeString().slice(0, 5),
      startDate: task.start ? task.start.slice(0, 10) : '',
      estMinutes: String(task.estMinutes),
      priority: task.priority,
      recurrence: task.recurrence,
      reminders: task.reminders,
      pastPaper: task.pastPaper ?? '',
      rubric: (task.rubric ?? []).join('\n'),
      attachments: task.attachments ?? [],
    })
    setQuickText('')
    setQuickError('')
    setModal(true)
  }

  const smartFill = () => {
    setQuickError('')
    if (!quickText.trim()) {
      setQuickError('Paste a task description first.')
      return
    }
    const fallbackDue = new Date(`${draft.dueDate}T${draft.dueTime || '18:00'}:00`)
    const validFallback = Number.isNaN(fallbackDue.getTime()) ? addDays(new Date(), 2) : fallbackDue
    const parsed = parseTaskText(quickText, {
      subjects: subjects.map((s) => ({ id: s.id, name: s.name, key: s.key })),
      defaultSubjectId: draft.subjectId || subjects[0]?.id || '',
      defaultDue: validFallback.toISOString(),
      defaultType: draft.type,
      reminders: draft.reminders,
      now: new Date(),
    })
    const found = parsed[0]
    if (!found) {
      setQuickError('No task could be recognised. Try adding a date, subject or simply a clear title.')
      return
    }
    const due = new Date(found.due)
    setDraft({
      ...draft,
      title: found.title,
      description: found.description || draft.description,
      subjectId: found.subjectId,
      type: found.type,
      dueDate: dateKey(due),
      dueTime: `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`,
      estMinutes: String(found.estMinutes),
      priority: found.priority,
      reminders: activeProfile.preferences.notifications.categories[categoryForTask({ type: found.type } as Task)]?.offsets ?? draft.reminders,
    })
    setQuickText('')
  }

  const save = () => {
    if (!draft.title.trim()) return
    const due = new Date(`${draft.dueDate}T${draft.dueTime || '18:00'}:00`).toISOString()
    const base: Task = {
      id: editing?.id ?? uid('task'),
      title: draft.title.trim(),
      description: draft.description,
      subjectId: draft.subjectId,
      type: draft.type,
      due,
      start: draft.startDate ? new Date(`${draft.startDate}T09:00:00`).toISOString() : undefined,
      estMinutes: Math.max(5, Number(draft.estMinutes) || 30),
      priority: draft.priority,
      recurrence: draft.recurrence,
      completed: editing?.completed ?? false,
      completedAt: editing?.completedAt,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      reminders: [...draft.reminders].sort((a, b) => b - a),
      assignedBy: editing?.assignedBy,
      pastPaper: draft.pastPaper || undefined,
      rubric: draft.rubric.split('\n').map((s) => s.trim()).filter(Boolean),
      attachments: draft.attachments,
    }
    if (editing) updateTask(base)
    else addTask(base)
    setModal(false)
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Deadlines, without the dread</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">My Work</h1>
          <p className="mt-1.5 text-sm faint max-w-xl">
            {open.length} open · {dueToday.length} due today · {overdue.length} overdue · {completionRate}% completed. Completing a task immediately updates your recommendations.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => navigate('/focus')}><Clock3 size={14} /> Focus</Button>
          <Button variant="ghost" onClick={() => setImportOpen(true)}><ClipboardList size={14} /> Import / paste</Button>
          <Button onClick={() => openNew('homework')}><Plus size={15} /> New task</Button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <QuickStat label="Due today" value={dueToday.length} icon={<CalendarDays size={16} />} tone="warm" onClick={() => { setStatusFilter('open'); setView('list'); setQuery('') }} />
        <QuickStat label="Overdue" value={overdue.length} icon={<TriangleAlert size={16} />} tone="danger" onClick={() => setStatusFilter('overdue')} />
        <QuickStat label="Completed" value={completed.length} icon={<CheckCircle2 size={16} />} onClick={() => setStatusFilter('completed')} />
        <QuickStat label="Exams & tests" value={exams.length} icon={<AlarmClock size={16} />} onClick={() => setView('exams')} />
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks…" className="!pl-9" aria-label="Search tasks" />
          </div>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="!w-auto min-w-[140px]" aria-label="Filter by subject">
            <option value="all">All subjects</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="!w-auto" aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
          </Select>
          <div className="flex items-center gap-1.5">
            <ArrowDownWideNarrow size={13} className="faint" />
            <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="!w-auto" aria-label="Sort tasks">
              <option value="due">Due date</option>
              <option value="priority">Priority</option>
              <option value="created">Recently added</option>
            </Select>
          </div>
          <Tabs<View> value={view} onChange={setView} className="ml-auto" tabs={[
            { id: 'list', label: <><List size={11} className="inline mr-1" />List</> },
            { id: 'board', label: <><Columns3 size={11} className="inline mr-1" />Board</> },
            { id: 'calendar', label: <><CalendarDays size={11} className="inline mr-1" />Calendar</> },
            { id: 'exams', label: <><AlarmClock size={11} className="inline mr-1" />Exams</> },
          ]} />
        </div>
      </Card>

      {view === 'list' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title={`${filtered.length} ${filtered.length === 1 ? 'task' : 'tasks'}`} description={`Sorted by ${sort === 'due' ? 'due date' : sort === 'priority' ? 'priority' : 'creation time'}`} action={<button className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }} onClick={() => { setQuery(''); setSubjectFilter('all'); setStatusFilter('all') }}><Filter size={11} className="inline" /> Clear filters</button>} />
            {filtered.length ? (
              <div className="mt-2">
                {filtered.map((task) => (
                  <div key={task.id} className="group relative">
                    <TaskRow task={task} subject={subjectFor(task.subjectId)} onToggle={toggleTask} format={activeProfile.preferences.study.dateFormat} />
                    <div className="absolute right-0 top-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="icon-btn !h-6 !w-6" onClick={() => openEdit(task)} aria-label="Edit task"><Pencil size={11} /></button>
                      <button className="icon-btn !h-6 !w-6" onClick={() => setDeleteId(task.id)} aria-label="Delete task"><Trash2 size={11} /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={<ClipboardList size={22} />} title="No work matches" description="Try clearing filters, or add a new homework, test or exam." action={<Button size="sm" onClick={() => openNew('homework')}><Plus size={13} /> Add task</Button>} />
            )}
          </Card>
          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Next deadlines" description="Shown across your dashboard too" />
              <div className="mt-2">
                {open.slice(0, 5).map((t) => (
                  <button key={t.id} onClick={() => openEdit(t)} className="flex w-full items-center gap-2 border-b py-2.5 text-left last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: subjectFor(t.subjectId)?.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{t.title}</span>
                      <span className="block text-[0.62rem] faint">{relativeDay(t.due)} · {minutesLabel(t.estMinutes)}</span>
                    </span>
                    <ChevronRight size={12} className="faint" />
                  </button>
                ))}
                {!open.length ? <p className="py-5 text-center text-xs faint">Nothing left. That is worth noticing.</p> : null}
              </div>
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Completion rate" description={`${completed.length} of ${activeStudent.tasks.length} tasks finished`} />
              <div className="mt-3"><div className="progress-track"><div className="progress-fill" style={{ width: `${completionRate}%` }} /></div></div>
              <p className="mt-2 text-[0.68rem] faint">Completed work feeds your analytics, achievement checks and study recommendations. Overdue work gets a higher priority score.</p>
            </Card>
            <Card className="card-pad">
              <p className="eyebrow">Reminder honesty</p>
              <p className="mt-2 text-[0.7rem] muted leading-relaxed">Reminders are scheduled relative to each deadline and saved in this browser. They fire while StudyPilot is open. Closed-browser push needs a service worker and push provider — we do not pretend that works.</p>
              <p className="mt-2 text-[0.65rem] faint">Next reminder: {nextReminderText(activeStudent.tasks)}</p>
            </Card>
          </div>
        </div>
      ) : null}

      {view === 'board' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            { id: 'overdue', label: 'Overdue', tasks: open.filter((t) => new Date(t.due).getTime() < now.getTime()), color: 'var(--accent)' },
            { id: 'today', label: 'Today & tomorrow', tasks: open.filter((t) => { const h = hoursUntil(t.due, now); return h >= 0 && h <= 48 }), color: 'var(--secondary)' },
            { id: 'week', label: 'This week', tasks: open.filter((t) => { const h = hoursUntil(t.due, now); return h > 48 && h <= 168 }), color: 'var(--primary)' },
            { id: 'later', label: 'Later', tasks: open.filter((t) => hoursUntil(t.due, now) > 168), color: 'var(--text-faint)' },
          ].map((column) => (
            <div key={column.id} className="rounded-[calc(var(--radius)*0.8)] border p-3" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 50%, transparent)' }}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold">{column.label}</p>
                <span className="badge" style={{ color: column.color }}>{column.tasks.length}</span>
              </div>
              <div className="space-y-2">
                {column.tasks.map((task) => {
                  const subject = subjectFor(task.subjectId)
                  return (
                    <button key={task.id} onClick={() => openEdit(task)} className="w-full rounded-xl border p-3 text-left transition-transform hover:-translate-y-0.5" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                      <div className="flex items-center gap-1.5 text-[0.6rem] faint"><span className="h-1.5 w-1.5 rounded-full" style={{ background: subject?.color }} /> {subject?.name}</div>
                      <p className="mt-1 text-xs font-medium leading-snug">{task.title}</p>
                      <div className="mt-2 flex items-center justify-between text-[0.6rem] faint"><span>{relativeDay(task.due)}</span><span>{minutesLabel(task.estMinutes)}</span></div>
                    </button>
                  )
                })}
                {!column.tasks.length ? <p className="py-4 text-center text-[0.65rem] faint">Clear</p> : null}
              </div>
            </div>
          ))}
          {completed.length ? (
            <div className="md:col-span-2 xl:col-span-4">
              <Card className="card-pad">
                <SectionHeader title="Recently completed" description={`${completed.length} done`} icon={<CheckCircle2 size={15} />} />
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {completed.slice(0, 6).map((task) => (
                    <div key={task.id} className="rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--border)' }}>
                      <p className="font-medium line-through faint truncate">{task.title}</p>
                      <p className="mt-0.5 text-[0.6rem] faint">{subjectFor(task.subjectId)?.name} · completed {relativeDay(task.completedAt ?? task.due)}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      {view === 'calendar' ? (
        <CalendarBoard
          tasks={filtered}
          month={calendarMonth}
          onMonth={setCalendarMonth}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          subjectFor={subjectFor}
          onEdit={openEdit}
          onToggle={toggleTask}
          weekStart={activeProfile.preferences.study.weekStart}
          dateFormat={activeProfile.preferences.study.dateFormat}
          timeFormat={activeProfile.preferences.study.timeFormat}
        />
      ) : null}

      {view === 'exams' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            {exams.length ? exams.map((exam) => {
              const days = Math.ceil((new Date(exam.due).getTime() - now.getTime()) / 86400000)
              const subject = subjectFor(exam.subjectId)
              const weakForSubject = activeStudent.subjects.find((s) => s.id === exam.subjectId)
              return (
                <Card key={exam.id} className="card-pad">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-2xl" style={{ background: days <= 3 ? 'var(--accent-soft)' : 'var(--primary-soft)', color: days <= 3 ? 'var(--accent)' : 'var(--primary)' }}>
                      <div className="text-center"><p className="text-xl font-bold leading-none numeric">{Math.max(0, days)}</p><p className="text-[0.55rem] uppercase tracking-wide">days</p></div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="badge badge-primary">{exam.type === 'exam' ? 'Exam' : 'Test'}</span>
                        <span className="badge">{subject?.name}</span>
                        {exam.assignedBy ? <span className="badge">Set by {exam.assignedBy}</span> : null}
                      </div>
                      <p className="mt-1.5 text-sm font-semibold">{exam.title}</p>
                      <p className="mt-0.5 text-[0.7rem] faint">{formatDate(exam.due, activeProfile.preferences.study.dateFormat, true, activeProfile.preferences.study.timeFormat)} · {relativeDay(exam.due)}</p>
                      {exam.description ? <p className="mt-1.5 text-[0.72rem] muted">{exam.description}</p> : null}
                      {exam.pastPaper ? <p className="mt-1.5 text-[0.7rem]"><span className="font-semibold">Past paper:</span> {exam.pastPaper}</p> : null}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {exam.rubric?.slice(0, 3).map((r) => <span key={r} className="badge">{r}</span>)}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" onClick={() => navigate(`/quiz?subjectId=${exam.subjectId}&topics=${weakForSubject?.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2).join(',')}&count=5&difficulty=standard&ranked=1&mode=practice`)}>Practise for this</Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(exam)}>Manage</Button>
                      </div>
                    </div>
                  </div>
                </Card>
              )
            }) : <Card><EmptyState icon={<AlarmClock size={22} />} title="No exams or tests" description="Add one in My Work to start a countdown and build a revision plan." action={<Button size="sm" onClick={() => openNew('exam')}><Plus size={12} /> Schedule exam</Button>} /></Card>}
          </div>
          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Exam countdown" description="Deadlines are weighted heavily by the priority engine" icon={<AlarmClock size={15} />} />
              <div className="mt-3 space-y-2">
                {exams.map((e) => (
                  <div key={e.id} className="flex items-center gap-2 text-xs">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: subjectFor(e.subjectId)?.color }} />
                    <span className="flex-1 truncate">{e.title}</span>
                    <span className="numeric font-semibold">{Math.max(0, Math.ceil((new Date(e.due).getTime() - now.getTime()) / 86400000))}d</span>
                  </div>
                ))}
                {!exams.length ? <p className="text-[0.68rem] faint">No countdowns yet.</p> : null}
              </div>
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Past-paper organisation" description="Attach references to any exam or revision task" />
              <p className="mt-2 text-[0.7rem] faint leading-relaxed">Use the Past paper field when editing a task. Store paper names and question references, not copyrighted PDFs. Aisha’s demo includes real-looking sample references.</p>
              <div className="mt-2 space-y-1">
                {activeStudent.tasks.filter((t) => t.pastPaper).map((t) => <p key={t.id} className="rounded-lg border px-2 py-1.5 text-[0.65rem]" style={{ borderColor: 'var(--border)' }}>{t.title}: {t.pastPaper}</p>)}
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Edit task' : 'Add a new task'}
        description="Just the basics are needed. Open More options for times, reminders, pictures and more."
        size="lg"
        footer={<><Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button>{editing ? <Button variant="danger" onClick={() => { setDeleteId(editing.id); setModal(false) }}><Trash2 size={13} /> Delete</Button> : null}<Button onClick={save}>{editing ? 'Save changes' : 'Add task'}</Button></>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Task title" className="sm:col-span-2">
            <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Complete algebra worksheet" autoFocus />
          </Field>
          <Field label="Subject">
            <Select value={draft.subjectId} onChange={(e) => setDraft({ ...draft, subjectId: e.target.value })}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={draft.type} onChange={(e) => {
              const type = e.target.value as Task['type']
              const category = categoryForTask({ type } as Task)
              setDraft({ ...draft, type, reminders: activeProfile.preferences.notifications.categories[category]?.offsets ?? draft.reminders })
            }}>
              <option value="homework">Homework</option>
              <option value="assignment">Assignment</option>
              <option value="test">Test</option>
              <option value="exam">Exam</option>
              <option value="revision">Revision</option>
            </Select>
          </Field>
          <Field label="Due date">
            <Input type="date" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[{ label: 'Today', days: 0 }, { label: 'Tomorrow', days: 1 }, { label: 'In a week', days: 7 }].map((q) => {
                const d = new Date(); d.setDate(d.getDate() + q.days)
                const key = dateKey(d)
                return <button key={q.label} type="button" className="chip" data-active={draft.dueDate === key} onClick={() => setDraft({ ...draft, dueDate: key })}>{q.label}</button>
              })}
            </div>
          </Field>
          <Field label="How important?">
            <div className="flex flex-wrap gap-1.5">
              {([[1, 'Low'], [2, 'Medium'], [3, 'High']] as const).map(([p, label]) => <button key={p} type="button" className="chip" data-active={draft.priority === p} onClick={() => setDraft({ ...draft, priority: p })}>{label}</button>)}
            </div>
          </Field>
          <MoreOptions className="sm:col-span-2" defaultOpen={Boolean(editing)} summary={`Due ${draft.dueTime} · about ${draft.estMinutes || '?'} min · ${draft.reminders.length} reminder${draft.reminders.length === 1 ? '' : 's'}${draft.recurrence !== 'none' ? ` · repeats ${draft.recurrence}` : ''} · description, pictures, fill from text`}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--primary-faint)' }}>
                <Field label="Paste task details — we’ll fill the fields" hint="Local pattern matching, not AI. Check the result before saving; you can then edit every field normally.">
                  <div className="flex gap-2">
                    <Textarea rows={2} value={quickText} onChange={(e) => setQuickText(e.target.value)} placeholder="e.g. Science test: Cells unit test tomorrow at 9am, about 60 minutes, high priority" className="!min-h-[52px]" />
                    <Button type="button" variant="secondary" onClick={smartFill} disabled={!quickText.trim()}><Wand2 size={14} /> Fill</Button>
                  </div>
                </Field>
                {quickError ? <p className="mt-1.5 text-[0.65rem]" style={{ color: 'var(--accent)' }}>{quickError}</p> : null}
              </div>
              <Field label="Due time"><Input type="time" value={draft.dueTime} onChange={(e) => setDraft({ ...draft, dueTime: e.target.value })} /></Field>
              <Field label="Start date" hint="Optional; used for planning context."><Input type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} /></Field>
              <Field label="Estimated minutes"><Input type="number" min={5} step={5} value={draft.estMinutes} onChange={(e) => setDraft({ ...draft, estMinutes: e.target.value })} /></Field>
              <Field label="Repeats" hint="Completing a recurring task creates the next occurrence automatically.">
                <Select value={draft.recurrence} onChange={(e) => setDraft({ ...draft, recurrence: e.target.value as Task['recurrence'] })}>
                  <option value="none">Does not repeat</option>
                  <option value="daily">Every day</option>
                  <option value="weekly">Every week</option>
                </Select>
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <Textarea rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="What exactly needs doing? Break it into a clear outcome." />
              </Field>
              <div className="sm:col-span-2">
                <TaskAttachments value={draft.attachments ?? []} onChange={(attachments) => setDraft({ ...draft, attachments })} />
              </div>
              <Field label="Reminders" className="sm:col-span-2" hint="Multiple reminders are supported. They automatically move if this deadline changes.">
                <div className="flex flex-wrap gap-1.5">
                  {REMINDER_OFFSETS.map((offset) => (
                    <button key={offset.minutes} type="button" className="chip" data-active={draft.reminders.includes(offset.minutes)} onClick={() => setDraft({ ...draft, reminders: draft.reminders.includes(offset.minutes) ? draft.reminders.filter((m) => m !== offset.minutes) : [...draft.reminders, offset.minutes] })}>
                      {offset.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Input type="datetime-local" className="!w-auto" aria-label="Custom reminder date and time" onChange={(e) => {
                    if (!e.target.value) return
                    const minutes = Math.max(1, Math.round((new Date(`${draft.dueDate}T${draft.dueTime}:00`).getTime() - new Date(e.target.value).getTime()) / 60000))
                    setDraft({ ...draft, reminders: [...new Set([...draft.reminders, minutes])] })
                  }} />
                  <span className="text-[0.65rem] faint">Add a custom reminder</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.reminders.sort((a, b) => a - b).map((m) => <span key={m} className="badge badge-primary">{offsetLabel(m)} <button onClick={() => setDraft({ ...draft, reminders: draft.reminders.filter((x) => x !== m) })} aria-label={`Remove ${offsetLabel(m)} reminder`}><X size={9} /></button></span>)}
                  {!draft.reminders.length ? <span className="text-[0.65rem] faint">No reminders selected.</span> : null}
                </div>
              </Field>
              {(draft.type === 'test' || draft.type === 'exam') ? (
                <>
                  <Field label="Past paper / revision resource" className="sm:col-span-2"><Input value={draft.pastPaper} onChange={(e) => setDraft({ ...draft, pastPaper: e.target.value })} placeholder="e.g. 2024 Paper 2, Q4–9 (read-only reference)" /></Field>
                  <Field label="Mark scheme / rubric" className="sm:col-span-2" hint="One item per line."><Textarea rows={2} value={draft.rubric} onChange={(e) => setDraft({ ...draft, rubric: e.target.value })} placeholder="Structured questions 60%&#10;Extended answer 40%" /></Field>
                </>
              ) : null}
            </div>
          </MoreOptions>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} onConfirm={() => { if (deleteId) deleteTask(deleteId); setDeleteId(null) }} title="Delete this task?" description="Its reminders will be cancelled and it will no longer affect your study plan. Completed-task analytics update automatically." confirmLabel="Delete task" danger />
      <TaskImportModal open={importOpen} onClose={() => setImportOpen(false)} onWriteManually={() => openNew('homework')} />
    </div>
  )
}

function defaultDraft(subjectId: string, reminders: number[], type: Task['type'] = 'homework') {
  return {
    title: '',
    description: '',
    subjectId,
    type,
    dueDate: dateKey(addDays(new Date(), type === 'exam' ? 14 : type === 'test' ? 7 : 2)),
    dueTime: type === 'test' || type === 'exam' ? '09:00' : '18:00',
    startDate: '',
    estMinutes: type === 'exam' ? '90' : type === 'test' ? '60' : '30',
    priority: (type === 'exam' || type === 'test' ? 3 : 2) as 1 | 2 | 3,
    recurrence: 'none' as Task['recurrence'],
    reminders: [...reminders].sort((a, b) => b - a),
    pastPaper: '',
    rubric: '',
    attachments: [] as TaskAttachment[],
  }
}

function QuickStat({ label, value, icon, tone, onClick }: { label: string; value: number; icon: React.ReactNode; tone?: 'warm' | 'danger'; onClick?: () => void }) {
  const color = tone === 'danger' ? 'var(--accent)' : tone === 'warm' ? 'var(--secondary)' : 'var(--primary)'
  return (
    <button onClick={onClick} className="card card-hover flex items-center gap-3 p-3.5 text-left">
      <span className="grid h-9 w-9 place-items-center rounded-[10px]" style={{ background: `color-mix(in srgb, ${color} 13%, var(--surface))`, color }}>{icon}</span>
      <div><p className="text-[0.65rem] font-bold uppercase tracking-wider faint">{label}</p><p className="text-xl font-bold numeric leading-tight">{value}</p></div>
    </button>
  )
}

function nextReminderText(tasks: Task[]) {
  const now = Date.now()
  const list = tasks.flatMap((t) => t.reminders.map((r) => ({ at: new Date(t.due).getTime() - r * 60000, title: t.title }))).filter((r) => r.at > now).sort((a, b) => a.at - b.at)
  if (!list.length) return 'none scheduled'
  return `${list[0].title} · ${relativeDay(new Date(list[0].at).toISOString())}`
}

function CalendarBoard({
  tasks, month, onMonth, selectedDate, onSelectDate, subjectFor, onEdit, onToggle, weekStart, dateFormat, timeFormat,
}: {
  tasks: Task[]
  month: Date
  onMonth: (d: Date) => void
  selectedDate: string
  onSelectDate: (d: string) => void
  subjectFor: (id: string) => { name: string; color: string } | undefined
  onEdit: (t: Task) => void
  onToggle: (id: string) => void
  weekStart: 'monday' | 'sunday'
  dateFormat: string
  timeFormat: string
}) {
  const first = new Date(month)
  const offset = weekStart === 'monday' ? (first.getDay() === 0 ? 6 : first.getDay() - 1) : first.getDay()
  const start = addDays(first, -offset)
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const labels = weekStart === 'monday' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const selectedTasks = tasks.filter((t) => dateKey(new Date(t.due)) === selectedDate)
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="card-pad lg:col-span-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="section-title">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <p className="text-[0.68rem] faint">Deadlines appear on their due date. Click a day to inspect it.</p>
          </div>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => onMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft size={14} /></Button>
            <Button size="sm" variant="ghost" onClick={() => onMonth(new Date())}>Today</Button>
            <Button size="sm" variant="ghost" onClick={() => onMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight size={14} /></Button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1">
          {labels.map((l) => <div key={l} className="pb-1 text-center text-[0.6rem] font-bold uppercase tracking-wider faint">{l}</div>)}
          {days.map((day) => {
            const key = dateKey(day)
            const dayTasks = tasks.filter((t) => dateKey(new Date(t.due)) === key)
            const inMonth = day.getMonth() === month.getMonth()
            return (
              <button key={key} onClick={() => onSelectDate(key)} className="min-h-[74px] rounded-lg border p-1.5 text-left transition-colors hover:bg-[color:var(--primary-faint)]" style={{ borderColor: selectedDate === key ? 'var(--primary)' : 'var(--border)', opacity: inMonth ? 1 : 0.35, background: key === dateKey() ? 'var(--primary-faint)' : 'var(--surface)' }}>
                <span className="text-[0.65rem] font-semibold" style={{ color: key === dateKey() ? 'var(--primary)' : undefined }}>{day.getDate()}</span>
                <div className="mt-1 space-y-0.5">
                  {dayTasks.slice(0, 2).map((t) => <div key={t.id} className="truncate rounded px-1 py-0.5 text-[0.55rem] font-medium" style={{ background: `color-mix(in srgb, ${subjectFor(t.subjectId)?.color ?? 'var(--primary)'} 14%, var(--surface))`, color: subjectFor(t.subjectId)?.color ?? 'var(--primary)' }}>{t.title}</div>)}
                  {dayTasks.length > 2 ? <p className="text-[0.55rem] faint">+{dayTasks.length - 2} more</p> : null}
                </div>
              </button>
            )
          })}
        </div>
      </Card>
      <Card className="card-pad">
        <SectionHeader title={new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} description={`${selectedTasks.length} deadline${selectedTasks.length === 1 ? '' : 's'}`} action={<Button size="sm" variant="ghost" onClick={() => onSelectDate(dateKey())}>Today</Button>} />
        <div className="mt-3 space-y-2">
          {selectedTasks.map((t) => {
            const subject = subjectFor(t.subjectId)
            return (
              <div key={t.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: subject?.color }} /><span className="text-[0.6rem] faint">{subject?.name} · {t.type}</span></div>
                <p className="mt-1 text-xs font-semibold">{t.title}</p>
                <p className="text-[0.65rem] faint">{formatDate(t.due, dateFormat, true, timeFormat)} · {minutesLabel(t.estMinutes)}</p>
                <div className="mt-2 flex gap-1.5"><Button size="sm" variant="ghost" onClick={() => onEdit(t)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => onToggle(t.id)}>{t.completed ? 'Reopen' : 'Complete'}</Button></div>
              </div>
            )
          })}
          {!selectedTasks.length ? <p className="py-8 text-center text-xs faint">No deadlines on this day. Use it for a focused revision block if you like.</p> : null}
        </div>
      </Card>
    </div>
  )
}
