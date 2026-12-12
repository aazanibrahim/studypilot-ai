import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, BarChart3, BookOpen, BrainCircuit, CalendarDays, ChevronRight, ClipboardList, Clock3, Crown,
  Flag, GraduationCap, Layers, ListChecks, Plus, Sparkles, Star, Target, Trash2
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { useApp } from '../../store/AppStore'
import type { Flashcard, Note, Task, TaskAttachment } from '../../types'
import { subjectAccuracy, subjectMastery } from '../../lib/mastery'
import { subjectGradeAverage } from '../../lib/grades'
import { addDays, dateKey, formatDate, minutesLabel, relativeDay, uid } from '../../lib/utils'
import { Avatar, Button, Card, EmptyState, Field, Input, Modal, Progress, Ring, SectionHeader, Select, SubjectIcon, Tabs, Textarea } from '../../components/ui'
import { MasteryBar, MiniCalendar, TaskRow } from '../../components/study'
import { TaskAttachments } from '../../components/TaskAttachments'

type Tab = 'overview' | 'work' | 'notes' | 'cards' | 'quizzes' | 'grades' | 'topics'

export function SubjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    activeProfile, activeStudent, activeMastery, updateSubject, addTask, toggleTask, deleteTask,
    addNote, updateNote, deleteNote, addFlashcard, updateFlashcard, deleteFlashcard, reviewFlashcard,
    addGrade, deleteGrade, setManualMastery, deleteSubject,
  } = useApp()
  const subject = activeStudent.subjects.find((s) => s.id === id)
  const [tab, setTab] = useState<Tab>('overview')
  const [noteModal, setNoteModal] = useState(false)
  const [noteDraft, setNoteDraft] = useState({ id: '', title: '', content: '' })
  const [cardModal, setCardModal] = useState(false)
  const [cardDraft, setCardDraft] = useState({ id: '', front: '', back: '', topicId: '' })
  const [reviewCard, setReviewCard] = useState<string | null>(null)
  const [gradeModal, setGradeModal] = useState(false)
  const [gradeDraft, setGradeDraft] = useState({ title: '', score: '80', max: '100' })
  const [chapterTitle, setChapterTitle] = useState('')
  const [topicDraft, setTopicDraft] = useState<{ chapterId: string; name: string } | null>(null)
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [taskDraft, setTaskDraft] = useState({ title: '', due: dateKey(addDays(new Date(), 2)), type: 'homework' as Task['type'], est: '30', attachments: [] as TaskAttachment[] })

  if (!subject) {
    return (
      <div className="py-16">
        <EmptyState icon={<BookOpen size={24} />} title="Subject not found" description="It may have been deleted, or belongs to a different demonstration profile." action={<Button onClick={() => navigate('/subjects')}>Back to subjects</Button>} />
      </div>
    )
  }

  const mastery = subjectMastery(subject, activeMastery)
  const tasks = activeStudent.tasks.filter((t) => t.subjectId === subject.id).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
  const openTasks = tasks.filter((t) => !t.completed)
  const notes = activeStudent.notes.filter((n) => n.subjectId === subject.id)
  const cards = activeStudent.flashcards.filter((c) => c.subjectId === subject.id)
  const attempts = activeStudent.attempts.filter((a) => a.subjectId === subject.id)
  const grades = activeStudent.grades.filter((g) => g.subjectId === subject.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const accuracy = subjectAccuracy(activeStudent.attempts, subject.id)
  const avg = subjectGradeAverage(activeStudent.grades, subject)
  const subjectSessions = activeStudent.sessions.filter((s) => s.subjectId === subject.id)
  const studyMinutes = subjectSessions.reduce((sum, s) => sum + s.minutes, 0)
  const weekAgo = addDays(new Date(), -6)
  const weeklySubjectMinutes = subjectSessions.filter((s) => new Date(s.date) >= weekAgo).reduce((sum, s) => sum + s.minutes, 0)
  const subjectGoalPercent = Math.min(100, Math.round((weeklySubjectMinutes / Math.max(1, subject.goalMinutes)) * 100))
  const topicStats = subject.chapters.flatMap((c) => c.topics.map((t) => ({ ...t, entry: activeMastery[t.key], chapter: c.title })))
  const assessed = topicStats.filter((t) => t.entry?.mastery !== null && t.entry?.mastery !== undefined)
  const weak = [...assessed].sort((a, b) => (a.entry?.mastery ?? 0) - (b.entry?.mastery ?? 0)).slice(0, 3)
  const dueCards = cards.filter((c) => new Date(c.due).getTime() <= Date.now())
  const reviewQueue = cards.filter((c) => new Date(c.due).getTime() <= Date.now() + 86400000)
  const currentCard = reviewCard ? cards.find((c) => c.id === reviewCard) : null
  const completedPercent = tasks.length ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100) : 0
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(new Date(), i - 6)
    const mins = subjectSessions.filter((s) => new Date(s.date).toDateString() === d.toDateString()).reduce((sum, s) => sum + s.minutes, 0)
    return { day: d.toLocaleDateString(undefined, { weekday: 'short' }), minutes: mins }
  })

  const quizPath = (topics?: string[], count = 6) => {
    const keys = topics?.length ? topics : weak.length ? weak.map((w) => w.key).slice(0, 2) : subject.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2)
    return `/quiz?subjectId=${subject.id}&topics=${keys.join(',')}&count=${Math.max(5, count)}&difficulty=${activeProfile.preferences.study.quizDifficulty}&ranked=${activeProfile.preferences.study.quizDifficulty === 'standard' ? '1' : '0'}&mode=practice`
  }

  const saveNote = () => {
    if (!noteDraft.title.trim()) return
    if (noteDraft.id) {
      const existing = notes.find((n) => n.id === noteDraft.id)
      if (existing) updateNote({ ...existing, title: noteDraft.title, content: noteDraft.content, updatedAt: new Date().toISOString() })
    } else {
      addNote({ id: uid('note'), subjectId: subject.id, title: noteDraft.title, content: noteDraft.content, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    }
    setNoteModal(false)
    setNoteDraft({ id: '', title: '', content: '' })
  }

  const saveCard = () => {
    if (!cardDraft.front.trim() || !cardDraft.back.trim()) return
    if (cardDraft.id) {
      const existing = cards.find((c) => c.id === cardDraft.id)
      if (existing) updateFlashcard({ ...existing, front: cardDraft.front, back: cardDraft.back, topicId: cardDraft.topicId || undefined })
    } else {
      addFlashcard({ id: uid('card'), subjectId: subject.id, topicId: cardDraft.topicId || undefined, front: cardDraft.front, back: cardDraft.back, due: dateKey(), interval: 0, ease: 2.5, reviews: 0, source: 'manual' })
    }
    setCardModal(false)
    setCardDraft({ id: '', front: '', back: '', topicId: '' })
  }

  const saveGrade = () => {
    const score = Number(gradeDraft.score)
    const max = Number(gradeDraft.max) || 100
    if (!gradeDraft.title.trim() || Number.isNaN(score)) return
    addGrade({ id: uid('grade'), subjectId: subject.id, title: gradeDraft.title, score, max, date: new Date().toISOString(), weight: 1 })
    setGradeModal(false)
    setGradeDraft({ title: '', score: '80', max: '100' })
  }

  const createTask = () => {
    if (!taskDraft.title.trim()) return
    const category = taskDraft.type === 'test' ? 'test' : taskDraft.type === 'exam' ? 'exam' : 'homework'
    addTask({
      id: uid('task'),
      title: taskDraft.title,
      description: '',
      subjectId: subject.id,
      type: taskDraft.type,
      due: new Date(`${taskDraft.due}T18:00:00`).toISOString(),
      estMinutes: Number(taskDraft.est) || 30,
      priority: taskDraft.type === 'test' || taskDraft.type === 'exam' ? 3 : 2,
      recurrence: 'none',
      completed: false,
      createdAt: new Date().toISOString(),
      reminders: activeProfile.preferences.notifications.categories[category]?.offsets ?? [60],
      attachments: taskDraft.attachments,
    })
    setTaskModalOpen(false)
    setTaskDraft({ title: '', due: dateKey(addDays(new Date(), 2)), type: 'homework', est: '30', attachments: [] })
  }

  const addChapter = () => {
    if (!chapterTitle.trim()) return
    updateSubject({ ...subject, chapters: [...subject.chapters, { id: uid('ch'), title: chapterTitle, topics: [] }] })
    setChapterTitle('')
  }

  const addTopic = () => {
    if (!topicDraft?.name.trim()) return
    updateSubject({
      ...subject,
      chapters: subject.chapters.map((c) => c.id === topicDraft.chapterId ? { ...c, topics: [...c.topics, { id: uid('tp'), name: topicDraft.name, key: `${subject.key}_custom_${Date.now().toString(36)}`, difficulty: 2 }] } : c),
    })
    setTopicDraft(null)
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center gap-2 text-[0.7rem] faint">
        <Link to="/subjects" className="flex items-center gap-1 hover:text-[color:var(--text)]"><ArrowLeft size={13} /> Subjects</Link>
        <ChevronRight size={11} /> <span>{subject.name}</span>
      </div>

      <Card className="overflow-hidden border-0">
        <div className="h-1.5" style={{ background: subject.color }} />
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 md:p-6" style={{ background: `linear-gradient(120deg, color-mix(in srgb, ${subject.color} 9%, var(--surface)), var(--surface) 60%)` }}>
          <div className="flex items-start gap-4 min-w-0">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-[16px]" style={{ background: `color-mix(in srgb, ${subject.color} 18%, var(--surface))`, color: subject.color }}>
              <SubjectIcon icon={subject.icon} size={26} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="display-title text-2xl md:text-3xl">{subject.name}</h1>
                <span className="badge">Difficulty {subject.difficulty}/3</span>
              </div>
              <p className="mt-1 text-xs faint">
                {subject.chapters.length} units · {topicStats.length} topics · {minutesLabel(subject.goalMinutes)} weekly goal · teacher-linked content
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Link to={`/subjects`} className="chip"><BookOpen size={10} /> All subjects</Link>
                <button className="chip" onClick={() => setTaskModalOpen(true)}><Plus size={10} /> Add task</button>
                <Link className="chip" to={`/learn?tab=notes&subject=${subject.id}`}><BookOpen size={10} /> Notes</Link>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Ring value={mastery.value ?? 0} size={78} stroke={7} color={subject.color}>
              <div className="text-center">
                <p className="text-base font-bold numeric leading-none">{mastery.value !== null ? `${mastery.value}%` : '—'}</p>
                <p className="text-[0.52rem] faint">mastery</p>
              </div>
            </Ring>
            <div className="hidden sm:block text-[0.68rem] space-y-1">
              <p><span className="faint">Grade avg</span> <strong>{avg !== null ? `${Math.round(avg)}%` : '—'}</strong></p>
              <p><span className="faint">Quiz accuracy</span> <strong>{accuracy !== null ? `${accuracy}%` : '—'}</strong></p>
              <p><span className="faint">Study time</span> <strong>{minutesLabel(studyMinutes)}</strong></p>
            </div>
          </div>
        </div>
      </Card>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'work', label: 'Work', count: openTasks.length },
          { id: 'topics', label: 'Topics', count: topicStats.length },
          { id: 'notes', label: 'Notes', count: notes.length },
          { id: 'cards', label: 'Flashcards', count: cards.length },
          { id: 'quizzes', label: 'Quizzes', count: attempts.length },
          { id: 'grades', label: 'Grades', count: grades.length },
        ]}
      />

      {tab === 'overview' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Subject dashboard" description="Everything connected to this subject, at a glance." icon={<BarChart3 size={16} />} />
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatBox label="Open work" value={`${openTasks.length}`} sub={`${completedPercent}% completed`} />
                <StatBox label="Quiz accuracy" value={accuracy !== null ? `${accuracy}%` : '—'} sub={`${attempts.length} attempts`} />
                <StatBox label="Grade average" value={avg !== null ? `${Math.round(avg)}%` : '—'} sub={`${grades.length} recorded`} />
                <StatBox label="Study time" value={minutesLabel(studyMinutes)} sub={`${subjectSessions.length} sessions`} />
              </div>
              <div className="mt-5">
                <div className="flex items-center justify-between text-[0.68rem]">
                  <p className="font-bold uppercase tracking-wider faint">Weekly subject goal</p>
                  <p className="faint">{minutesLabel(weeklySubjectMinutes)} / {minutesLabel(subject.goalMinutes)} · {subjectGoalPercent}%</p>
                </div>
                <Progress value={subjectGoalPercent} color={subject.color} className="mt-1.5" />
                <p className="mt-1 text-[0.62rem] faint">This goal is set on the subject and updated from your recorded study sessions.</p>
              </div>
              <div className="mt-5">
                <p className="text-[0.68rem] font-bold uppercase tracking-wider faint mb-2">Last 7 days</p>
                <div className="h-[120px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 0, right: 0, left: -22, bottom: 0 }}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: 'var(--primary-faint)' }} formatter={(v: number) => [`${v} min`, 'Study']} />
                      <Bar dataKey="minutes" fill={subject.color} radius={[4, 4, 0, 0]} maxBarSize={26} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="card-pad">
                <SectionHeader title="Focus topics" description="Evidence-backed" icon={<Target size={15} />} />
                {weak.length ? (
                  <div className="mt-3 space-y-3">
                    {weak.map((w) => (
                      <button key={w.key} className="w-full text-left" onClick={() => navigate(quizPath([w.key], 5))}>
                        <MasteryBar name={w.name} mastery={w.entry?.mastery ?? null} evidence={w.entry?.evidenceCount} color={subject.color} compact />
                        <p className="mt-1 text-[0.62rem] faint">Practise this topic →</p>
                      </button>
                    ))}
                  </div>
                ) : <EmptyState icon={<Target size={20} />} title="No evidence yet" description="Answer at least three questions to generate a mastery estimate." action={<Button size="sm" onClick={() => navigate(quizPath(undefined, 5))}>Baseline quiz</Button>} />}
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Calendar" description="Subject deadlines" icon={<CalendarDays size={15} />} />
                <div className="mt-3"><MiniCalendar tasks={tasks} sessions={subjectSessions} weekStart={activeProfile.preferences.study.weekStart} compact /></div>
              </Card>
            </div>

            <Card className="card-pad">
              <SectionHeader title="AI recommendation" description="Offline evidence engine · explainable" icon={<Sparkles size={15} />} />
              <div className="mt-3 rounded-xl border p-3.5" style={{ background: 'var(--primary-faint)', borderColor: 'color-mix(in srgb, var(--primary) 18%, var(--border))' }}>
                <p className="text-sm font-semibold">{weak[0] ? `Prioritise ${weak[0].name}` : `Build a baseline in ${subject.name}`}</p>
                <p className="mt-1 text-xs muted leading-relaxed">
                  {weak[0]
                    ? `${weak[0].name} has ${weak[0].entry?.mastery}% mastery from ${weak[0].entry?.evidenceCount} answers${weak[0].entry?.trend ? ` and is ${weak[0].entry.trend > 0 ? 'improving' : 'slipping'}` : ''}. A short retrieval quiz is more useful than rereading notes. Your plan gives this topic more time because it is low-mastery and relevant to upcoming work.`
                    : `There is not enough evidence to identify a weak topic. A 5-question baseline quiz will give the adaptive engine real data instead of guessing.`}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={() => navigate(quizPath())}><BrainCircuit size={13} /> Personalised quiz</Button>
                  <Button size="sm" variant="ghost" onClick={() => setTab('topics')}>See all topics</Button>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Next up" description={`${openTasks.length} open`} />
              {openTasks.length ? openTasks.slice(0, 5).map((t) => <TaskRow key={t.id} task={t} subject={subject} onToggle={toggleTask} compact format={activeProfile.preferences.study.dateFormat} />) : <EmptyState icon={<ListChecks size={20} />} title="Work is clear" description="Add a homework, test or revision task." action={<Button size="sm" variant="secondary" onClick={() => setTaskModalOpen(true)}><Plus size={12} /> Add task</Button>} />}
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Flashcards due" description={`${dueCards.length} due today`} action={<button className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }} onClick={() => setTab('cards')}>Review</button>} />
              <div className="mt-3 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Layers size={18} /></div>
                <div className="text-xs"><p className="font-semibold">{reviewQueue.length} cards in the next 24 hours</p><p className="faint mt-0.5">Spaced repetition keeps this subject warm.</p></div>
              </div>
              <Button size="sm" className="mt-3 w-full" variant="secondary" onClick={() => { if (reviewQueue[0]) setReviewCard(reviewQueue[0].id) }} disabled={!reviewQueue.length}><Star size={13} /> {reviewQueue.length ? 'Start review' : 'No cards due'}</Button>
            </Card>
            <Card className="card-pad">
              <p className="eyebrow">Subject actions</p>
              <div className="mt-2 space-y-1.5">
                <button className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs hover:bg-[color:var(--primary-faint)]" onClick={() => setTaskModalOpen(true)}><span className="flex items-center gap-2"><Plus size={13} /> Add work</span><ChevronRight size={12} className="faint" /></button>
                <button className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs hover:bg-[color:var(--primary-faint)]" onClick={() => setTab('notes')}><span className="flex items-center gap-2"><BookOpen size={13} /> Open notes</span><ChevronRight size={12} className="faint" /></button>
                <button className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs hover:bg-[color:var(--primary-faint)]" onClick={() => setTab('grades')}><span className="flex items-center gap-2"><GraduationCap size={13} /> Record a grade</span><ChevronRight size={12} className="faint" /></button>
                <button className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs hover:bg-[color:var(--primary-faint)]" onClick={() => navigate('/focus')}><span className="flex items-center gap-2"><Clock3 size={13} /> Start a focus session</span><ChevronRight size={12} className="faint" /></button>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'work' ? (
        <Card className="card-pad">
          <SectionHeader title="Homework, tests & exams" description={`${tasks.length} items for ${subject.name}`} action={<Button size="sm" onClick={() => setTaskModalOpen(true)}><Plus size={13} /> Add task</Button>} />
          {tasks.length ? <div className="mt-2">{tasks.map((t) => <TaskRow key={t.id} task={t} subject={subject} onToggle={toggleTask} format={activeProfile.preferences.study.dateFormat} />)}</div> : <EmptyState icon={<ClipboardList size={22} />} title="No work here yet" action={<Button size="sm" onClick={() => setTaskModalOpen(true)}>Add the first task</Button>} />}
        </Card>
      ) : null}

      {tab === 'topics' ? (
        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="Topic mastery" description="Scores come from real answers, weighted by recency and difficulty. You can overwrite a score you disagree with." icon={<Target size={16} />} />
            <div className="mt-4 space-y-5">
              {subject.chapters.map((chapter) => (
                <div key={chapter.id}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[0.72rem] font-bold uppercase tracking-wider faint">{chapter.title}</p>
                    <button className="text-[0.65rem] font-semibold" style={{ color: 'var(--primary)' }} onClick={() => setTopicDraft({ chapterId: chapter.id, name: '' })}><Plus size={11} className="inline" /> topic</button>
                  </div>
                  <div className="space-y-2.5">
                    {chapter.topics.map((topic) => {
                      const entry = activeMastery[topic.key]
                      const custom = topic.key.includes('_custom_')
                      return (
                        <div key={topic.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <MasteryBar name={topic.name} mastery={entry?.mastery ?? null} evidence={entry?.evidenceCount} color={subject.color} trend={entry?.trend} />
                            <div className="flex gap-1">
                              <Button size="sm" variant="ghost" disabled={custom} title={custom ? 'Custom topics do not have verified question-bank coverage yet.' : undefined} onClick={() => { if (!custom) navigate(quizPath([topic.key], 5)) }}>{custom ? 'Custom topic' : 'Practise'}</Button>
                              {entry?.mastery !== null && entry?.mastery !== undefined ? <Button size="sm" variant="ghost" onClick={() => setManualMastery(topic.key, 85)} title="Override with your own confidence">I know this</Button> : null}
                              {entry?.source === 'manual' ? <Button size="sm" variant="ghost" onClick={() => setManualMastery(topic.key, null)}>Reset</Button> : null}
                            </div>
                          </div>
                          <p className="mt-1 text-[0.62rem] faint">{entry?.lastPractised ? `Last practised ${relativeDay(entry.lastPractised)}` : 'No practice evidence yet'}{entry?.source === 'manual' ? ' · manually adjusted' : ''}</p>
                        </div>
                      )
                    })}
                    {!chapter.topics.length ? <p className="text-xs faint">No topics yet.</p> : null}
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Add a chapter" description="Organise topics into your own units." />
            <div className="mt-3 flex gap-2">
              <Input value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} placeholder="e.g. Unit 3: Problem solving" />
              <Button onClick={addChapter} disabled={!chapterTitle.trim()}><Plus size={14} /> Add</Button>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'notes' ? (
        <Card className="card-pad">
          <SectionHeader title="Study notes" description={`${notes.length} notes · linked to ${subject.name}`} action={<Button size="sm" onClick={() => { setNoteDraft({ id: '', title: '', content: '' }); setNoteModal(true) }}><Plus size={13} /> New note</Button>} />
          {notes.length ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {notes.map((note) => (
                <div key={note.id} className="rounded-xl border p-3.5" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{note.title}</p>
                    <div className="flex gap-0.5">
                      <button className="icon-btn !h-6 !w-6" onClick={() => { setNoteDraft({ id: note.id, title: note.title, content: note.content }); setNoteModal(true) }} aria-label="Edit note"><Sparkles size={11} /></button>
                      <button className="icon-btn !h-6 !w-6" onClick={() => deleteNote(note.id)} aria-label="Delete note"><Trash2 size={11} /></button>
                    </div>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[0.72rem] muted leading-relaxed line-clamp-4">{note.content}</p>
                  <p className="mt-2 text-[0.6rem] faint">Updated {relativeDay(note.updatedAt)}</p>
                </div>
              ))}
            </div>
          ) : <EmptyState icon={<BookOpen size={22} />} title="Your subject notebook is empty" description="Write a note, or use the AI generator in My Learning to create study material and review it before saving." action={<Button size="sm" onClick={() => navigate(`/learn?tab=notes&subject=${subject.id}`)}>Open notebook tools</Button>} />}
        </Card>
      ) : null}

      {tab === 'cards' ? (
        <Card className="card-pad">
          <SectionHeader title="Flashcards" description={`${cards.length} cards · ${dueCards.length} due`} action={<Button size="sm" onClick={() => { setCardDraft({ id: '', front: '', back: '', topicId: '' }); setCardModal(true) }}><Plus size={13} /> Add card</Button>} />
          {cards.length ? (
            <div className="mt-4 grid gap-2.5 md:grid-cols-2">
              {cards.map((card) => (
                <div key={card.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex justify-between gap-2">
                    <p className="text-xs font-semibold leading-snug">{card.front}</p>
                    <div className="flex gap-0.5">
                      <button className="icon-btn !h-6 !w-6" onClick={() => { setCardDraft({ id: card.id, front: card.front, back: card.back, topicId: card.topicId ?? '' }); setCardModal(true) }} aria-label="Edit flashcard"><Sparkles size={11} /></button>
                      <button className="icon-btn !h-6 !w-6" onClick={() => deleteFlashcard(card.id)} aria-label="Delete flashcard"><Trash2 size={11} /></button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[0.72rem] muted leading-relaxed">{card.back}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[0.6rem] faint">Due {relativeDay(card.due)} · {card.reviews} reviews</span>
                    <Button size="sm" variant="ghost" onClick={() => setReviewCard(card.id)}>Review</Button>
                  </div>
                </div>
              ))}
            </div>
          ) : <EmptyState icon={<Layers size={22} />} title="No flashcards yet" description="Generate cards from a note, or make them yourself." action={<Button size="sm" onClick={() => setCardModal(true)}>Add a card</Button>} />}
        </Card>
      ) : null}

      {tab === 'quizzes' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Quiz history" description={`${attempts.length} attempts · ${accuracy !== null ? `${accuracy}% average accuracy` : 'No data yet'}`} action={<Button size="sm" onClick={() => navigate(quizPath())}><BrainCircuit size={13} /> Start quiz</Button>} />
            {attempts.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="table-base">
                  <thead><tr><th>Quiz</th><th>Score</th><th>Mode</th><th>When</th></tr></thead>
                  <tbody>
                    {attempts.slice(0, 15).map((a) => (
                      <tr key={a.id}>
                        <td className="font-medium">{a.title}</td>
                        <td><span className="badge" style={{ color: a.accuracy >= 80 ? 'var(--primary)' : a.accuracy >= 60 ? 'var(--secondary)' : 'var(--accent)' }}>{a.accuracy}%</span></td>
                        <td className="faint capitalize">{a.mode}</td>
                        <td className="faint">{relativeDay(a.completedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState icon={<BrainCircuit size={22} />} title="No quiz evidence yet" description="Take a short quiz and this space will update with real accuracy, mastery and recommendations." action={<Button size="sm" onClick={() => navigate(quizPath())}>Start a quiz</Button>} />}
          </Card>
          <Card className="card-pad">
            <SectionHeader title="What to revise" description="From your latest evidence" icon={<Sparkles size={15} />} />
            <div className="mt-3 space-y-2.5">
              {weak.length ? weak.map((w, i) => (
                <div key={w.key} className="flex items-center gap-2 text-xs">
                  <span className="badge badge-primary">{i + 1}</span>
                  <span className="flex-1">{w.name}</span>
                  <span className="faint">{w.entry?.mastery}%</span>
                </div>
              )) : <p className="text-xs faint">Not enough evidence to rank topics yet.</p>}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'grades' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Recorded grades" description={avg !== null ? `${Math.round(avg)}% weighted average` : 'No grades yet'} action={<Button size="sm" onClick={() => setGradeModal(true)}><Plus size={13} /> Add grade</Button>} />
            {grades.length ? (
              <div className="mt-3">
                {grades.map((g) => (
                  <div key={g.id} className="flex items-center gap-3 border-b py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Crown size={14} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold">{g.title}</p>
                      <p className="text-[0.63rem] faint">{formatDate(g.date, activeProfile.preferences.study.dateFormat)} · weight {g.weight ?? 1}</p>
                    </div>
                    <span className="text-sm font-bold numeric">{Math.round((g.score / g.max) * 100)}%</span>
                    <button className="icon-btn !h-7 !w-7" onClick={() => deleteGrade(g.id)} aria-label="Delete grade"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
            ) : <EmptyState icon={<GraduationCap size={22} />} title="No grades recorded" description="Add marks to unlock the grade tracker and future-grade estimate." action={<Button size="sm" onClick={() => setGradeModal(true)}>Add grade</Button>} />}
          </Card>
          <Card className="card-pad">
            <SectionHeader title="How grades are used" description="Transparent by design" icon={<Flag size={15} />} />
            <p className="mt-3 text-[0.72rem] muted leading-relaxed">Grade entries only feed the grade tracker and weighted trend estimate. Mastery is calculated separately from quiz answers, so one strong project cannot hide a weak topic. Predictions are labelled as estimates, never guarantees.</p>
            <Link to="/progress" className="btn btn-secondary btn-sm mt-3 w-full">Open progress analytics</Link>
          </Card>
        </div>
      ) : null}

      <Modal open={noteModal} onClose={() => setNoteModal(false)} title={noteDraft.id ? 'Edit note' : 'New study note'} description={`Saved to ${subject.name}.`} footer={<><Button variant="ghost" onClick={() => setNoteModal(false)}>Cancel</Button><Button onClick={saveNote}>Save note</Button></>}>
        <Field label="Title"><Input value={noteDraft.title} onChange={(e) => setNoteDraft({ ...noteDraft, title: e.target.value })} placeholder="e.g. Solving two-step equations" /></Field>
        <Field label="Notes" className="mt-3"><Textarea rows={10} value={noteDraft.content} onChange={(e) => setNoteDraft({ ...noteDraft, content: e.target.value })} placeholder="Write or paste your study material here…" /></Field>
        <p className="mt-2 text-[0.68rem] faint">You can paste this content into My Learning → Generate to create reviewed flashcards and a quiz draft.</p>
      </Modal>

      <Modal open={cardModal} onClose={() => setCardModal(false)} title={cardDraft.id ? 'Edit flashcard' : 'Add flashcard'} footer={<><Button variant="ghost" onClick={() => setCardModal(false)}>Cancel</Button><Button onClick={saveCard}>Save card</Button></>}>
        <Field label="Front / question"><Textarea rows={3} value={cardDraft.front} onChange={(e) => setCardDraft({ ...cardDraft, front: e.target.value })} placeholder="What does the nucleus do?" /></Field>
        <Field label="Back / answer" className="mt-3"><Textarea rows={4} value={cardDraft.back} onChange={(e) => setCardDraft({ ...cardDraft, back: e.target.value })} placeholder="Stores DNA and controls the cell." /></Field>
        <Field label="Topic (optional)" className="mt-3">
          <Select value={cardDraft.topicId} onChange={(e) => setCardDraft({ ...cardDraft, topicId: e.target.value })}>
            <option value="">No specific topic</option>
            {topicStats.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
      </Modal>

      <Modal open={Boolean(currentCard)} onClose={() => setReviewCard(null)} title="Flashcard review" description="Rate honestly — the schedule adapts around your real memory, not a fixed calendar." size="sm" footer={currentCard ? <Button variant="ghost" onClick={() => { reviewFlashcard(currentCard.id, 'again'); setReviewCard(null) }}>Close</Button> : undefined}>
        {currentCard ? <FlashcardReview card={currentCard} onRate={(q) => { reviewFlashcard(currentCard.id, q); setReviewCard(null) }} /> : null}
      </Modal>

      <Modal open={gradeModal} onClose={() => setGradeModal(false)} title="Add a grade" description="This feeds the grade tracker and weighted future-grade estimate." footer={<><Button variant="ghost" onClick={() => setGradeModal(false)}>Cancel</Button><Button onClick={saveGrade}>Save grade</Button></>}>
        <Field label="Assessment name"><Input value={gradeDraft.title} onChange={(e) => setGradeDraft({ ...gradeDraft, title: e.target.value })} placeholder="e.g. Unit 2 test" /></Field>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Score"><Input type="number" value={gradeDraft.score} onChange={(e) => setGradeDraft({ ...gradeDraft, score: e.target.value })} /></Field>
          <Field label="Out of"><Input type="number" value={gradeDraft.max} onChange={(e) => setGradeDraft({ ...gradeDraft, max: e.target.value })} /></Field>
        </div>
        <div className="mt-3"><Field label="Subject"><Input value={subject.name} disabled /></Field></div>
      </Modal>

      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Add subject work" footer={<><Button variant="ghost" onClick={() => setTaskModalOpen(false)}>Cancel</Button><Button onClick={createTask}>Add task</Button></>}>
        <Field label="Title"><Input value={taskDraft.title} onChange={(e) => setTaskDraft({ ...taskDraft, title: e.target.value })} placeholder="e.g. Complete problem set" /></Field>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Type"><Select value={taskDraft.type} onChange={(e) => setTaskDraft({ ...taskDraft, type: e.target.value as Task['type'] })}><option value="homework">Homework</option><option value="assignment">Assignment</option><option value="test">Test</option><option value="exam">Exam</option><option value="revision">Revision</option></Select></Field>
          <Field label="Due date"><Input type="date" value={taskDraft.due} onChange={(e) => setTaskDraft({ ...taskDraft, due: e.target.value })} /></Field>
          <Field label="Estimated minutes"><Input type="number" value={taskDraft.est} onChange={(e) => setTaskDraft({ ...taskDraft, est: e.target.value })} /></Field>
        </div>
        <div className="mt-3">
          <TaskAttachments value={taskDraft.attachments} onChange={(attachments) => setTaskDraft({ ...taskDraft, attachments })} />
        </div>
        <p className="mt-3 text-[0.68rem] faint">Reminders are applied from your notification preferences. Edit or add more reminders from My Work.</p>
      </Modal>

      <Modal open={Boolean(topicDraft)} onClose={() => setTopicDraft(null)} title="Add a custom topic" description="Custom topics won't have verified question-bank coverage, but they can still be tracked." footer={<><Button variant="ghost" onClick={() => setTopicDraft(null)}>Cancel</Button><Button onClick={addTopic}>Add topic</Button></>}>
        <Field label="Topic name"><Input value={topicDraft?.name ?? ''} onChange={(e) => setTopicDraft(topicDraft ? { ...topicDraft, name: e.target.value } : null)} placeholder="e.g. Simultaneous equations" autoFocus /></Field>
      </Modal>
    </div>
  )
}

function StatBox({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
      <p className="text-[0.62rem] font-bold uppercase tracking-wider faint">{label}</p>
      <p className="mt-1 display-title text-xl">{value}</p>
      <p className="mt-0.5 text-[0.62rem] faint">{sub}</p>
    </div>
  )
}

function FlashcardReview({ card, onRate }: { card: Flashcard; onRate: (q: 'again' | 'hard' | 'good' | 'easy') => void }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <div>
      <button onClick={() => setFlipped((v) => !v)} className="w-full rounded-2xl border p-6 text-center min-h-[170px] transition-colors" style={{ borderColor: 'var(--border)', background: flipped ? 'var(--primary-faint)' : 'var(--surface)' }}>
        <p className="text-[0.62rem] font-bold uppercase tracking-wider faint mb-3">{flipped ? 'Answer' : 'Question'}</p>
        <p className="text-base font-medium leading-relaxed">{flipped ? card.back : card.front}</p>
        {!flipped ? <p className="mt-4 text-[0.65rem] faint">Tap to reveal</p> : null}
      </button>
      {flipped ? (
        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {[
            { q: 'again' as const, label: 'Again', color: 'var(--accent)' },
            { q: 'hard' as const, label: 'Hard', color: 'var(--secondary)' },
            { q: 'good' as const, label: 'Good', color: 'var(--primary)' },
            { q: 'easy' as const, label: 'Easy', color: '#2f9e6e' },
          ].map((b) => <button key={b.q} onClick={() => onRate(b.q)} className="rounded-lg border py-2 text-[0.7rem] font-semibold" style={{ borderColor: b.color, color: b.color }}>{b.label}</button>)}
        </div>
      ) : null}
      <p className="mt-3 text-[0.62rem] faint">Next review: {card.interval === 0 ? 'tomorrow' : `${card.interval} days after rating`} · {card.reviews} previous reviews</p>
    </div>
  )
}
