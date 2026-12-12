import type { AIPrefs, Flashcard, MasteryEntry, Profile, QuizConfig, StudentData, Subject, Task } from '../types'
import { computePriorities, studyStreak } from './priority'
import { average, formatDate, minutesLabel, relativeDay, round, uid } from './utils'
import { dueRevisionTopics, weakTopics } from './mastery'
import { overallAverage } from './grades'
import { buildQuiz, getTopicsForSubject } from '../data/questions'

export interface AssistantAction {
  label: string
  path: string
}

export interface AssistantReply {
  text: string
  source: 'offline' | 'live'
  actions?: AssistantAction[]
  flashcards?: { front: string; back: string }[]
  quizConfig?: QuizConfig
  noteSummary?: { title: string; summary: string; sourceNoteId?: string }
}

const STOP_WORDS = new Set(
  'the a an and or but if then than that this these those is are was were be been being to of in on at for from with by as it its into your you their they we our can may could should would will not no yes do does did have has had also more most very much many some any each other such only own same so about over under between through during before after above below up down out off again further once here there when where why how all both few'.split(' '),
)

const EXPLAINERS: Record<string, { simple: string; grade: string; advanced: string; example: string }> = {
  algebra: {
    simple: 'Algebra is a way of using letters to stand for numbers we do not know yet. We keep both sides of the equals sign balanced.',
    grade: 'Algebra uses letters (variables) to represent unknown values. Your goal is to isolate the variable by doing the same operation to both sides of an equation.',
    advanced: 'Algebra generalises arithmetic using variables, constants and operations. Linear equations are solved by applying inverse operations while preserving equivalence; simultaneous or quadratic systems require elimination, substitution or factorisation.',
    example: 'Solve 2x + 5 = 17. Subtract 5 from both sides → 2x = 12. Divide by 2 → x = 6. Check: 2(6) + 5 = 17.',
  },
  geometry: {
    simple: 'Geometry is about shapes, sizes, angles and space. We use facts we know to work out missing measurements.',
    grade: 'Geometry studies shape, size and position. Angle facts, area formulas and Pythagoras are tools for finding missing values. Always label units.',
    advanced: 'Euclidean geometry derives relationships from axioms. For right triangles, a² + b² = c²; interior angles sum to 180°; area relationships underpin coordinate and transformation geometry.',
    example: 'A right triangle with legs 6 and 8 has hypotenuse √(36 + 64) = 10.',
  },
  fractions: {
    simple: 'A fraction shows part of a whole. The bottom number says how many equal pieces, and the top number says how many we have.',
    grade: 'A fraction is part of a whole, written a/b. To add or subtract, use a common denominator. To multiply, multiply across; to divide, multiply by the reciprocal.',
    advanced: 'Rational numbers form an ordered field. Operations preserve equivalence classes a/b, and division is multiplication by the multiplicative inverse. Simplification uses the greatest common divisor.',
    example: '1/3 + 1/4 = 4/12 + 3/12 = 7/12.',
  },
  cells: {
    simple: 'Cells are the tiny building blocks of living things. Different parts do different jobs, like a team.',
    grade: 'Cells are the basic unit of life. The nucleus stores DNA, mitochondria release energy, ribosomes build proteins and the membrane controls what enters and leaves.',
    advanced: 'Eukaryotic cells compartmentalise biochemistry. Organelles maintain distinct microenvironments; membrane transport includes diffusion, osmosis and ATP-dependent active transport.',
    example: 'A root hair cell has a large surface area for absorbing water and minerals.',
  },
  forces: {
    simple: 'A force is a push or a pull. Forces can start, stop or change the direction of something.',
    grade: 'Forces are pushes or pulls measured in newtons. Balanced forces mean no change in motion; unbalanced forces cause acceleration. Weight = mass × gravitational field strength.',
    advanced: 'Newton’s laws relate force, mass and acceleration: F = ma. Resultant forces determine motion; friction and drag are dissipative forces that transfer energy to thermal stores.',
    example: 'A 2 kg object accelerating at 3 m/s² needs a resultant force of 6 N.',
  },
  photosynthesis: {
    simple: 'Plants make their own food using sunlight, water and air. This is called photosynthesis.',
    grade: 'Photosynthesis is the process where plants use light energy to convert carbon dioxide and water into glucose and oxygen, catalysed by chlorophyll in chloroplasts.',
    advanced: 'Photosynthesis comprises light-dependent reactions producing ATP and NADPH, and the Calvin cycle fixing CO₂ via RuBisCO. Limiting factors include light intensity, CO₂ concentration and temperature.',
    example: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ in the presence of light and chlorophyll.',
  },
  grammar: {
    simple: 'Grammar is the set of rules that helps our writing make sense. Every sentence needs a subject and a verb.',
    grade: 'Grammar organises words into clear sentences. Check subject–verb agreement, correct tense, punctuation and complete clauses. A strong sentence has one clear main idea.',
    advanced: 'Syntax describes hierarchical sentence structure. Clauses combine through coordination and subordination; tense and aspect encode temporal relationships; punctuation clarifies syntactic boundaries.',
    example: '“The students’ projects were displayed” uses a possessive apostrophe after a plural noun.',
  },
  essay: {
    simple: 'An essay is a short piece of writing that answers a question. Start with your big idea, then explain it in parts.',
    grade: 'An essay needs a clear thesis, structured paragraphs and evidence. Each paragraph should make one point, support it with a quotation or data, then explain why it matters.',
    advanced: 'Academic argumentation combines a contestable thesis with signposted reasoning, integration of evidence and counterargument. Cohesion emerges through topic sentences, lexical chains and evaluative commentary.',
    example: 'Point → Evidence → Explanation → Link is a reliable paragraph pattern.',
  },
  exam: {
    simple: 'Exams are a chance to show what you know. Practice a little at a time, and check your answers.',
    grade: 'Exam preparation works best with retrieval practice, spaced review and timed past papers. Fix mistakes using the mark scheme; do not just reread notes.',
    advanced: 'Effective exam preparation combines spaced retrieval, interleaving, elaborative interrogation and deliberate practice on error patterns. Use past papers diagnostically and calibrate against mark schemes.',
    example: 'Plan: two days of weak-topic retrieval, one timed paper, one correction review.',
  },
  revision: {
    simple: 'Revision means practising what you learned so it stays in your memory. Short, regular sessions beat one long session.',
    grade: 'Revision is most effective when it is active: answering questions, explaining ideas aloud and correcting errors. Space sessions over time and revisit weak topics more often.',
    advanced: 'Spaced retrieval and interleaving exploit desirable difficulties to strengthen long-term retention. Metacognitive monitoring and feedback targeting error patterns improve transfer.',
    example: 'Use a 25-minute focused block, then review three mistakes without notes.',
  },
}

function pickExplainText(topic: string, prefs: AIPrefs): string {
  const explainer = EXPLAINERS[topic] ?? EXPLAINERS[findExplainerKey(topic) ?? 'revision']
  const base = prefs.explanationLevel === 'simpler' ? explainer.simple : prefs.explanationLevel === 'advanced' ? explainer.advanced : explainer.grade
  const example = prefs.detail === 'short' ? '' : `\n\nExample: ${explainer.example}`
  const call = prefs.detail === 'detailed' ? '\n\nIf this still feels fuzzy, start a 5-question quiz on it. Retrieval will tell us much more than rereading.' : ''
  return `${base}${example}${call}`
}

function findExplainerKey(text: string): string | null {
  const lower = text.toLowerCase()
  const keys = Object.keys(EXPLAINERS)
  return keys.find((k) => lower.includes(k)) ?? (lower.includes('plant') ? 'photosynthesis' : lower.includes('cell') ? 'cells' : lower.includes('force') ? 'forces' : null)
}

function matchSubject(text: string, subjects: Subject[]): Subject | undefined {
  const lower = text.toLowerCase()
  return subjects.find((s) => lower.includes(s.name.toLowerCase()) || lower.includes(s.key)) ??
    subjects.find((s) => lower.includes(s.name.slice(0, 4).toLowerCase()))
}

function toneWrap(text: string, prefs: AIPrefs): string {
  if (prefs.tone === 'encouraging') return text
  if (prefs.tone === 'professional') return text
  return text
}

export interface AssistantContext {
  profile: Profile
  student: StudentData
  mastery: Record<string, MasteryEntry>
  now?: Date
}

export function offlineAssistantReply(prompt: string, ctx: AssistantContext): AssistantReply {
  const now = ctx.now ?? new Date()
  const prefs = ctx.profile.preferences.ai
  const lower = prompt.toLowerCase().trim()
  const priorities = computePriorities(ctx.profile, ctx.student, ctx.mastery, now)
  const weak = weakTopics(ctx.mastery, 5)
  const lessons = ctx.student.subjects
  const grade = ctx.profile.gradeLevel ?? 8
  const streak = studyStreak(ctx.student.sessions, now)
  const accuracy = ctx.student.attempts.length
    ? Math.round(ctx.student.attempts.reduce((s, a) => s + a.accuracy, 0) / ctx.student.attempts.length)
    : null
  const openTasks = ctx.student.tasks.filter((t) => !t.completed).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())

  const quizAction = (subject?: Subject): AssistantAction => {
    const chosen = subject ?? lessons[0]
    if (!chosen) return { label: 'Open learning', path: '/learn' }
    const weakInSubject = weak.filter((w) => w.subjectId === chosen.id).slice(0, 2)
    const keys = weakInSubject.length ? weakInSubject.map((w) => w.topicKey) : chosen.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2)
    return {
      label: weakInSubject.length ? `Quiz me on ${weakInSubject[0].topicName}` : `Start a ${chosen.name} quiz`,
      path: `/quiz?subjectId=${chosen.id}&topics=${keys.join(',')}&count=6&difficulty=standard&ranked=1`,
    }
  }

  const wants = (...words: string[]) => words.some((w) => lower.includes(w))

  // Explicit concept explanation.
  if (wants('explain', 'what is', 'how does', 'help me understand', 'meaning of')) {
    const subject = matchSubject(lower, lessons)
    const topicMatch = Object.keys(EXPLAINERS).find((k) => lower.includes(k))
    const topic = topicMatch ?? findExplainerKey(lower)
    if (topic) {
      return {
        text: pickExplainText(topic, prefs),
        source: 'offline',
        actions: [
          ...(subject ? [quizAction(subject)] : []),
          { label: 'Find notes', path: '/learn?tab=notes' },
        ],
      }
    }
    if (subject) {
      const weakest = weak.find((w) => w.subjectId === subject.id)
      return {
        text: `I can explain ${subject.name} using your own notes, but my offline concept library is strongest on core topics such as algebra, geometry, fractions, cells, forces, photosynthesis, grammar and exam technique. ${weakest ? `Your evidence currently points at ${weakest.topicName} as the most useful place to start.` : ''}\n\nYou can also paste a note into Summarise and I will build a verified summary, flashcard set and quiz draft from your own material — nothing is saved until you review it.`,
        source: 'offline',
        actions: [
          { label: 'Open note tools', path: '/learn?tab=notes' },
          quizAction(subject),
        ],
      }
    }
  }

  if (wants('plan', 'schedule', 'what should i study', 'study next', 'today')) {
    if (!priorities.plan.length) {
      const task = openTasks[0]
      return {
        text: task
          ? `Your plan is clear today: “${task.title}” is due ${relativeDay(task.due, now)}. Start with a ${Math.min(25, task.estMinutes)}-minute block, then take a 5-minute break. There is no quiz evidence yet, so I will not invent a mastery score — a quick baseline quiz will make tomorrow’s plan sharper.`
          : 'There is nothing due and no study evidence yet. Choose one subject and take a 5-question baseline quiz. That gives the priority engine real data to work with.',
        source: 'offline',
        actions: [{ label: 'Open Focus Mode', path: '/focus' }, { label: 'Choose a subject', path: '/subjects' }],
      }
    }
    const lines = priorities.plan.map((p, i) => `${i + 1}. ${p.title} — ${minutesLabel(p.minutes)}\n   Why: ${p.reason}`)
    return {
      text: `Here is a ${minutesLabel(priorities.allocated)} plan that fits your ${minutesLabel(priorities.budget)} available today. I built it from your ${priorities.subjects.length} active subjects, ${openTasks.length} open deadlines and ${weak.length} evidence-backed weak topics.\n\n${lines.join('\n\n')}\n\nYou can change any block — this is a recommendation, not a rule.`,
      source: 'offline',
      actions: [
        { label: 'Open today’s plan', path: '/' },
        { label: 'Start focus block', path: '/focus' },
        quizAction(priorities.topWeak[0] ? lessons.find((s) => s.id === priorities.topWeak[0].subjectId) : undefined),
      ],
    }
  }

  if (wants('quiz', 'test me', 'practice questions')) {
    const subject = matchSubject(lower, lessons) ?? lessons[0]
    if (!subject) {
      return { text: 'Add a subject first, then I can build a quiz from verified question templates.', source: 'offline', actions: [{ label: 'Add a subject', path: '/subjects' }] }
    }
    const subjectWeak = weak.filter((w) => w.subjectId === subject.id)
    const topicKeys = subjectWeak.length
      ? subjectWeak.slice(0, 2).map((w) => w.topicKey)
      : subject.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2)
    const count = Math.max(5, ctx.profile.preferences.study.quizQuestions)
    const config: QuizConfig = {
      title: `${subject.name}: personalised practice`,
      subjectId: subject.id,
      topicKeys,
      difficulty: ctx.profile.preferences.study.quizDifficulty,
      questionCount: count,
      types: prefs.questionTypes,
      mode: 'practice',
      ranked: ctx.profile.preferences.study.quizDifficulty === 'standard',
      timeLimit: ctx.profile.preferences.study.quizTimed ? ctx.profile.preferences.study.quizTimeLimitSeconds : undefined,
    }
    const questionList = buildQuiz(config, { grade, seenIds: ctx.student.seeQuestionIds, seed: Date.now() % 100000 })
    const focus = subjectWeak[0]
    return {
      text: `I have prepared a ${questionList.length}-question ${subject.name} practice quiz${focus ? ` weighted toward ${focus.topicName}, where your evidence is weakest (${focus.mastery}%).` : '.'} Questions are drawn from verified offline templates and will be marked deterministically.${config.ranked ? ' This standard-difficulty attempt can count toward the monthly leaderboard if it meets the rules.' : ' Because the difficulty is customised, it contributes to personal progress only.'}\n\nYou will see explanations after each answer.`,
      source: 'offline',
      actions: [{ label: 'Review & start quiz', path: quizAction(subject).path }],
      quizConfig: config,
    }
  }

  if (wants('mistake', 'wrong answer', 'got wrong', 'analyse my quiz')) {
    const byTopic = new Map<string, { wrong: number; total: number; name: string }>()
    for (const attempt of ctx.student.attempts.slice(0, 10)) {
      for (const answer of attempt.answers) {
        const name = ctx.mastery[answer.topicKey]?.topicName ?? answer.topicKey
        const current = byTopic.get(answer.topicKey) ?? { wrong: 0, total: 0, name }
        current.total++
        if (!answer.correct) current.wrong++
        byTopic.set(answer.topicKey, current)
      }
    }
    const sorted = [...byTopic.entries()].sort((a, b) => b[1].wrong - a[1].wrong || b[1].wrong / b[1].total - a[1].wrong / a[1].total)
    if (!sorted.length) {
      return { text: 'There are no quiz answers to analyse yet. Take a short quiz first; I will analyse the actual mistakes and update mastery from the evidence.', source: 'offline', actions: [{ label: 'Open learning', path: '/learn' }, quizAction()] }
    }
    const lines = sorted.slice(0, 3).map(([, v]) => `• ${v.name}: ${v.wrong} incorrect out of ${v.total} recent answers`)
    return {
      text: `Your recent quiz evidence shows these error patterns:\n\n${lines.join('\n')}\n\nI recommend a short retry on ${sorted[0][1].name} rather than rereading everything. The quiz below prioritises ${sorted[0][1].name}, and the explanations are written at Grade ${grade} level. Mastery updates only when you answer — it is never a permanent label.`,
      source: 'offline',
      actions: [{ label: 'Retry weak topics', path: quizAction(lessons.find((s) => s.chapters.some((c) => c.topics.some((t) => t.key === sorted[0][0])))) .path }, { label: 'View progress', path: '/progress' }],
    }
  }

  if (wants('weak', 'struggl', 'focus area')) {
    if (!weak.length) {
      return {
        text: 'There is not enough evidence to label a weak topic — and that is a good thing. Mastery is marked “not assessed yet” until you have at least three answers on a topic. Take a baseline quiz and I will identify the real gaps.',
        source: 'offline',
        actions: [quizAction()],
      }
    }
    const list = weak.map((w) => {
      const subject = lessons.find((s) => s.id === w.subjectId)
      return `• ${w.topicName} (${subject?.name ?? 'subject'}) — ${w.mastery}% from ${w.evidenceCount} answers${w.trend > 0 ? `, up ${w.trend} points recently` : w.trend < 0 ? `, down ${Math.abs(w.trend)} points recently` : ''}`
    })
    return {
      text: `Evidence-backed weak topics right now:\n\n${list.join('\n')}\n\nWhy this order: low mastery, recent errors, and how long since you last practised. I am deliberately NOT flagging topics with too little evidence. A topic leaves this list automatically when new performance lifts its mastery.`,
      source: 'offline',
      actions: [{ label: 'Quiz the weakest topic', path: quizAction(lessons.find((s) => s.id === weak[0].subjectId)).path }, { label: 'See mastery detail', path: '/progress' }],
    }
  }

  if (wants('summarise', 'summarize', 'summary', 'flashcard')) {
    const note = ctx.student.notes[0]
    if (!note) {
      return { text: 'There are no notes to summarise yet. Add a note in My Learning, or paste text into the study-material generator. I will show a draft summary and flashcards for you to review before anything is saved.', source: 'offline', actions: [{ label: 'Open notes', path: '/learn?tab=notes' }] }
    }
    const summary = summariseText(note.content)
    const cards = generateFlashcards(note.content, note.title, 3)
    return {
      text: `I summarised your note “${note.title}” with a deterministic extractive method (term frequency, not a live language model). Here is the draft:\n\n${summary}\n\nI also drafted ${cards.length} flashcards. Review each one in My Learning before saving — you are the editor.`,
      source: 'offline',
      actions: [{ label: 'Open note tools', path: '/learn?tab=notes' }],
      flashcards: cards,
      noteSummary: { title: note.title, summary, sourceNoteId: note.id },
    }
  }

  if (wants('exam', 'test prep', 'prepare for')) {
    const exam = ctx.student.tasks.find((t) => !t.completed && (t.type === 'exam' || t.type === 'test') && new Date(t.due) > now)
    if (!exam) {
      return { text: 'There is no upcoming test or exam on your calendar. Add one in My Work, with a date and two reminder offsets, and I will build a countdown revision plan around it.', source: 'offline', actions: [{ label: 'Add an exam', path: '/work?new=exam' }] }
    }
    const subject = lessons.find((s) => s.id === exam.subjectId)
    const days = Math.ceil((new Date(exam.due).getTime() - now.getTime()) / 86400000)
    const subjectWeak = weak.filter((w) => w.subjectId === exam.subjectId)
    const phase = days > 10 ? 'foundation + retrieval' : days > 3 ? 'targeted weak-topic retrieval' : 'final retrieval + past-paper timing'
    const plan = days > 10
      ? `Days 1–${Math.max(1, Math.floor(days / 2))}: rebuild the two weakest topics (${subjectWeak.slice(0, 2).map((w) => w.topicName).join(', ') || 'diagnostic needed'}).\nDays ${Math.floor(days / 2) + 1}–${days - 2}: timed sections and error correction.\nFinal 2 days: 20-minute retrieval, sleep, and one light review.`
      : days > 3
        ? `Next 2 days: 20-minute retrieval blocks on ${subjectWeak.slice(0, 2).map((w) => w.topicName).join(' and ') || 'the exam topics'}.\nThen: one timed section, mark it, and fix only repeated errors.\nDay before: no new content — a short confidence check only.`
        : `Final ${Math.max(1, days)} days: one timed section, then a correction pass. Avoid cramming new topics. Keep sessions to 25 minutes and protect sleep.`
    return {
      text: `${subject?.name ?? 'Your'} ${exam.type} is due ${relativeDay(exam.due, now)} (${formatDate(exam.due, 'DD/MM/YYYY', true)}).\n\nRecommended mode: ${phase}.\n\n${plan}\n\nThis plan uses the actual date, your mastery evidence and available study time. It is a recommendation — if you feel underprepared, tell me and I will rebalance it toward foundations.`,
      source: 'offline',
      actions: [{ label: 'Exam countdown', path: '/work' }, { label: 'Quiz weak topics', path: quizAction(subject).path }],
    }
  }

  if (wants('break', 'steps', 'overwhelmed', 'start')) {
    const task = priorities.nextTask ?? openTasks[0]
    if (!task) {
      return { text: 'There is no open task to break down. For study, use a 25-minute focus block with one subject and one goal — not a whole syllabus.', source: 'offline', actions: [{ label: 'Focus Mode', path: '/focus' }] }
    }
    const steps = [
      `Set a ${Math.min(25, Math.max(10, Math.ceil(task.estMinutes / 3)))}-minute timer and put everything else away.`,
      `Read the task once and write one sentence: “Finished looks like…”`,
      `List the first three actions. Start only with action one.`,
      `Work until the timer ends. Mark what is done, not what is perfect.`,
      `Take 5 minutes away from screens, then decide whether another block is useful.`,
    ]
    return {
      text: `Task: “${task.title}” · due ${relativeDay(task.due, now)} · about ${minutesLabel(task.estMinutes)}.\n\nBreak it into five steps:\n\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nEstimated first block: ${Math.min(25, Math.max(10, Math.ceil(task.estMinutes / 3)))} minutes. Starting badly is allowed; starting is the point.`,
      source: 'offline',
      actions: [{ label: 'Start a focus block', path: '/focus' }, { label: 'Open My Work', path: '/work' }],
    }
  }

  if (wants('progress', 'grade', 'how am i doing', 'improve')) {
    const averageGrade = overallAverage(ctx.student.grades)
    return {
      text: `Snapshot from your stored data:\n\n• ${ctx.student.attempts.length} quizzes completed · ${accuracy ?? '—'}% average accuracy\n• ${ctx.student.sessions.reduce((s, x) => s + x.minutes, 0)} minutes of recorded study\n• ${streak}-day current streak\n• ${averageGrade !== null ? `${round(averageGrade, 1)}% weighted grade average` : 'No grades recorded yet'}\n• ${weak.length} evidence-backed weak topics\n\n${weak[0] ? `The single highest-value next move is ${weak[0].topicName}: ${weak[0].mastery}% mastery, last practised ${weak[0].lastPractised ? relativeDay(weak[0].lastPractised, now) : 'never'}.` : 'Next step: collect evidence with a baseline quiz so recommendations are grounded in performance, not guesses.'}`,
      source: 'offline',
      actions: [{ label: 'View analytics', path: '/progress' }, quizAction(lessons.find((s) => s.id === weak[0]?.subjectId))],
    }
  }

  // A safe, honest fallback.
  const subject = matchSubject(lower, lessons)
  return {
    text: `I am the offline StudyPilot study engine, not a general-purpose language model. I can see your real study data and can help with:\n\n• A daily plan that fits your available time\n• Explanations of core concepts (algebra, geometry, fractions, cells, forces, photosynthesis, grammar, essay and exam technique)\n• Personalised quizzes, mistake analysis and weak-topic reviews\n• Exam countdown plans and task breakdowns\n• Summaries and flashcards from your own notes\n\n${subject ? `I noticed you mentioned ${subject.name}. ` : ''}Try asking “What should I study today?”, “Explain algebra”, “Quantize my mistakes” or “Build an exam plan”.${toneWrap('', prefs)}\n\nIf a live AI endpoint is configured on the server, the assistant can go beyond this verified library — the interface always tells you which mode is active.`,
    source: 'offline',
    actions: [
      { label: 'Build my plan', path: '/?focus=plan' },
      { label: 'Open assistant tools', path: '/learn' },
      quizAction(subject),
    ],
  }
}

export async function checkLiveAI(): Promise<{ available: boolean; model?: string }> {
  try {
    const res = await fetch('/api/ai/health', { headers: { Accept: 'application/json' } })
    if (!res.ok) return { available: false }
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return { available: false }
    const json = (await res.json()) as { configured?: boolean; model?: string }
    return { available: Boolean(json.configured), model: json.model }
  } catch {
    return { available: false }
  }
}

export interface LiveContext {
  displayName: string
  role: string
  gradeLevel?: number
  subjects: string[]
  mastery: { topic: string; mastery: number | null; evidence: number }[]
  upcomingTasks: { title: string; type: string; due: string }[]
  recentQuizzes: { title: string; accuracy: number; date: string }[]
  studyMinutes: number
  streak: number
  availableToday?: number
  preferences: { tone: string; detail: string; explanationLevel: string; language: string }
}

export async function callLiveAI(message: string, context: LiveContext): Promise<string> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, context }),
  })
  if (!res.ok) throw new Error(`Live AI failed (${res.status})`)
  const json = (await res.json()) as { text?: string; error?: string }
  if (!textIsUsable(json.text)) throw new Error(json.error || 'Live AI returned an empty response')
  return json.text!
}

function textIsUsable(text?: string) {
  return typeof text === 'string' && text.trim().length > 0
}

export function summariseText(content: string, maxSentences = 4): string {
  const sentences = content
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25)
  if (sentences.length <= maxSentences) return sentences.join(' ') || content.slice(0, 400)
  const freq = new Map<string, number>()
  for (const word of content.toLowerCase().match(/[a-z]{4,}/g) ?? []) {
    if (STOP_WORDS.has(word)) continue
    freq.set(word, (freq.get(word) ?? 0) + 1)
  }
  const scored = sentences.map((sentence, index) => {
    const words = sentence.toLowerCase().match(/[a-z]{4,}/g) ?? []
    const score = words.reduce((sum, w) => sum + (freq.get(w) ?? 0), 0) / Math.max(1, Math.sqrt(words.length))
    return { sentence, index, score }
  })
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence)
    .join(' ')
}

export function keyTerms(content: string, limit = 8): string[] {
  const freq = new Map<string, number>()
  for (const raw of content.toLowerCase().match(/[a-zA-Z][a-zA-Z'-]{3,}/g) ?? []) {
    if (STOP_WORDS.has(raw)) continue
    const word = raw.replace(/['-]/g, '')
    freq.set(word, (freq.get(word) ?? 0) + 1)
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([w]) => w)
}

export function generateFlashcards(content: string, title = 'Study note', limit = 6): { front: string; back: string }[] {
  const cards: { front: string; back: string }[] = []
  const seen = new Set<string>()
  // Notes are often pasted as one paragraph, so split on line breaks *and*
  // sentence boundaries before extracting a definition.
  const units = content
    .split(/\n+|(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 18)

  const addCard = (front: string, back: string) => {
    const key = front.trim().toLowerCase()
    if (!key || seen.has(key) || cards.length >= limit) return
    seen.add(key)
    cards.push({
      front: front.trim().replace(/\?+$/, '?'),
      back: back.trim().slice(0, 240),
    })
  }

  for (const line of units) {
    if (cards.length >= limit) break
    const colonMatch = line.match(/^(.{2,60}?)\s*(?::|–|—|\s-\s)\s*(.{8,})$/i)
    const isMatch = line.match(/^(.{2,70}?)\s+(?:is|are|means|refers to)\s+(.{8,})[.!]?$/i)
    if (colonMatch) {
      addCard(`What is ${colonMatch[1].trim()}?`, colonMatch[2].trim())
    } else if (isMatch) {
      addCard(`What is ${isMatch[1].trim()}?`, isMatch[2].trim())
    }
  }

  // Fill the remaining slots with cloze cards built from the learner's own
  // sentences. This is transparent extraction, not a generated fact.
  for (const line of units) {
    if (cards.length >= limit) break
    const terms = keyTerms(line, 2)
    const term = terms[0]
    if (!term) continue
    const expression = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    if (!expression.test(line)) continue
    addCard(`Complete the key idea from “${title}”: ${line.replace(expression, '_____').slice(0, 190)}`, line)
  }

  if (!cards.length) {
    for (let i = 0; i < Math.min(limit, units.length); i++) {
      addCard(`Explain this idea from “${title}”: ${units[i].slice(0, 160)}`, units[i])
    }
  }
  return cards.slice(0, limit)
}

export function generateQuizDraft(content: string, title = 'Generated quiz', limit = 5): QuizConfig & { questions: { prompt: string; options: string[]; answer: string; explanation: string }[] } {
  const cards = generateFlashcards(content, title, limit)
  const terms = keyTerms(content, 12)
  const questions = cards.map((card, index) => {
    const answer = card.back.length > 120 ? card.back.slice(0, 117) + '…' : card.back
    const distractors = terms
      .filter((t) => !card.back.toLowerCase().includes(t) && !card.front.toLowerCase().includes(t))
      .slice(index, index + 3)
      .map((t) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`)
    while (distractors.length < 3) distractors.push(`Not covered in this note (${distractors.length + 1})`)
    const options = [answer, ...distractors.slice(0, 3)]
    for (let i = options.length - 1; i > 0; i--) {
      const j = (i * 7 + title.length) % (i + 1)
      ;[options[i], options[j]] = [options[j], options[i]]
    }
    return {
      prompt: card.front,
      options,
      answer,
      explanation: `From your note: ${answer}`,
    }
  })
  return {
    title,
    subjectId: '',
    topicKeys: ['generated'],
    difficulty: 'standard',
    questionCount: questions.length,
    types: ['mcq'],
    mode: 'practice',
    ranked: false,
    questions,
  }
}

export function fakeNoMore(): never {
  throw new Error('unreachable')
}

export function makeFlashcard(subjectId: string, front: string, back: string, topicId?: string): Flashcard {
  return {
    id: uid('card'),
    subjectId,
    topicId,
    front,
    back,
    due: new Date().toISOString().slice(0, 10),
    interval: 0,
    ease: 2.5,
    reviews: 0,
    source: 'offline-ai',
  }
}

export function isTaskDueSoon(task: Task, now = new Date(), hours = 48): boolean {
  const diff = new Date(task.due).getTime() - now.getTime()
  return diff > 0 && diff <= hours * 3600000
}

export function dailyFocusGoalProgress(student: StudentData, goalMinutes: number, now = new Date()): { minutes: number; percent: number } {
  const key = now.toDateString()
  const minutes = student.sessions.filter((s) => new Date(s.date).toDateString() === key).reduce((sum, s) => sum + s.minutes, 0)
  return { minutes, percent: Math.min(100, Math.round((minutes / Math.max(1, goalMinutes)) * 100)) }
}

export function averageAccuracy(student: StudentData): number | null {
  if (!student.attempts.length) return null
  return Math.round(average(student.attempts.map((a) => a.accuracy)))
}

export function subjectTopicsForQuiz(subject: Subject): string[] {
  return subject.chapters.flatMap((c) => c.topics.map((t) => t.key))
}

export function fallbackTopics(subjectKey: string): string[] {
  return getTopicsForSubject(subjectKey).map((t) => t.key)
}

export function masteryPhrase(mastery: MasteryEntry | undefined): string {
  if (!mastery || mastery.mastery === null) return 'Not assessed yet'
  if (mastery.mastery >= 85) return 'Secure'
  if (mastery.mastery >= 70) return 'Developing well'
  if (mastery.mastery >= 50) return 'Needs practice'
  return 'Priority focus'
}

export function revisionDueCount(mastery: Record<string, MasteryEntry>): number {
  return dueRevisionTopics(mastery, new Date(), 99).length
}

export function topicListForSubject(subject: Subject): { key: string; name: string }[] {
  return subject.chapters.flatMap((c) => c.topics.map((t) => ({ key: t.key, name: t.name })))
}
