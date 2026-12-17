import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, BookOpen, BrainCircuit, Check, CheckCircle2, ChevronRight, Clock3,
  Eye, FileText, Layers, Plus, RefreshCw, Sparkles, Target, Trash2, Wand2, X
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { useApp } from '../../store/AppStore'
import type { Flashcard, Note, QuestionType, QuizQuestion } from '../../types'
import { generateFlashcards, generateQuizDraft, summariseText } from '../../lib/ai'
import { buildQuiz } from '../../data/questions'
import { weakTopics } from '../../lib/mastery'
import { dateKey, minutesLabel, relativeDay, uid } from '../../lib/utils'
import { quizTimeLimit } from '../../lib/quiz'
import { Alert, Button, Card, EmptyState, Field, Input, Modal, MoreOptions, Progress, SectionHeader, Select, Slider, Tabs, Textarea } from '../../components/ui'
import { SyllabusPhoto } from '../../components/SyllabusPhoto'
import { matchSyllabusTopics } from '../../lib/syllabus'
import { emitSound } from '../../lib/sfx'

type Tab = 'notes' | 'cards' | 'quiz' | 'generate' | 'history'

interface GeneratedBundle {
  title: string
  summary: string
  cards: { front: string; back: string; selected: boolean }[]
  questions: { prompt: string; options: string[]; answer: string; explanation: string }[]
  reviewed: boolean
  subjectId: string
}

export function LearningPage() {
  const {
    activeProfile, activeStudent, activeMastery, addNote, updateNote, deleteNote, addFlashcard,
    updateFlashcard, deleteFlashcard, reviewFlashcard, features,
  } = useApp()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) || 'notes')
  const [subjectFilter, setSubjectFilter] = useState(params.get('subject') ?? 'all')
  const [search, setSearch] = useState('')
  const [noteModal, setNoteModal] = useState(false)
  const [noteDraft, setNoteDraft] = useState({ id: '', title: '', content: '', subjectId: activeStudent.subjects[0]?.id ?? '', chapterId: '' })
  const [cardModal, setCardModal] = useState(false)
  const [cardDraft, setCardDraft] = useState({ id: '', front: '', back: '', subjectId: activeStudent.subjects[0]?.id ?? '', topicId: '' })
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [genText, setGenText] = useState('')
  const [genTitle, setGenTitle] = useState('My generated study set')
  const [genSubject, setGenSubject] = useState(activeStudent.subjects[0]?.id ?? '')
  const [generated, setGenerated] = useState<GeneratedBundle | null>(null)
  const [generatedNote, setGeneratedNote] = useState('')
  const [genCards, setGenCards] = useState(6)
  const [genQuestions, setGenQuestions] = useState(5)
  const [genSummary, setGenSummary] = useState(5)
  const [syllabusNote, setSyllabusNote] = useState<{ ok: boolean; text: string; source: string } | null>(null)

  const [quizSubject, setQuizSubject] = useState(activeStudent.subjects[0]?.id ?? '')
  const [quizTopics, setQuizTopics] = useState<string[]>(() => {
    const first = activeStudent.subjects[0]
    if (!first) return []
    const weak = weakTopics(activeMastery, 5).filter((w) => w.subjectId === first.id).slice(0, 2).map((w) => w.topicKey)
    return weak.length ? weak : first.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2)
  })
  const [quizDifficulty, setQuizDifficulty] = useState(activeProfile.preferences.study.quizDifficulty)
  const [quizCount, setQuizCount] = useState(Math.max(5, activeProfile.preferences.study.quizQuestions))
  const [quizTypes, setQuizTypes] = useState<QuestionType[]>(activeProfile.preferences.ai.questionTypes)
  const [quizTimed, setQuizTimed] = useState(activeProfile.preferences.study.quizTimed)

  useEffect(() => {
    const nextTab = params.get('tab') as Tab | null
    if (nextTab) setTab(nextTab)
    const subject = params.get('subject')
    if (subject) {
      setSubjectFilter(subject)
      // "Make a quiz" from a finished task opens the quiz builder on that task's subject.
      if (nextTab === 'quiz' && activeStudent.subjects.some((s) => s.id === subject)) selectQuizSubject(subject)
    }
  }, [params])

  const notes = useMemo(() => activeStudent.notes.filter((n) => {
    if (subjectFilter !== 'all' && n.subjectId !== subjectFilter) return false
    if (search && !`${n.title} ${n.content}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  }), [activeStudent.notes, subjectFilter, search])
  const cards = activeStudent.flashcards.filter((c) => subjectFilter === 'all' || c.subjectId === subjectFilter)
  const dueCards = activeStudent.flashcards.filter((c) => new Date(c.due).getTime() <= Date.now())
  const currentCard = reviewId ? activeStudent.flashcards.find((c) => c.id === reviewId) : null
  const currentSubject = activeStudent.subjects.find((s) => s.id === quizSubject)
  const weak = weakTopics(activeMastery, 6)
  const attempts = activeStudent.attempts

  const changeTab = (next: Tab) => {
    setTab(next)
    const p = new URLSearchParams(params)
    p.set('tab', next)
    setParams(p, { replace: true })
  }

  const selectQuizSubject = (id: string) => {
    setQuizSubject(id)
    const subject = activeStudent.subjects.find((s) => s.id === id)
    if (!subject) return setQuizTopics([])
    const subjectWeak = weak.filter((w) => w.subjectId === id).slice(0, 2).map((w) => w.topicKey)
    setQuizTopics(subjectWeak.length ? subjectWeak : subject.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2))
  }

  // Picks quiz topics that the syllabus text mentions: this subject first, otherwise another subject that matches.
  const applySyllabusToQuiz = (text: string) => {
    const topicsOf = (subjectId: string) => (activeStudent.subjects.find((s) => s.id === subjectId)?.chapters ?? []).flatMap((c) => c.topics.map((t) => ({ key: t.key, name: t.name })))
    const names = (subjectId: string, keys: string[]) => topicsOf(subjectId).filter((t) => keys.includes(t.key)).map((t) => t.name).join(', ')
    let subjectId = quizSubject
    let keys = matchSyllabusTopics(text, topicsOf(subjectId))
    if (!keys.length) {
      const other = activeStudent.subjects.find((s) => s.id !== quizSubject && matchSyllabusTopics(text, topicsOf(s.id)).length)
      if (other) { subjectId = other.id; keys = matchSyllabusTopics(text, topicsOf(other.id)) }
    }
    if (!keys.length) {
      setSyllabusNote({ ok: false, text: 'None of the quiz-bank topics were found in this syllabus text. Pick topics yourself, or', source: text })
      return
    }
    if (subjectId !== quizSubject) setQuizSubject(subjectId)
    setQuizTopics(keys)
    const subjectName = activeStudent.subjects.find((s) => s.id === subjectId)?.name ?? ''
    setSyllabusNote({ ok: true, text: `Picked from your syllabus${subjectId !== quizSubject ? ` (switched to ${subjectName})` : ''}: ${names(subjectId, keys)}.`, source: text })
  }

  const openNote = (note?: Note) => {
    setNoteDraft(note ? { id: note.id, title: note.title, content: note.content, subjectId: note.subjectId, chapterId: note.chapterId ?? '' } : { id: '', title: '', content: '', subjectId: activeStudent.subjects[0]?.id ?? '', chapterId: '' })
    setNoteModal(true)
  }

  const saveNote = () => {
    if (!noteDraft.title.trim()) return
    if (noteDraft.id) {
      const existing = activeStudent.notes.find((n) => n.id === noteDraft.id)
      if (existing) updateNote({ ...existing, title: noteDraft.title, content: noteDraft.content, subjectId: noteDraft.subjectId, chapterId: noteDraft.chapterId || undefined, updatedAt: new Date().toISOString() })
    } else {
      addNote({ id: uid('note'), title: noteDraft.title, content: noteDraft.content, subjectId: noteDraft.subjectId, chapterId: noteDraft.chapterId || undefined, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    }
    setNoteModal(false)
  }

  const openCard = (card?: Flashcard) => {
    setCardDraft(card ? { id: card.id, front: card.front, back: card.back, subjectId: card.subjectId, topicId: card.topicId ?? '' } : { id: '', front: '', back: '', subjectId: activeStudent.subjects[0]?.id ?? '', topicId: '' })
    setCardModal(true)
  }

  const saveCard = () => {
    if (!cardDraft.front.trim() || !cardDraft.back.trim()) return
    if (cardDraft.id) {
      const existing = activeStudent.flashcards.find((c) => c.id === cardDraft.id)
      if (existing) updateFlashcard({ ...existing, front: cardDraft.front, back: cardDraft.back, subjectId: cardDraft.subjectId, topicId: cardDraft.topicId || undefined })
    } else {
      addFlashcard({ id: uid('card'), subjectId: cardDraft.subjectId, topicId: cardDraft.topicId || undefined, front: cardDraft.front, back: cardDraft.back, due: dateKey(), interval: 0, ease: 2.5, reviews: 0, source: 'manual' })
    }
    setCardModal(false)
  }

  const generate = () => {
    if (genText.trim().length < 40) return
    const summary = summariseText(genText, genSummary)
    const flashcardDraft = generateFlashcards(genText, genTitle, genCards)
    const quizDraft = generateQuizDraft(genText, genTitle, genQuestions)
    setGenerated({
      title: genTitle,
      summary,
      cards: flashcardDraft.map((c) => ({ ...c, selected: true })),
      questions: quizDraft.questions,
      reviewed: false,
      subjectId: genSubject,
    })
    setGeneratedNote('')
  }

  const summariseNote = (note: Note) => {
    setGenTitle(`${note.title} — summary`)
    setGenText(note.content)
    setGenSubject(note.subjectId)
    const summary = summariseText(note.content, 4)
    const cards = generateFlashcards(note.content, note.title, 4)
    const draft = generateQuizDraft(note.content, note.title, 4)
    setGenerated({ title: note.title, summary, cards: cards.map((c) => ({ ...c, selected: true })), questions: draft.questions, reviewed: false, subjectId: note.subjectId })
    changeTab('generate')
  }

  const saveGenerated = () => {
    if (!generated || !generated.reviewed) return
    const selected = generated.cards.filter((c) => c.selected)
    for (const card of selected) {
      addFlashcard({ id: uid('card'), subjectId: generated.subjectId, front: card.front, back: card.back, due: dateKey(), interval: 0, ease: 2.5, reviews: 0, source: 'offline-ai' })
    }
    addNote({
      id: uid('note'),
      subjectId: generated.subjectId,
      title: `${generated.title} (reviewed summary)`,
      content: `${generated.summary}\n\n— Reviewed before saving. Generated from pasted study material using an offline extractive method. AI can make mistakes; verify against your source.`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    setGenerated(null)
    setGenText('')
    changeTab('notes')
  }

  const practiseGenerated = () => {
    if (!generated || !generated.reviewed || !generated.questions.length) return
    const today = new Date().toISOString()
    const questions: QuizQuestion[] = generated.questions.map((q, i) => ({
      id: `generated_${Date.now()}_${i}`,
      subjectKey: 'generated',
      topicKey: 'generated',
      topicName: generated.title,
      type: 'mcq',
      difficulty: 2,
      prompt: q.prompt,
      options: q.options,
      answer: q.answer,
      explanation: q.explanation,
    }))
    sessionStorage.setItem('studypilot:generated-quiz', JSON.stringify({ title: `${generated.title} · reviewed practice`, questions, subjectId: generated.subjectId, startedAt: today }))
    window.location.hash = '#/quiz?custom=1'
  }

  const preview = currentSubject ? buildQuiz({
    title: 'Preview',
    subjectId: quizSubject,
    topicKeys: quizTopics,
    difficulty: quizDifficulty,
    questionCount: quizCount,
    types: quizTypes,
    mode: 'practice',
    ranked: quizDifficulty === 'standard',
  }, { grade: activeProfile.gradeLevel, seenIds: activeStudent.seeQuestionIds, seed: 12345 }) : []

  const startQuiz = () => {
    const ranked = quizDifficulty === 'standard' && quizCount >= 5
    const baseTime = activeProfile.preferences.study.quizTimeLimitSeconds
    const time = quizTimeLimit(quizDifficulty, baseTime, quizTimed) ?? ''
    window.location.hash = `#/quiz?subjectId=${quizSubject}&topics=${quizTopics.join(',')}&count=${quizCount}&difficulty=${quizDifficulty}&ranked=${ranked ? '1' : '0'}&mode=practice&types=${quizTypes.join(',')}&time=${time}`
  }

  const accuracyData = attempts.slice(0, 8).reverse().map((a, i) => ({ name: `${i + 1}`, accuracy: a.accuracy, title: a.title }))

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Read, recall, connect</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">My Learning</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Notes, spaced-repetition flashcards, personalised quizzes and a reviewed study-material generator — all connected to your mastery evidence.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => openCard()}><Layers size={14} /> Add card</Button>
          <Button onClick={() => openNote()}><Plus size={15} /> New note</Button>
        </div>
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={changeTab}
        tabs={[
          { id: 'notes', label: 'Notes', count: activeStudent.notes.length },
          { id: 'cards', label: 'Flashcards', count: dueCards.length ? `${dueCards.length} due` : activeStudent.flashcards.length },
          { id: 'quiz', label: 'Quiz studio' },
          { id: 'generate', label: 'Generate' },
          { id: 'history', label: 'History' },
        ]}
      />

      {tab === 'notes' ? (
        <div className="grid gap-4 lg:grid-cols-4">
          <Card className="card-pad h-fit lg:col-span-1">
            <p className="eyebrow">Notebook</p>
            <p className="mt-1 text-sm font-semibold">{activeStudent.notes.length} notes across {activeStudent.subjects.length} subjects</p>
            <div className="mt-3">
              <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
                <option value="all">All subjects</option>
                {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div className="mt-2"><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes…" /></div>
            <div className="mt-3 text-[0.68rem] faint leading-relaxed">
              Notes are saved in this browser and organised by subject. Add a chapter to group them for revision. The note body can be pasted straight into Generate for flashcards and a quiz draft.
            </div>
            <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={() => changeTab('generate')}><Wand2 size={13} /> Generate from material</Button>
          </Card>
          <div className="lg:col-span-3">
            {notes.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {notes.map((note) => {
                  const subject = activeStudent.subjects.find((s) => s.id === note.subjectId)
                  const chapter = subject?.chapters.find((c) => c.id === note.chapterId)
                  return (
                    <Card key={note.id} className="card-pad group">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[0.6rem] faint"><span className="h-1.5 w-1.5 rounded-full" style={{ background: subject?.color }} /> {subject?.name}{chapter ? ` · ${chapter.title}` : ''}</div>
                          <p className="mt-1 text-sm font-semibold leading-snug">{note.title}</p>
                        </div>
                        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="icon-btn !h-6 !w-6" onClick={() => summariseNote(note)} aria-label="Summarise note"><Sparkles size={11} /></button>
                          <button className="icon-btn !h-6 !w-6" onClick={() => openNote(note)} aria-label="Edit note"><FileText size={11} /></button>
                          <button className="icon-btn !h-6 !w-6" onClick={() => deleteNote(note.id)} aria-label="Delete note"><Trash2 size={11} /></button>
                        </div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-[0.76rem] muted leading-relaxed" style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 6, overflow: 'hidden' }}>{note.content}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-[0.6rem] faint">Updated {relativeDay(note.updatedAt)}</span>
                        <button className="text-[0.65rem] font-semibold" style={{ color: 'var(--primary)' }} onClick={() => summariseNote(note)}><Sparkles size={10} className="inline" /> Summarise</button>
                      </div>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card><EmptyState icon={<BookOpen size={24} />} title="No notes here yet" description="Write notes in your own words — that is the first act of revision. Or paste source material into Generate and review the result." action={<Button size="sm" onClick={() => openNote()}><Plus size={13} /> Write a note</Button>} /></Card>
            )}
          </div>
        </div>
      ) : null}

      {tab === 'cards' ? (
        <div className="space-y-4">
          <Card className="card-pad">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeader title="Spaced-repetition deck" description={`${activeStudent.flashcards.length} cards · ${dueCards.length} ready for review`} icon={<Layers size={16} />} />
              <div className="flex gap-2">
                <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="!w-auto">
                  <option value="all">All subjects</option>
                  {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                {dueCards[0] ? <Button onClick={() => { setFlipped(false); setReviewId(dueCards[0].id) }}><RefreshCw size={14} /> Review {dueCards.length} due</Button> : null}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[0.68rem] faint">
              <span className="badge"><CheckCircle2 size={10} /> Again → 1 day</span>
              <span className="badge"><CheckCircle2 size={10} /> Good → interval × ease</span>
              <span className="badge"><CheckCircle2 size={10} /> Easy → longer gap</span>
            </div>
          </Card>
          {cards.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {cards.map((card) => {
                const subject = activeStudent.subjects.find((s) => s.id === card.subjectId)
                const due = new Date(card.due).getTime() <= Date.now()
                return (
                  <Card key={card.id} className="card-pad group">
                    <div className="flex items-start justify-between gap-2">
                      <span className="badge" style={{ color: subject?.color }}>{subject?.name}</span>
                      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100">
                        <button className="icon-btn !h-6 !w-6" onClick={() => openCard(card)} aria-label="Edit card"><FileText size={11} /></button>
                        <button className="icon-btn !h-6 !w-6" onClick={() => deleteFlashcard(card.id)} aria-label="Delete card"><Trash2 size={11} /></button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-snug min-h-[42px]">{card.front}</p>
                    <p className="mt-1.5 text-[0.72rem] muted leading-relaxed line-clamp-2">{card.back}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[0.62rem] faint">{due ? 'Due now' : `Due in ${Math.max(0, Math.ceil((new Date(card.due).getTime() - Date.now()) / 86400000))}d`} · {card.reviews} reviews</span>
                      <Button size="sm" variant="ghost" onClick={() => { setFlipped(false); setReviewId(card.id) }}><Eye size={12} /> Review</Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          ) : <Card><EmptyState icon={<Layers size={24} />} title="No flashcards yet" description="Make cards yourself or generate them from study material and review before saving." action={<Button size="sm" onClick={() => openCard()}><Plus size={13} /> Add card</Button>} /></Card>}
        </div>
      ) : null}

      {tab === 'quiz' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Build a personalised quiz" description="Questions come from verified templates; weak-topic weighting uses your real mastery data." icon={<BrainCircuit size={16} />} />
            <Field label="Subject" className="mt-4">
              <Select value={quizSubject} onChange={(e) => selectQuizSubject(e.target.value)}>
                {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <div className="mt-4">
              <SyllabusPhoto useLabel="Pick topics from this syllabus" hint="Add a photo of your syllabus and StudyPilot picks the quiz topics it mentions." onUse={applySyllabusToQuiz} />
              {syllabusNote ? <p className="mt-1.5 text-[0.68rem]" style={{ color: syllabusNote.ok ? 'var(--primary)' : 'var(--text-muted)' }}>{syllabusNote.text}{!syllabusNote.ok ? <> <button type="button" className="font-semibold underline" onClick={() => { setGenText(syllabusNote.source); setGenTitle('Syllabus practice'); setGenSubject(quizSubject); changeTab('generate') }}>Make questions from the syllabus text instead</button></> : null}</p> : null}
            </div>
            <Field label="Topics" className="mt-4" hint="Tap to choose. Weak topics are selected first when available.">
              <div className="flex flex-wrap gap-1.5">
                {currentSubject?.chapters.flatMap((c) => c.topics.map((t) => ({ ...t, chapter: c.title }))).map((t) => {
                  const mastery = activeMastery[t.key]
                  return <button key={t.key} className="chip" data-active={quizTopics.includes(t.key)} onClick={() => setQuizTopics(quizTopics.includes(t.key) ? quizTopics.filter((k) => k !== t.key) : [...quizTopics, t.key])}>{t.name} {mastery?.mastery !== null && mastery?.mastery !== undefined ? <span className="opacity-60">{mastery.mastery}%</span> : null}</button>
                })}
              </div>
            </Field>
            <MoreOptions className="mt-4" label="More quiz options" summary={`${quizDifficulty === 'hard' ? 'Hard' : quizDifficulty === 'easy' ? 'Easy' : 'Standard'} · ${quizCount} questions · ${quizTimed || quizDifficulty === 'hard' ? 'timed' : 'untimed'} · ${quizTypes.length} question type${quizTypes.length === 1 ? '' : 's'}`}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Difficulty" hint="Standard or Hard quizzes with 5+ questions are eligible for the leaderboard.">
                  <Select value={quizDifficulty} onChange={(e) => setQuizDifficulty(e.target.value as typeof quizDifficulty)}>
                    <option value="easy">Easy · foundations</option>
                    <option value="standard">Standard · grade-appropriate</option>
                    <option value="hard">Hard · reasoning & multi-step</option>
                  </Select>
                </Field>
                <Field label={`Questions: ${quizCount}`}>
                  <input type="range" min={5} max={12} value={quizCount} onChange={(e) => setQuizCount(Number(e.target.value))} className="w-full" aria-label="Question count" />
                </Field>
                <Field label="Timer">
                  <div className="flex items-center gap-2 text-xs">
                    <button className="chip" data-active={quizTimed || quizDifficulty === 'hard'} onClick={() => setQuizTimed(true)}><Clock3 size={11} /> Timed</button>
                    <button className="chip" data-active={!quizTimed && quizDifficulty !== 'hard'} disabled={quizDifficulty === 'hard'} title={quizDifficulty === 'hard' ? 'Hard Mode is always timed' : undefined} onClick={() => setQuizTimed(false)}>Untimed</button>
                    {quizTimed || quizDifficulty === 'hard' ? <span className="faint">{minutesLabel((quizTimeLimit(quizDifficulty, activeProfile.preferences.study.quizTimeLimitSeconds, true) ?? 0) / 60)}{quizDifficulty === 'hard' ? ' · Hard Mode: shorter, always timed' : ''}</span> : null}
                  </div>
                </Field>
              </div>
              <Field label="Question types" className="mt-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'mcq' as const, label: 'Multiple choice' },
                    { id: 'truefalse' as const, label: 'True / false' },
                    { id: 'multi' as const, label: 'Multiple answer' },
                    { id: 'short' as const, label: 'Short answer' },
                    { id: 'math' as const, label: 'Maths working' },
                  ].map((t) => <button key={t.id} className="chip" data-active={quizTypes.includes(t.id)} onClick={() => setQuizTypes(quizTypes.includes(t.id) ? (quizTypes.length > 1 ? quizTypes.filter((x) => x !== t.id) : quizTypes) : [...quizTypes, t.id])}>{t.label}</button>)}
                </div>
              </Field>
            </MoreOptions>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--primary-faint)' }}>
              <div className="text-xs"><p className="font-semibold">{preview.length} questions available in this selection</p><p className="text-[0.65rem] faint mt-0.5">{!features.leaderboard.on ? 'Updates your mastery and tomorrow’s study plan.' : quizDifficulty === 'standard' && quizCount >= 5 ? 'Eligible for the monthly leaderboard (80%+ and unique quiz rules apply).' : 'Personal practice only — it will update mastery but not competitive rankings.'}</p></div>
              <Button onClick={startQuiz} disabled={!quizTopics.length || !preview.length}>Review & start <ArrowRight size={14} /></Button>
            </div>
          </Card>
          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Why these topics?" description="Transparent selection" icon={<Target size={15} />} />
              <div className="mt-3 space-y-2">
                {weak.filter((w) => w.subjectId === quizSubject).slice(0, 3).map((w) => (
                  <div key={w.topicKey} className="flex items-center justify-between text-xs"><span>{w.topicName}</span><span className="badge badge-accent">{w.mastery}%</span></div>
                ))}
                {!weak.filter((w) => w.subjectId === quizSubject).length ? <p className="text-[0.7rem] faint">No weak topic evidence in this subject yet. You will start with a broad baseline.</p> : null}
              </div>
              <p className="mt-3 text-[0.64rem] faint leading-relaxed">Weak-topic prioritisation can be disabled in Settings → AI preferences. Mastery updated after every answer — no topic is permanently labelled weak.</p>
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Hard Mode" description="Optional challenge, standardised ranking rules" />
              <p className="mt-2 text-[0.7rem] mute leading-relaxed">Choosing Hard increases question difficulty, always runs a timer at 70% of the normal limit and grants 25% bonus XP. Ranked rules still require 5+ questions and 80%+ accuracy; rankings cannot be bought with custom XP.</p>
              <div className="mt-2 flex flex-wrap gap-1.5"><span className="badge">Multi-step problems</span><span className="badge">Detailed explanations</span><span className="badge">Optional</span></div>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'generate' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="card-pad">
            <SectionHeader title="Turn material into study activities" description="Paste your own notes or source text. The offline generator extracts key ideas, drafts flashcards and builds a quiz." icon={<Wand2 size={16} />} />
            <div className="mt-4 grid gap-3">
              <Field label="Subject">
                <Select value={genSubject} onChange={(e) => setGenSubject(e.target.value)}>
                  {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </Field>
              <SyllabusPhoto useLabel="Use this text as study material" hint="Add a photo of your syllabus or notes to make questions from it." onUse={(text) => { setGenText(genText.trim() ? `${genText.trim()}\n\n${text}` : text); if (genTitle === 'My generated study set') setGenTitle('Syllabus practice') }} />
              <Field label="Study material" hint="At least 40 characters. Nothing is saved until you review and confirm.">
                <Textarea rows={10} value={genText} onChange={(e) => setGenText(e.target.value)} placeholder="Paste a paragraph from your notes, a textbook summary you wrote, or a set of key facts…" />
              </Field>
              <MoreOptions label="More options" summary={`${genCards} flashcards · ${genQuestions} questions · ${genSummary}-sentence summary`}>
                <div className="grid gap-4">
                  <Field label="Set title"><Input value={genTitle} onChange={(e) => setGenTitle(e.target.value)} /></Field>
                  <Slider label="Flashcards (at most)" value={genCards} min={2} max={10} step={1} onChange={setGenCards} />
                  <Slider label="Quiz questions (at most)" value={genQuestions} min={2} max={8} step={1} onChange={setGenQuestions} />
                  <Slider label="Summary length" value={genSummary} min={2} max={8} step={1} onChange={setGenSummary} format={(v) => `${v} sentences`} />
                </div>
              </MoreOptions>
              <div className="flex gap-2">
                <Button onClick={generate} disabled={genText.trim().length < 40}><Sparkles size={14} /> Generate draft</Button>
                <Button variant="ghost" onClick={() => { setGenText(''); setGenerated(null) }}>Clear</Button>
              </div>
            </div>
            <Alert tone="warning" title="Human review required" className="mt-4">
              This is an offline, deterministic extractor — not a live language model. It can produce awkward or incorrect cards. Read every item and fix it before use. Nothing enters your practice set until you tick “I reviewed this”.
            </Alert>
          </Card>
          <Card className="card-pad">
            <SectionHeader title="Review generated content" description={generated ? `${generated.cards.length} cards · ${generated.questions.length} quiz questions` : 'Nothing generated yet'} icon={<Eye size={16} />} />
            {generated ? (
              <div className="mt-3 space-y-4">
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--primary-faint)' }}>
                  <p className="eyebrow">Extractive summary</p>
                  <p className="mt-1.5 text-[0.74rem] leading-relaxed muted">{generated.summary}</p>
                </div>
                <div>
                  <p className="field-label">Draft flashcards</p>
                  <div className="space-y-1.5">
                    {generated.cards.map((card, i) => (
                      <label key={i} className="flex cursor-pointer items-start gap-2 rounded-lg border p-2.5" style={{ borderColor: card.selected ? 'var(--primary)' : 'var(--border)' }}>
                        <input type="checkbox" checked={card.selected} onChange={() => setGenerated({ ...generated, cards: generated.cards.map((c, j) => j === i ? { ...c, selected: !c.selected } : c) })} className="mt-0.5" />
                        <span className="text-[0.7rem]"><strong>{card.front}</strong><span className="mt-0.5 block faint">{card.back}</span></span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="field-label">Draft quiz questions</p>
                  <div className="space-y-2">
                    {generated.questions.map((q, i) => (
                      <div key={i} className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                        <p className="text-[0.72rem] font-medium">{q.prompt}</p>
                        <p className="mt-0.5 text-[0.65rem] faint">Answer: {q.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <label className="flex items-start gap-2 rounded-xl border p-3 text-xs" style={{ borderColor: generated.reviewed ? 'var(--primary)' : 'var(--border)' }}>
                  <input type="checkbox" checked={generated.reviewed} onChange={(e) => setGenerated({ ...generated, reviewed: e.target.checked })} className="mt-0.5" />
                  I reviewed this content for accuracy. I understand AI can make mistakes.
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={saveGenerated} disabled={!generated.reviewed}><Check size={13} /> Save cards & summary</Button>
                  <Button variant="secondary" onClick={practiseGenerated} disabled={!generated.reviewed || !generated.questions.length}><BrainCircuit size={13} /> Practise reviewed quiz</Button>
                </div>
                <p className="text-[0.62rem] faint">Generated practice is always unranked and does not affect the monthly leaderboard. Because it comes from free text, it does not claim a topic mastery score — your subject evidence stays clean.</p>
              </div>
            ) : (
              <EmptyState icon={<Wand2 size={22} />} title="Your draft will appear here" description="Generate from pasted material, or hit Summarise on any note to draft a summary, cards and quiz." />
            )}
          </Card>
        </div>
      ) : null}

      {tab === 'history' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="card-pad lg:col-span-2">
            <SectionHeader title="Quiz history" description={`${attempts.length} completed · explanations are shown during each quiz`} icon={<BrainCircuit size={16} />} />
            {attempts.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="table-base">
                  <thead><tr><th>Quiz</th><th>Accuracy</th><th>Difficulty</th><th>Mode</th><th>Ranked</th><th>When</th></tr></thead>
                  <tbody>
                    {attempts.slice(0, 20).map((a) => (
                      <tr key={a.id}>
                        <td className="font-medium max-w-[220px] truncate">{a.title}</td>
                        <td><span className="badge" style={{ color: a.accuracy >= 80 ? 'var(--primary)' : a.accuracy >= 60 ? 'var(--secondary)' : 'var(--accent)' }}>{a.accuracy}%</span></td>
                        <td className="capitalize faint">{a.difficulty}</td>
                        <td className="capitalize faint">{a.mode}</td>
                        <td>{a.rankedEligible ? <CheckCircle2 size={13} style={{ color: 'var(--primary)' }} /> : <span className="faint">—</span>}</td>
                        <td className="faint">{relativeDay(a.completedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState icon={<BrainCircuit size={22} />} title="No quiz attempts yet" description="A quiz provides real evidence for mastery, weak topics and study priorities." action={<Button size="sm" onClick={() => changeTab('quiz')}>Build a quiz</Button>} />}
          </Card>
          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Accuracy trend" description="Oldest to newest" />
              <div className="mt-3 h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={accuracyData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => [`${v}%`, 'Accuracy']} />
                    <Bar dataKey="accuracy" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Learning achievements" description="Unlocked from real activity" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeStudent.achievements.slice(0, 6).map((a) => <span key={a.id} className="badge badge-warm">{a.id.replace(/_/g, ' ')}</span>)}
                {!activeStudent.achievements.length ? <p className="text-[0.68rem] faint">Complete a quiz to start.</p> : null}
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      <Modal open={noteModal} onClose={() => setNoteModal(false)} title={noteDraft.id ? 'Edit note' : 'New study note'} size="md" footer={<><Button variant="ghost" onClick={() => setNoteModal(false)}>Cancel</Button><Button onClick={saveNote}>Save note</Button></>}>
        <Field label="Title"><Input value={noteDraft.title} onChange={(e) => setNoteDraft({ ...noteDraft, title: e.target.value })} placeholder="e.g. Photosynthesis in three steps" /></Field>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Subject"><Select value={noteDraft.subjectId} onChange={(e) => setNoteDraft({ ...noteDraft, subjectId: e.target.value, chapterId: '' })}>{activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Field label="Chapter"><Select value={noteDraft.chapterId} onChange={(e) => setNoteDraft({ ...noteDraft, chapterId: e.target.value })}><option value="">General</option>{activeStudent.subjects.find((s) => s.id === noteDraft.subjectId)?.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></Field>
        </div>
        <Field label="Note" className="mt-3"><Textarea rows={12} value={noteDraft.content} onChange={(e) => setNoteDraft({ ...noteDraft, content: e.target.value })} placeholder="Write it in your own words…" /></Field>
      </Modal>

      <Modal open={cardModal} onClose={() => setCardModal(false)} title={cardDraft.id ? 'Edit flashcard' : 'New flashcard'} footer={<><Button variant="ghost" onClick={() => setCardModal(false)}>Cancel</Button><Button onClick={saveCard}>Save card</Button></>}>
        <Field label="Front / prompt"><Textarea rows={3} value={cardDraft.front} onChange={(e) => setCardDraft({ ...cardDraft, front: e.target.value })} /></Field>
        <Field label="Back / answer" className="mt-3"><Textarea rows={4} value={cardDraft.back} onChange={(e) => setCardDraft({ ...cardDraft, back: e.target.value })} /></Field>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Subject"><Select value={cardDraft.subjectId} onChange={(e) => setCardDraft({ ...cardDraft, subjectId: e.target.value, topicId: '' })}>{activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Field label="Topic (optional)"><Select value={cardDraft.topicId} onChange={(e) => setCardDraft({ ...cardDraft, topicId: e.target.value })}><option value="">General</option>{activeStudent.subjects.find((s) => s.id === cardDraft.subjectId)?.chapters.flatMap((c) => c.topics).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
        </div>
      </Modal>

      <Modal open={Boolean(currentCard)} onClose={() => setReviewId(null)} title="Flashcard review" description="Rate honestly — the next interval adapts to your recalled confidence." size="sm">
        {currentCard ? (
          <div>
            <button onClick={() => { emitSound('flip'); setFlipped((v) => !v) }} className="min-h-[180px] w-full rounded-2xl border p-6 text-center" style={{ borderColor: 'var(--border)', background: flipped ? 'var(--primary-faint)' : 'var(--surface)' }}>
              <p className="mb-3 text-[0.6rem] font-bold uppercase tracking-wider faint">{flipped ? 'Answer' : 'Question'} · tap to flip</p>
              <p className="text-base font-medium leading-relaxed">{flipped ? currentCard.back : currentCard.front}</p>
            </button>
            {flipped ? (
              <div className="mt-4 grid grid-cols-4 gap-1.5">
                {[
                  { q: 'again' as const, label: 'Again', color: 'var(--accent)' },
                  { q: 'hard' as const, label: 'Hard', color: 'var(--secondary)' },
                  { q: 'good' as const, label: 'Good', color: 'var(--primary)' },
                  { q: 'easy' as const, label: 'Easy', color: '#2f9e6e' },
                ].map((b) => <button key={b.q} onClick={() => { emitSound(b.q === 'again' ? 'wrong' : 'correct'); reviewFlashcard(currentCard.id, b.q); setReviewId(null); setFlipped(false) }} className="rounded-lg border py-2 text-[0.7rem] font-semibold" style={{ borderColor: b.color, color: b.color }}>{b.label}</button>)}
              </div>
            ) : null}
            <p className="mt-3 text-[0.63rem] faint">{currentCard.reviews} previous reviews · current interval {currentCard.interval} days</p>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
