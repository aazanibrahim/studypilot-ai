import type {
  AchievementRecord,
  Announcement,
  AppState,
  Assignment,
  AttemptMode,
  Classroom,
  CommunityStudent,
  GradeEntry,
  LeaderboardHistory,
  Note,
  PopQuizRuntime,
  Profile,
  QuizAttempt,
  Role,
  StudentData,
  StudySession,
  Subject,
  Task,
} from '../types'
import { defaultAppearance } from './themes'
import { getTopicsForSubject } from './questions'
import { addDays, dateKey, gradeToStage, monthKey, uid } from '../lib/utils'
import { AVATARS } from './avatars'
import { defaultCharacter, defaultShop } from './shop'
import { defaultFeatureAccess } from '../lib/features'

export { AVATARS } from './avatars'

export const SUBJECT_PRESETS: { key: string; name: string; color: string; icon: string; stages: string[] }[] = [
  { key: 'mathematics', name: 'Mathematics', color: '#4f7df0', icon: 'Sigma', stages: ['junior', 'explorer', 'scholar', 'senior'] },
  { key: 'english', name: 'English', color: '#d97852', icon: 'BookOpen', stages: ['junior', 'explorer', 'scholar', 'senior'] },
  { key: 'science', name: 'Science', color: '#36a37e', icon: 'FlaskConical', stages: ['junior', 'explorer', 'scholar'] },
  { key: 'history', name: 'History', color: '#b08343', icon: 'Landmark', stages: ['explorer', 'scholar', 'senior'] },
  { key: 'geography', name: 'Geography', color: '#3b95b8', icon: 'Globe2', stages: ['explorer', 'scholar', 'senior'] },
  { key: 'computing', name: 'Computing', color: '#7c6bd6', icon: 'Code2', stages: ['scholar', 'senior'] },
  { key: 'biology', name: 'Biology', color: '#4a9b60', icon: 'Leaf', stages: ['senior'] },
  { key: 'chemistry', name: 'Chemistry', color: '#c56c3f', icon: 'Atom', stages: ['senior'] },
  { key: 'physics', name: 'Physics', color: '#5476c9', icon: 'Orbit', stages: ['senior'] },
  { key: 'spanish', name: 'Spanish', color: '#d4577b', icon: 'Languages', stages: ['explorer', 'scholar', 'senior'] },
  { key: 'literature', name: 'Literature', color: '#9a6a9f', icon: 'Feather', stages: ['senior'] },
]

function subject(key: string, difficulty: 1 | 2 | 3, goalMinutes: number, chapterTitles?: string[]): Subject {
  const preset = SUBJECT_PRESETS.find((p) => p.key === key) ?? SUBJECT_PRESETS[0]
  const topics = getTopicsForSubject(key)
  const chapters = []
  const per = 2
  for (let i = 0; i < topics.length; i += per) {
    const chunk = topics.slice(i, i + per)
    chapters.push({
      id: uid('ch'),
      title: chapterTitles?.[i / per] ?? `Unit ${i / per + 1}: ${chunk.map((t) => t.name).join(' & ')}`,
      topics: chunk.map((t) => ({ id: uid('tp'), name: t.name, key: t.key, difficulty: t.difficulty })),
    })
  }
  return {
    id: `subject_${key}`,
    key,
    name: preset.name,
    color: preset.color,
    icon: preset.icon,
    difficulty,
    goalMinutes,
    chapters,
  }
}

function atDays(days: number, hour = 18, minute = 0, base = new Date()): string {
  const d = addDays(base, days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

function dateDaysAgo(days: number, hour = 16): string {
  return atDays(-days, hour, 0)
}

function seedAttempt(
  title: string,
  subjectId: string,
  topicKeys: string[],
  correct: number,
  total: number,
  daysAgo: number,
  mode: AttemptMode,
  quizId: string,
  difficulty: 'easy' | 'standard' | 'hard' = 'standard',
  ranked = true,
): QuizAttempt {
  const answers = Array.from({ length: total }, (_, i) => ({
    questionId: `${quizId}_q${i}`,
    topicKey: topicKeys[i % topicKeys.length],
    correct: i < correct,
    given: i < correct ? 'correct' : 'incorrect',
    timeMs: 12000 + ((i * 3571) % 16000),
    difficulty: (i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 3) as 1 | 2 | 3,
  }))
  return {
    id: uid('attempt'),
    title,
    subjectId,
    topicKeys,
    answers,
    score: correct,
    total,
    accuracy: Math.round((correct / total) * 100),
    difficulty,
    questionCount: total,
    completedAt: dateDaysAgo(daysAgo),
    startedAt: dateDaysAgo(daysAgo, 15),
    mode,
    rankedEligible: ranked && total >= 5,
    quizKey: quizId,
    xpEarned: Math.round(correct * 12 + (mode === 'pop' ? 10 : 0)),
    timeLimit: 300,
  }
}

function makeNotes(subjectId: string, pairs: [string, string][]): Note[] {
  return pairs.map(([title, content]) => ({
    id: uid('note'),
    subjectId,
    title,
    content,
    createdAt: dateDaysAgo(9),
    updatedAt: dateDaysAgo(2),
  }))
}

function emptyStudent(): StudentData {
  return {
    subjects: [],
    tasks: [],
    notes: [],
    flashcards: [],
    attempts: [],
    grades: [],
    sessions: [],
    mastery: {},
    notifications: [],
    achievements: [],
    seeQuestionIds: [],
    popQuiz: freshPopQuizRuntime(),
    xp: 0,
    challengeProgress: {},
    shop: defaultShop('fox', 250),
  }
}

export function freshPopQuizRuntime(nextMinutes = 75): PopQuizRuntime {
  return {
    nextAt: new Date(Date.now() + nextMinutes * 60000).toISOString(),
    shownToday: 0,
    dayKey: dateKey(),
    lastShownAt: null,
    skipped: 0,
  }
}

function tasksForMaya(math: Subject, science: Subject, english: Subject, history: Subject): Task[] {
  return [
    {
      id: uid('task'),
      title: 'Algebra practice: solving two-step equations',
      description: 'Complete questions 1–12 in the workbook. Show each step, then check your answers.',
      subjectId: math.id,
      type: 'homework',
      due: atDays(1, 18),
      start: atDays(0, 16),
      estMinutes: 40,
      priority: 2,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(2),
      reminders: [1440, 60],
      assignedBy: 'Mr. Rivera',
    },
    {
      id: uid('task'),
      title: 'Science unit test — Cells & systems',
      description: 'Covers cell structure, specialised cells and transport. A formula-free test with one extended answer.',
      subjectId: science.id,
      type: 'test',
      due: atDays(5, 9),
      estMinutes: 90,
      priority: 3,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(6),
      reminders: [10080, 1440, 30],
      pastPaper: '2025 Autumn Unit 2 (available in teacher resources)',
      rubric: ['Recall: 40%', 'Application: 40%', 'Extended answer: 20%'],
    },
    {
      id: uid('task'),
      title: 'English essay: "A voice worth listening to"',
      description: '800 words. Use two quotations and a clear thesis statement. Submit the draft for peer review on Friday.',
      subjectId: english.id,
      type: 'assignment',
      due: atDays(3, 22),
      estMinutes: 120,
      priority: 3,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(4),
      reminders: [2880, 180],
      rubric: ['Thesis & structure', 'Evidence', 'Expression'],
    },
    {
      id: uid('task'),
      title: 'History revision: Industrial Revolution',
      description: 'Make a timeline of five turning points and write a 5-mark explanation for two of them.',
      subjectId: history.id,
      type: 'revision',
      due: atDays(7, 17),
      estMinutes: 45,
      priority: 1,
      recurrence: 'weekly',
      completed: false,
      createdAt: dateDaysAgo(1),
      reminders: [1440],
    },
    {
      id: uid('task'),
      title: 'Fractions recap quiz',
      description: 'A short refresher from earlier this term.',
      subjectId: math.id,
      type: 'homework',
      due: dateDaysAgo(2, 18),
      estMinutes: 25,
      priority: 1,
      recurrence: 'none',
      completed: true,
      completedAt: dateDaysAgo(2, 16),
      createdAt: dateDaysAgo(8),
      reminders: [],
    },
    {
      id: uid('task'),
      title: 'Reading response: "The Giver"',
      description: 'Two paragraphs about how memory shapes the community.',
      subjectId: english.id,
      type: 'homework',
      due: dateDaysAgo(4, 18),
      estMinutes: 30,
      priority: 1,
      recurrence: 'none',
      completed: true,
      completedAt: dateDaysAgo(4, 17),
      createdAt: dateDaysAgo(9),
      reminders: [],
    },
  ]
}

function tasksForLeo(math: Subject, reading: Subject, science: Subject): Task[] {
  return [
    {
      id: uid('task'),
      title: 'Fraction pizza challenge',
      description: 'Colour the pizza slices and write the fraction. Ask a grown-up to check two answers.',
      subjectId: math.id,
      type: 'homework',
      due: atDays(0, 17),
      estMinutes: 15,
      priority: 2,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(1),
      reminders: [1440, 30],
    },
    {
      id: uid('task'),
      title: 'Read for 10 minutes',
      description: 'Pick any story. Draw your favourite character in the reading log.',
      subjectId: reading.id,
      type: 'homework',
      due: atDays(2, 19),
      estMinutes: 10,
      priority: 1,
      recurrence: 'daily',
      completed: false,
      createdAt: dateDaysAgo(1),
      reminders: [60],
    },
    {
      id: uid('task'),
      title: 'Little science quiz: pushes and pulls',
      description: 'Five picture questions about forces. No time limit.',
      subjectId: science.id,
      type: 'test',
      due: atDays(6, 10),
      estMinutes: 15,
      priority: 2,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(3),
      reminders: [1440],
    },
    {
      id: uid('task'),
      title: 'Number bonds practice',
      description: 'Complete the rainbow sheet.',
      subjectId: math.id,
      type: 'homework',
      due: dateDaysAgo(1, 17),
      estMinutes: 10,
      priority: 1,
      recurrence: 'none',
      completed: true,
      completedAt: dateDaysAgo(1, 16),
      createdAt: dateDaysAgo(4),
      reminders: [],
    },
  ]
}

function tasksForAisha(bio: Subject, chem: Subject, math: Subject, lit: Subject): Task[] {
  return [
    {
      id: uid('task'),
      title: 'Chemistry mock exam — organic & kinetics',
      description: 'Two hours, closed book. Focus on mechanisms and rates. Review the mark scheme afterwards.',
      subjectId: chem.id,
      type: 'exam',
      due: atDays(3, 9),
      estMinutes: 120,
      priority: 3,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(10),
      reminders: [10080, 1440, 30],
      pastPaper: '2024 Paper 2 — question 5 is a strong indicator of exam style',
      rubric: ['MCQ 20%', 'Structured 50%', 'Extended 30%'],
    },
    {
      id: uid('task'),
      title: 'Biology field study report',
      description: 'Analyse quadrat data and evaluate sampling validity. 1,200 words.',
      subjectId: bio.id,
      type: 'assignment',
      due: atDays(2, 22),
      estMinutes: 150,
      priority: 3,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(7),
      reminders: [1440, 180],
      rubric: ['Data analysis', 'Evaluation', 'Scientific vocabulary'],
    },
    {
      id: uid('task'),
      title: 'Maths past paper: mechanics section',
      description: 'Timed section under exam conditions. Mark it using the official scheme and log every error.',
      subjectId: math.id,
      type: 'revision',
      due: atDays(1, 19),
      estMinutes: 75,
      priority: 2,
      recurrence: 'weekly',
      completed: false,
      createdAt: dateDaysAgo(3),
      reminders: [1440, 60],
      pastPaper: 'June 2025 Mechanics — Q4–9',
    },
    {
      id: uid('task'),
      title: 'Literature comparative essay plan',
      description: 'Plan a response comparing ambition in two texts. Thesis + three topic sentences.',
      subjectId: lit.id,
      type: 'homework',
      due: atDays(5, 18),
      estMinutes: 50,
      priority: 2,
      recurrence: 'none',
      completed: false,
      createdAt: dateDaysAgo(2),
      reminders: [1440],
    },
    {
      id: uid('task'),
      title: 'Biology genetics problem set',
      description: 'Complete dihybrid cross problems 1–8.',
      subjectId: bio.id,
      type: 'homework',
      due: dateDaysAgo(3, 18),
      estMinutes: 45,
      priority: 2,
      recurrence: 'none',
      completed: true,
      completedAt: dateDaysAgo(3, 17),
      createdAt: dateDaysAgo(8),
      reminders: [],
    },
    {
      id: uid('task'),
      title: 'Chemistry titration write-up',
      description: 'Complete the analysis and uncertainty section.',
      subjectId: chem.id,
      type: 'assignment',
      due: dateDaysAgo(6, 18),
      estMinutes: 60,
      priority: 2,
      recurrence: 'none',
      completed: true,
      completedAt: dateDaysAgo(5, 18),
      createdAt: dateDaysAgo(12),
      reminders: [],
    },
  ]
}

function seedSessions(subjects: Subject[], pattern: number[], offset = 0): StudySession[] {
  const sessions: StudySession[] = []
  pattern.forEach((minutes, i) => {
    if (!minutes) return
    const subject = subjects[(i + offset) % subjects.length]
    sessions.push({
      id: uid('session'),
      subjectId: subject.id,
      taskId: null,
      minutes,
      date: dateDaysAgo(i, 16),
      mode: i % 3 === 0 ? 'manual' : 'focus',
      focusMinutes: 25,
    })
  })
  return sessions
}

function seedGrades(subjectIds: string[], scores: [number, number, number, number][]): GradeEntry[] {
  return scores.map((s, i) => ({
    id: uid('grade'),
    subjectId: subjectIds[i % subjectIds.length],
    title: ['Unit 1 assessment', 'Mid-unit quiz', 'Project', 'Unit 2 assessment'][Math.floor(i / subjectIds.length) % 4],
    score: s[0],
    max: s[1],
    date: dateDaysAgo(28 - i * 4),
    weight: s[3] / 100,
  }))
}

function seedPopQuiz(): PopQuizRuntime {
  return freshPopQuizRuntime(90)
}

const kindTopics: Record<number, string[]> = {
  3: ['fractions'],
  8: ['algebra'],
  11: ['moles'],
}

function studentProfile(id: string, name: string, avatar: string, grade: number | undefined, mode: 'demo' | 'onboarded' = 'demo'): Profile {
  const g = grade ?? 8
  return {
    id,
    role: 'student',
    displayName: name,
    avatar,
    gradeLevel: grade,
    mode,
    createdAt: new Date().toISOString(),
    preferences: {
      appearance: defaultAppearance('student', grade),
      dashboard: {
        widgets: defaultWidgets('student', grade),
        navStyle: 'sidebar',
        defaultPage: '/',
        showConfetti: true,
        dense: g >= 10,
        startHereDismissed: false,
      },
      study: {
        dailyGoalMinutes: g <= 3 ? 20 : g <= 6 ? 40 : g <= 9 ? 60 : 90,
        dailyGoalMetric: 'minutes',
        dailyGoalCoins: 100,
        dailyGoalQuizzes: 3,
        availableMinutes: { mon: 60, tue: 45, wed: 60, thu: 30, fri: 45, sat: 90, sun: 45 },
        preferredDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
        preferredSubjects: [],
        learningStyles: g <= 3 ? ['play', 'visual'] : ['practice', 'visual'],
        weakTopicKeys: kindTopics[g] ?? [],
        subjectDifficulty: 'balanced',
        quizDifficulty: 'standard',
        quizQuestions: 6,
        quizTimeLimitSeconds: 300,
        quizTimed: true,
        focusMinutes: g <= 3 ? 10 : 25,
        breakMinutes: 5,
        focusTheme: 'calm',
        focusAccent: '#2fa38d',
        ambientSound: 'none',
        ambientVolume: 0.4,
        gradingSystem: 'percentage',
        boundaries: { A: 80, B: 70, C: 60, D: 50 },
        language: 'English',
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '24h',
        weekStart: 'monday',
      },
      ai: {
        explanationLevel: 'grade',
        detail: 'medium',
        tone: 'encouraging',
        recommendationFrequency: 'balanced',
        autoPlan: true,
        adaptive: true,
        questionTypes: ['mcq', 'truefalse', 'multi', 'short', 'math'],
        weakFirst: true,
      },
      notifications: defaultNotifications(grade),
      popQuiz: defaultPopQuiz(grade),
      privacy: {
        communityOptIn: true,
        leaderboardOptIn: true,
        profileVisible: true,
        anonymous: false,
        hideStats: false,
        hideXp: false,
        hideStreak: false,
        hideAchievements: false,
      },
      gamification: { enabled: true, animations: true, challenges: true, ...defaultFeatureAccess(grade, 'student') },
    },
  }
}

export function defaultWidgets(role: Role, grade?: number) {
  if (role === 'student') {
    if (grade && grade <= 3) {
      return [
        { id: 'hero', size: 'wide' as const, hidden: false },
        { id: 'stars', size: 'wide' as const, hidden: false },
        { id: 'today', size: 'wide' as const, hidden: false },
        { id: 'work', size: 'wide' as const, hidden: false },
        { id: 'subjects', size: 'wide' as const, hidden: false },
        { id: 'achievements', size: 'wide' as const, hidden: false },
      ]
    }
    if (grade && grade <= 6) {
      return [
        { id: 'hero', size: 'wide' as const, hidden: false },
        { id: 'stats', size: 'wide' as const, hidden: false },
        { id: 'today', size: 'wide' as const, hidden: false },
        { id: 'work', size: 'md' as const, hidden: false },
        { id: 'weak', size: 'md' as const, hidden: false },
        { id: 'subjects', size: 'wide' as const, hidden: false },
        { id: 'achievements', size: 'md' as const, hidden: false },
        { id: 'leaderboard', size: 'md' as const, hidden: false },
      ]
    }
    return [
      { id: 'hero', size: 'wide' as const, hidden: false },
      { id: 'stats', size: 'wide' as const, hidden: false },
      { id: 'today', size: 'md' as const, hidden: false },
      { id: 'ai', size: 'md' as const, hidden: false },
      { id: 'work', size: 'wide' as const, hidden: false },
      { id: 'mastery', size: 'md' as const, hidden: false },
      { id: 'weak', size: 'md' as const, hidden: false },
      { id: 'subjects', size: 'wide' as const, hidden: false },
      { id: 'calendar', size: 'md' as const, hidden: false },
      { id: 'leaderboard', size: 'md' as const, hidden: false },
      { id: 'achievements', size: 'wide' as const, hidden: false },
      { id: 'quick', size: 'wide' as const, hidden: false },
    ]
  }
  if (role === 'teacher') {
    return [
      { id: 'hero', size: 'wide' as const, hidden: false },
      { id: 'stats', size: 'wide' as const, hidden: false },
      { id: 'today', size: 'md' as const, hidden: false },
      { id: 'ai', size: 'md' as const, hidden: false },
      { id: 'work', size: 'wide' as const, hidden: false },
      { id: 'mastery', size: 'md' as const, hidden: false },
      { id: 'leaderboard', size: 'md' as const, hidden: false },
      { id: 'achievements', size: 'wide' as const, hidden: false },
    ]
  }
  return [
    { id: 'hero', size: 'wide' as const, hidden: false },
    { id: 'stats', size: 'wide' as const, hidden: false },
    { id: 'today', size: 'md' as const, hidden: false },
    { id: 'ai', size: 'md' as const, hidden: false },
    { id: 'work', size: 'wide' as const, hidden: false },
    { id: 'subjects', size: 'md' as const, hidden: false },
    { id: 'achievements', size: 'wide' as const, hidden: false },
    { id: 'calendar', size: 'md' as const, hidden: false },
  ]
}

export function defaultNotifications(grade?: number) {
  const young = Boolean(grade && grade <= 6)
  const base = {
    enabled: true,
    sound: true,
    effects: true,
    clicks: true,
    volume: 0.6,
    quietHours: { enabled: true, start: '21:30', end: '07:00' },
    dnd: false,
    desktop: false,
    categories: {
      homework: { enabled: true, offsets: young ? [60] : [1440, 180] },
      test: { enabled: true, offsets: [1440, 60] },
      exam: { enabled: true, offsets: [10080, 1440, 30] },
      study: { enabled: true, offsets: [15] },
      revision: { enabled: true, offsets: [1440] },
      goal: { enabled: true, offsets: [0] },
      achievement: { enabled: true, offsets: [0] },
      teacher: { enabled: true, offsets: [0] },
      community: { enabled: false, offsets: [0] },
    },
  }
  return base
}

export function defaultPopQuiz(grade?: number) {
  const young = Boolean(grade && grade <= 6)
  return {
    enabled: true,
    mode: 'random' as const,
    frequencyMinutes: young ? 120 : 90,
    randomMin: young ? 90 : 60,
    randomMax: young ? 150 : 120,
    minGapMinutes: young ? 60 : 30,
    maxPerDay: young ? 2 : 4,
    questionCount: young ? 3 : 5,
    difficulty: 'standard' as const,
    subjects: [],
    types: ['mcq', 'truefalse', 'short'] as ('mcq' | 'truefalse' | 'short' | 'multi' | 'math')[],
    timeLimitSeconds: 180,
    sound: true,
    animation: true,
    allowedStart: '07:00',
    allowedEnd: '20:30',
    weakPriority: true,
  }
}

function seedStudentData(kind: 'maya' | 'leo' | 'aisha'): StudentData {
  const data = emptyStudent()
  if (kind === 'maya') {
    const math = subject('mathematics', 2, 120)
    const science = subject('science', 3, 90)
    const english = subject('english', 2, 90)
    const history = subject('history', 2, 60)
    data.subjects = [math, science, english, history]
    data.tasks = tasksForMaya(math, science, english, history)
    data.notes = [
      ...makeNotes(math.id, [
        ['Solving equations — the balance method', 'Whatever you do to one side, do to the other.\n\n2x + 5 = 17\nSubtract 5 → 2x = 12\nDivide by 2 → x = 6\n\nCheck: 2(6)+5 = 17 ✓'],
        ['Geometry: angle facts', 'Angles on a straight line add to 180°.\nAngles in a triangle add to 180°.\nVertically opposite angles are equal.'],
      ]),
      ...makeNotes(science.id, [
        ['Cells: organelles and jobs', 'Nucleus — DNA control centre.\nMitochondria — respiration and energy.\nRibosomes — protein synthesis.\nCell membrane — selective barrier.'],
        ['Diffusion, osmosis, active transport', 'Diffusion: high → low concentration, passive.\nOsmosis: water across a partially permeable membrane.\nActive transport: low → high, needs energy.'],
      ]),
      ...makeNotes(english.id, [
        ['Essay thesis checklist', '1. Answer the question directly.\n2. Take a clear, arguable position.\n3. Preview two or three reasons.\n4. Keep it to one or two sentences.'],
      ]),
    ]
    data.flashcards = [
      { id: uid('card'), subjectId: science.id, topicId: science.chapters[0].topics[0].id, front: 'What does the nucleus do?', back: 'Stores DNA and controls the cell’s activities.', due: dateKey(new Date()), interval: 2, ease: 2.4, reviews: 3, lastReviewed: dateDaysAgo(2), source: 'manual' },
      { id: uid('card'), subjectId: math.id, topicId: math.chapters[0].topics[0].id, front: 'Solve 3x − 4 = 11', back: 'x = 5. Add 4 to both sides → 3x = 15, then divide by 3.', due: dateKey(new Date()), interval: 1, ease: 2.2, reviews: 1, lastReviewed: dateDaysAgo(4), source: 'manual' },
      { id: uid('card'), subjectId: english.id, topicId: english.chapters[0].topics[0].id, front: 'What is a thesis statement?', back: 'The central, arguable claim of an essay, usually in the introduction.', due: dateKey(addDays(new Date(), 2)), interval: 4, ease: 2.5, reviews: 2, source: 'manual' },
    ]
    data.attempts = [
      seedAttempt('Algebra: equations check', math.id, ['algebra'], 3, 6, 1, 'practice', `quiz:${math.id}:algebra:standard:6`, 'standard'),
      seedAttempt('Geometry: area & angles', math.id, ['geometry'], 6, 6, 3, 'pop', `quiz:${math.id}:geometry:standard:6`),
      seedAttempt('Cells and organelles', science.id, ['cells'], 5, 6, 5, 'assigned', `quiz:${science.id}:cells:standard:6`),
      seedAttempt('Algebra: two-step focus', math.id, ['algebra'], 4, 6, 8, 'practice', `quiz:${math.id}:algebra,geometry:standard:6`),
      seedAttempt('Grammar check', english.id, ['grammar'], 5, 6, 11, 'practice', `quiz:${english.id}:grammar:standard:6`),
      seedAttempt('Fractions refresher', math.id, ['fractions'], 6, 6, 14, 'pop', `quiz:${math.id}:fractions:standard:6`),
      seedAttempt('Geometry: Pythagoras', math.id, ['geometry'], 5, 6, 18, 'practice', `quiz:${math.id}:geometry,statistics:standard:6`),
      seedAttempt('Ecosystems', science.id, ['ecosystems'], 4, 6, 22, 'practice', `quiz:${science.id}:ecosystems:standard:6`),
      seedAttempt('Algebra: mixed practice', math.id, ['algebra', 'fractions'], 4, 6, 27, 'assigned', `quiz:${math.id}:algebra,fractions:standard:6`),
      seedAttempt('History: Industrial Revolution', history.id, ['modern'], 5, 6, 30, 'practice', `quiz:${history.id}:modern:standard:6`),
      seedAttempt('Reading: inference', english.id, ['reading'], 3, 5, 35, 'practice', `quiz:${english.id}:reading:standard:5`),
      seedAttempt('Geometry warm-up', math.id, ['geometry'], 6, 6, 47, 'pop', `quiz:${math.id}:geometry,algebra:easy:5`, 'easy', false),
    ]
    data.grades = [
      { id: uid('grade'), subjectId: math.id, title: 'Algebra unit test', score: 62, max: 100, date: dateDaysAgo(6), weight: 0.3 },
      { id: uid('grade'), subjectId: math.id, title: 'Geometry project', score: 88, max: 100, date: dateDaysAgo(14), weight: 0.2 },
      { id: uid('grade'), subjectId: math.id, title: 'Fractions quiz', score: 75, max: 100, date: dateDaysAgo(25), weight: 0.15 },
      { id: uid('grade'), subjectId: science.id, title: 'Cells assessment', score: 84, max: 100, date: dateDaysAgo(8), weight: 0.3 },
      { id: uid('grade'), subjectId: science.id, title: 'Practical write-up', score: 78, max: 100, date: dateDaysAgo(19), weight: 0.2 },
      { id: uid('grade'), subjectId: english.id, title: 'Poetry analysis', score: 81, max: 100, date: dateDaysAgo(11), weight: 0.25 },
      { id: uid('grade'), subjectId: english.id, title: 'Reading response', score: 70, max: 100, date: dateDaysAgo(21), weight: 0.15 },
      { id: uid('grade'), subjectId: history.id, title: 'Medieval inquiry', score: 86, max: 100, date: dateDaysAgo(16), weight: 0.25 },
    ]
    data.sessions = seedSessions(data.subjects, [25, 45, 0, 30, 50, 25, 60, 20, 0, 40, 30, 55, 25, 0, 35, 45, 20, 60, 0, 30, 25, 40], 1)
    data.xp = 2380
    data.achievements = [
      { id: 'first_steps', unlockedAt: dateDaysAgo(40) },
      { id: 'streak_7', unlockedAt: dateDaysAgo(12) },
      { id: 'focus_five', unlockedAt: dateDaysAgo(9) },
      { id: 'perfect_score', unlockedAt: dateDaysAgo(14) },
    ]
  } else if (kind === 'leo') {
    const math = subject('mathematics', 1, 20, ['Numbers to 100', 'Shapes & fractions'])
    const reading = subject('english', 1, 20, ['Story time', 'Words & sounds'])
    const science = subject('science', 1, 20, ['Pushes & pulls', 'Living things'])
    data.subjects = [math, reading, science]
    data.tasks = tasksForLeo(math, reading, science)
    data.notes = makeNotes(reading.id, [
      ['My reading log', 'Monday: The Hungry Caterpillar — I liked the butterfly at the end.\nTuesday: Room on the Broom — my favourite word was "whoosh".'],
      ['New words I learned', 'Enormous — very, very big.\nCurious — wanting to know more.\nDelighted — very happy.'],
    ])
    data.flashcards = [
      { id: uid('card'), subjectId: math.id, topicId: math.chapters[0].topics[0].id, front: 'What is 1/2 of 10?', back: '5', due: dateKey(new Date()), interval: 1, ease: 2.3, reviews: 1, source: 'manual' },
      { id: uid('card'), subjectId: reading.id, topicId: reading.chapters[0].topics[0].id, front: 'What does "enormous" mean?', back: 'Very, very big!', due: dateKey(new Date()), interval: 2, ease: 2.4, reviews: 2, source: 'manual' },
    ]
    data.attempts = [
      seedAttempt('Fractions: halves and quarters', math.id, ['fractions'], 5, 5, 2, 'pop', `quiz:${math.id}:fractions:standard:5`),
      seedAttempt('Reading: story detective', reading.id, ['reading'], 4, 5, 4, 'practice', `quiz:${reading.id}:reading:standard:5`),
      seedAttempt('Pushes and pulls', science.id, ['forces'], 5, 5, 7, 'assigned', `quiz:${science.id}:forces:standard:5`),
      seedAttempt('Fractions: thirds', math.id, ['fractions'], 4, 5, 10, 'practice', `quiz:${math.id}:fractions,percentages:standard:5`),
      seedAttempt('Word sounds', reading.id, ['grammar'], 4, 5, 15, 'pop', `quiz:${reading.id}:grammar:standard:5`),
      seedAttempt('Shape hunt', math.id, ['geometry'], 5, 5, 21, 'practice', `quiz:${math.id}:geometry:standard:5`),
    ]
    data.grades = [
      { id: uid('grade'), subjectId: math.id, title: 'Star maths check', score: 8, max: 10, date: dateDaysAgo(5), weight: 0.3 },
      { id: uid('grade'), subjectId: reading.id, title: 'Reading aloud', score: 9, max: 10, date: dateDaysAgo(9), weight: 0.2 },
      { id: uid('grade'), subjectId: science.id, title: 'Forces picture quiz', score: 7, max: 10, date: dateDaysAgo(13), weight: 0.2 },
    ]
    data.sessions = seedSessions(data.subjects, [10, 15, 0, 10, 20, 10, 15, 0, 10, 15, 20, 0, 10], 0)
    data.xp = 740
    data.achievements = [
      { id: 'first_steps', unlockedAt: dateDaysAgo(22) },
      { id: 'streak_3', unlockedAt: dateDaysAgo(8) },
      { id: 'perfect_score', unlockedAt: dateDaysAgo(7) },
    ]
    data.popQuiz = seedPopQuiz()
  } else {
    const bio = subject('biology', 3, 120, ['Cell biology', 'Genetics & variation', 'Ecology'])
    const chem = subject('chemistry', 3, 120, ['Atomic structure', 'Bonding', 'Organic chemistry'])
    const math = subject('mathematics', 3, 120, ['Pure algebra', 'Geometry', 'Statistics & mechanics'])
    const lit = subject('literature', 3, 60, ['Comparative analysis', 'Poetry', 'Shakespeare'])
    const cs = subject('computing', 2, 60)
    data.subjects = [bio, chem, math, lit, cs]
    data.tasks = tasksForAisha(bio, chem, math, lit)
    data.notes = [
      ...makeNotes(bio.id, [
        ['Genetics: key definitions', 'Allele — alternative form of a gene.\nGenotype — genetic makeup.\nPhenotype — observable characteristic.\nHomozygous — two identical alleles.'],
        ['Sampling & validity', 'Random sampling reduces bias.\nQuadrat size must suit the organism.\nRepeat samples to improve reliability — not validity. Validity is whether you measure what you intend to.'],
      ]),
      ...makeNotes(chem.id, [
        ['Organic mechanisms', 'Nucleophilic substitution: hydroxide + halogenoalkane → alcohol + halide ion.\nConditions: aqueous, warm.\nRate depends on C–X bond strength.'],
        ['Kinetics quick sheet', 'Rate = change in concentration / time.\nHigher temperature → more collisions above activation energy.\nCatalyst lowers Ea.'],
      ]),
      ...makeNotes(math.id, [
        ['Mechanics error log', 'Q4: forgot to resolve vertically.\nQ6: sign error when integrating.\nQ8: lost a mark for missing units.\nFix: write the model before calculations.'],
      ]),
    ]
    data.flashcards = [
      { id: uid('card'), subjectId: chem.id, topicId: chem.chapters[1].topics[0].id, front: 'What is the rate equation for a first-order reaction?', back: 'rate = k[A]', due: dateKey(new Date()), interval: 2, ease: 2.3, reviews: 4, source: 'manual' },
      { id: uid('card'), subjectId: bio.id, topicId: bio.chapters[1].topics[0].id, front: 'Define phenotype', back: 'The observable characteristics resulting from genotype and environment.', due: dateKey(new Date()), interval: 1, ease: 2.4, reviews: 2, source: 'manual' },
      { id: uid('card'), subjectId: math.id, topicId: math.chapters[1].topics[0].id, front: 'State the quadratic formula', back: 'x = (−b ± √(b² − 4ac)) / 2a', due: dateKey(new Date()), interval: 3, ease: 2.3, reviews: 3, source: 'manual' },
    ]
    data.attempts = [
      seedAttempt('Kinetics & rates', chem.id, ['reactions'], 8, 10, 1, 'practice', `quiz:${chem.id}:reactions:hard:10`, 'hard'),
      seedAttempt('Genetics problem set', bio.id, ['genetics'], 7, 8, 4, 'assigned', `quiz:${bio.id}:genetics:hard:8`, 'hard'),
      seedAttempt('Organic mechanisms', chem.id, ['bonding'], 6, 8, 6, 'practice', `quiz:${chem.id}:bonding:hard:8`, 'hard'),
      seedAttempt('Calculus: chain rule', math.id, ['calculus'], 5, 6, 9, 'practice', `quiz:${math.id}:calculus:hard:6`, 'hard'),
      seedAttempt('Ecology & sampling', bio.id, ['ecology'], 7, 8, 12, 'pop', `quiz:${bio.id}:ecology:hard:8`, 'hard'),
      seedAttempt('Moles calculations', chem.id, ['moles'], 6, 8, 15, 'practice', `quiz:${chem.id}:moles:hard:8`, 'hard'),
      seedAttempt('Poetry comparison', lit.id, ['poetry'], 5, 6, 18, 'assigned', `quiz:${lit.id}:poetry:standard:6`),
      seedAttempt('Algebra: quadratics', math.id, ['algebra'], 4, 6, 22, 'practice', `quiz:${math.id}:algebra:hard:6`, 'hard'),
      seedAttempt('Cells & transport', bio.id, ['cells'], 6, 6, 26, 'practice', `quiz:${bio.id}:cells:standard:6`),
      seedAttempt('Networks & protocols', cs.id, ['networks'], 5, 6, 31, 'practice', `quiz:${cs.id}:networks:standard:6`),
      seedAttempt('Shakespeare analysis', lit.id, ['shakespeare'], 4, 6, 36, 'practice', `quiz:${lit.id}:shakespeare:standard:6`),
      seedAttempt('Electricity fundamentals', chem.id, ['moles'], 8, 10, 41, 'pop', `quiz:${chem.id}:moles:hard:10`, 'hard'),
      seedAttempt('Chemistry retrieval', chem.id, ['atoms'], 7, 8, 55, 'practice', `quiz:${chem.id}:atoms:standard:8`),
    ]
    data.grades = [
      { id: uid('grade'), subjectId: bio.id, title: 'Genetics test', score: 88, max: 100, date: dateDaysAgo(12), weight: 0.3 },
      { id: uid('grade'), subjectId: bio.id, title: 'Field report draft', score: 82, max: 100, date: dateDaysAgo(28), weight: 0.2 },
      { id: uid('grade'), subjectId: chem.id, title: 'Kinetics assessment', score: 76, max: 100, date: dateDaysAgo(9), weight: 0.3 },
      { id: uid('grade'), subjectId: chem.id, title: 'Titration practical', score: 90, max: 100, date: dateDaysAgo(24), weight: 0.2 },
      { id: uid('grade'), subjectId: math.id, title: 'Mechanics paper', score: 71, max: 100, date: dateDaysAgo(7), weight: 0.35 },
      { id: uid('grade'), subjectId: math.id, title: 'Pure maths test', score: 79, max: 100, date: dateDaysAgo(31), weight: 0.25 },
      { id: uid('grade'), subjectId: lit.id, title: 'Comparative essay', score: 86, max: 100, date: dateDaysAgo(18), weight: 0.3 },
      { id: uid('grade'), subjectId: cs.id, title: 'Programming project', score: 93, max: 100, date: dateDaysAgo(35), weight: 0.25 },
    ]
    data.sessions = seedSessions(data.subjects, [45, 60, 0, 50, 70, 35, 90, 45, 0, 60, 40, 75, 25, 55, 0, 80, 60, 45, 90, 30, 50, 65, 0, 40, 55], 0)
    data.xp = 6120
    data.achievements = [
      { id: 'first_steps', unlockedAt: dateDaysAgo(70) },
      { id: 'streak_7', unlockedAt: dateDaysAgo(21) },
      { id: 'focus_five', unlockedAt: dateDaysAgo(17) },
      { id: 'focus_twenty', unlockedAt: dateDaysAgo(6) },
      { id: 'perfect_score', unlockedAt: dateDaysAgo(26) },
      { id: 'quiz_25', unlockedAt: dateDaysAgo(10) },
    ]
  }
  const unread: AppNotificationSeed[] = kind === 'leo'
    ? [
        { kind: 'achievement', category: 'achievement', title: 'You earned a new star!', body: 'Perfect Score on Fractions: halves and quarters. Keep shining!', hoursAgo: 5, dedupeKey: 'seed_leo_star' },
        { kind: 'reminder', category: 'homework', title: 'Fraction pizza challenge is due today', body: '15 minutes is plenty. You have got this!', hoursAgo: 2, dedupeKey: 'seed_leo_task' },
      ]
    : [
        { kind: 'reminder', category: 'homework', title: 'Algebra practice due tomorrow', body: 'A 40-minute task. Start with question 1 and show each step.', hoursAgo: 3, dedupeKey: `seed_${kind}_hw` },
        { kind: 'teacher', category: 'teacher', title: 'Mr. Rivera added exam guidance', body: 'A mark scheme and past paper hint are now attached to your science test.', hoursAgo: 8, dedupeKey: `seed_${kind}_teacher` },
        { kind: 'achievement', category: 'achievement', title: 'Achievement unlocked: Focus Master', body: 'You completed five focused study sessions. That is real momentum.', hoursAgo: 26, dedupeKey: `seed_${kind}_ach` },
      ]
  data.notifications = unread.map((n) => ({
    id: uid('notif'),
    kind: n.kind as AppNotification['kind'],
    category: n.category as AppNotification['category'],
    title: n.title,
    body: n.body,
    at: new Date(Date.now() - n.hoursAgo * 3600000).toISOString(),
    read: false,
    dedupeKey: n.dedupeKey,
    actionPath: n.category === 'homework' ? '/work' : n.category === 'achievement' ? '/achievements' : undefined,
  }))
  if (kind === 'maya') {
    data.shop = defaultShop('fox', 1250)
  } else if (kind === 'leo') {
    data.shop = defaultShop('rocket', 180)
  } else {
    data.shop = defaultShop('owl', 1050)
    data.shop.ownedAvatars = ['owl', 'dragon']
    data.shop.ownedItems = ['character_unlock', 'base_scientist', 'hat_graduate', 'accessory_book', 'background_space', 'gallery_pass', 'avatar:dragon']
    data.shop.character = { ...defaultCharacter('Aisha', '#f2b64c'), baseId: 'scientist', hatId: 'graduate', accessoryId: 'book', backgroundId: 'space' }
  }
  return data
}

type AppNotification = StudentData['notifications'][number]
interface AppNotificationSeed {
  kind: string
  category: string
  title: string
  body: string
  hoursAgo: number
  dedupeKey: string
}

function baseState(): AppState {
  return {
    version: 3,
    activeProfileId: '',
    profiles: [],
    students: {},
    community: [],
    history: [],
    classrooms: [],
    assignments: [],
    announcements: [],
    firedReminders: [],
    lastLeaderboardMonth: monthKey(),
    settingsVersion: 1,
    parentControls: {},
  }
}

export function seedAppState(): AppState {
  const state = baseState()

  const maya = studentProfile('maya', 'Maya Chen', 'fox', 8)
  const leo = studentProfile('leo', 'Leo Chen', 'rocket', 3)
  const aisha = studentProfile('aisha', 'Aisha Bello', 'owl', 11)
  const teacher = studentProfile('rivera', 'Daniel Rivera', 'panda', undefined)
  teacher.role = 'teacher'
  teacher.title = 'Science & Maths Teacher'
  teacher.classroomIds = ['class_8b', 'class_3a', 'class_11c']
  teacher.preferences.appearance = defaultAppearance('teacher')
  teacher.preferences.dashboard.widgets = defaultWidgets('teacher')
  teacher.preferences.notifications = defaultNotifications()
  teacher.preferences.study.dailyGoalMinutes = 45
  teacher.preferences.study.focusMinutes = 30
  teacher.teacherPrefs = {
    defaultClassroomId: 'class_8b',
    defaultAssignmentType: 'homework',
    defaultDueDays: 3,
    defaultDueTime: '18:00',
    notifyStudents: true,
  }
  const parent = studentProfile('jordan', 'Jordan Chen', 'turtle', undefined)
  parent.role = 'parent'
  parent.title = 'Parent of Maya & Leo'
  parent.linkedChildren = ['maya', 'leo']
  parent.reportPrefs = { weekly: true, monthly: true, includeGrades: true, includeQuizzes: true, includeStudyTime: true, includeRecommendations: true }
  parent.preferences.appearance = defaultAppearance('parent')
  parent.preferences.dashboard.widgets = defaultWidgets('parent')
  parent.preferences.notifications = defaultNotifications()
  parent.preferences.study.dailyGoalMinutes = 15

  state.profiles = [maya, leo, aisha, teacher, parent]
  state.activeProfileId = 'maya'
  state.students.maya = seedStudentData('maya')
  state.students.leo = seedStudentData('leo')
  state.students.aisha = seedStudentData('aisha')
  state.students.rivera = emptyStudent()
  state.students.jordan = emptyStudent()
  const teacherNow = Date.now()
  state.students.rivera.notifications = [
    { id: uid('notif'), kind: 'system', category: 'teacher', title: 'Cells & systems quiz submissions are in', body: '17 of 24 students have submitted the revision quiz. Two support signals are waiting in class analytics.', at: new Date(teacherNow - 2 * 3600000).toISOString(), read: false, dedupeKey: 'seed_teacher_submissions', actionPath: '/classroom' },
    { id: uid('notif'), kind: 'system', category: 'test', title: '8B science test tomorrow morning', body: 'Unit 2 test due at 09:00. Revision resources are attached from the previous lesson.', at: new Date(teacherNow - 5 * 3600000).toISOString(), read: false, dedupeKey: 'seed_teacher_exam', actionPath: '/assignments' },
    { id: uid('notif'), kind: 'system', category: 'study', title: 'Weekly class brief is ready', body: 'Ecosystems remains the weakest class topic at 63%. A targeted revision task is suggested.', at: new Date(teacherNow - 26 * 3600000).toISOString(), read: true, dedupeKey: 'seed_teacher_brief', actionPath: '/analytics' },
  ]
  state.students.jordan.notifications = [
    { id: uid('notif'), kind: 'system', category: 'homework', title: "Maya's algebra practice is due tomorrow", body: 'A 40-minute task. A calm check-in tonight is enough; the plan is already adjusted around it.', at: new Date(teacherNow - 3 * 3600000).toISOString(), read: false, dedupeKey: 'seed_parent_maya_hw', actionPath: '/children' },
    { id: uid('notif'), kind: 'system', category: 'test', title: "Maya's science test is in 5 days", body: 'Cells and systems. You can preview the shared deadline in the family calendar.', at: new Date(teacherNow - 8 * 3600000).toISOString(), read: false, dedupeKey: 'seed_parent_maya_test', actionPath: '/children' },
    { id: uid('notif'), kind: 'system', category: 'achievement', title: "Leo earned a new star", body: 'Perfect Score on Fractions. The weekly report includes a suggestion for keeping the momentum gentle.', at: new Date(teacherNow - 27 * 3600000).toISOString(), read: true, dedupeKey: 'seed_parent_leo_star', actionPath: '/reports' },
  ]

  state.community = [
    { id: 'c_priya', name: 'Priya N.', avatar: 'butterfly', gradeLevel: 8, classroomId: 'class_8b', xp: 4310, streak: 16, badges: ['streak_7', 'quiz_25', 'perfect_score'], monthlyQuizCount: 9, accuracy: 91, subjectCounts: { subject_mathematics: 3, subject_science: 4, subject_english: 2 }, previousMonthQuizzes: 7 },
    { id: 'c_noah', name: 'Noah K.', avatar: 'octopus', gradeLevel: 8, classroomId: 'class_8b', xp: 3890, streak: 9, badges: ['streak_7', 'focus_five'], monthlyQuizCount: 7, accuracy: 87, subjectCounts: { subject_mathematics: 4, subject_science: 2, subject_history: 1 }, previousMonthQuizzes: 8 },
    { id: 'c_zara', name: 'Zara M.', avatar: 'unicorn', gradeLevel: 3, classroomId: 'class_3a', xp: 980, streak: 11, badges: ['streak_3', 'perfect_score'], monthlyQuizCount: 6, accuracy: 94, subjectCounts: { subject_mathematics: 3, subject_english: 3 }, previousMonthQuizzes: 5 },
    { id: 'c_liam', name: 'Liam O.', avatar: 'lion', gradeLevel: 11, classroomId: 'class_11c', xp: 7040, streak: 21, badges: ['quiz_25', 'streak_7', 'focus_twenty'], monthlyQuizCount: 11, accuracy: 93, subjectCounts: { subject_chemistry: 5, subject_biology: 4, subject_physics: 2 }, previousMonthQuizzes: 10 },
    { id: 'c_sofia', name: 'Sofia R.', avatar: 'penguin', gradeLevel: 11, classroomId: 'class_11c', xp: 6580, streak: 8, badges: ['perfect_score', 'focus_five'], monthlyQuizCount: 8, accuracy: 95, subjectCounts: { subject_biology: 4, subject_chemistry: 2, subject_literature: 2 }, previousMonthQuizzes: 9 },
    { id: 'c_ben', name: 'Ben T.', avatar: 'turtle', gradeLevel: 8, classroomId: 'class_8b', xp: 3010, streak: 4, badges: ['focus_five'], monthlyQuizCount: 5, accuracy: 84, subjectCounts: { subject_science: 3, subject_mathematics: 2 }, previousMonthQuizzes: 4 },
    { id: 'c_amara', name: 'Amara J.', avatar: 'bee', gradeLevel: 8, classroomId: 'class_8b', xp: 3570, streak: 13, badges: ['streak_7', 'quiz_25'], monthlyQuizCount: 8, accuracy: 89, subjectCounts: { subject_english: 3, subject_science: 3, subject_mathematics: 2 }, previousMonthQuizzes: 6 },
    { id: 'c_theo', name: 'Theo W.', avatar: 'whale', gradeLevel: 11, classroomId: 'class_11c', xp: 5230, streak: 6, badges: ['focus_five', 'quiz_25'], monthlyQuizCount: 7, accuracy: 88, subjectCounts: { subject_physics: 3, subject_mathematics: 4 }, previousMonthQuizzes: 8 },
    { id: 'c_ivy', name: 'Ivy S.', avatar: 'fox', gradeLevel: 3, classroomId: 'class_3a', xp: 620, streak: 5, badges: ['streak_3'], monthlyQuizCount: 3, accuracy: 90, subjectCounts: { subject_english: 2, subject_mathematics: 1 }, previousMonthQuizzes: 2 },
    { id: 'c_omar', name: 'Omar H.', avatar: 'owl', gradeLevel: 11, classroomId: 'class_11c', xp: 6890, streak: 18, badges: ['quiz_25', 'streak_7', 'perfect_score'], monthlyQuizCount: 10, accuracy: 90, subjectCounts: { subject_chemistry: 4, subject_mathematics: 3, subject_biology: 3 }, previousMonthQuizzes: 12 },
    { id: 'c_grace', name: 'Grace L.', avatar: 'panda', gradeLevel: 8, classroomId: 'class_8b', xp: 2740, streak: 3, badges: [], monthlyQuizCount: 2, accuracy: 82, subjectCounts: { subject_history: 1, subject_english: 1 }, previousMonthQuizzes: 3 },
    { id: 'c_kai', name: 'Kai D.', avatar: 'rocket', gradeLevel: 3, classroomId: 'class_3a', xp: 450, streak: 2, badges: [], monthlyQuizCount: 1, accuracy: 80, subjectCounts: { subject_science: 1 }, previousMonthQuizzes: 1 },
  ]

  state.classrooms = [
    {
      id: 'class_8b',
      name: '8B Science',
      subjectId: 'subject_science',
      subjectName: 'Science',
      gradeLevel: 8,
      teacherId: 'rivera',
      studentIds: ['maya', 'c_priya', 'c_noah', 'c_ben', 'c_amara', 'c_grace'],
      topics: [
        { name: 'Cells & systems', mastery: 71 },
        { name: 'Forces & motion', mastery: 84 },
        { name: 'Ecosystems', mastery: 63 },
        { name: 'Matter', mastery: 78 },
        { name: 'Energy', mastery: 69 },
      ],
      nextDeadline: atDays(1, 18),
    },
    {
      id: 'class_3a',
      name: '3A Discovery',
      subjectId: 'subject_science',
      subjectName: 'Science',
      gradeLevel: 3,
      teacherId: 'rivera',
      studentIds: ['leo', 'c_zara', 'c_ivy', 'c_kai'],
      topics: [
        { name: 'Pushes & pulls', mastery: 86 },
        { name: 'Living things', mastery: 79 },
        { name: 'Materials', mastery: 68 },
      ],
      nextDeadline: atDays(6, 10),
    },
    {
      id: 'class_11c',
      name: '11C Biology',
      subjectId: 'subject_biology',
      subjectName: 'Biology',
      gradeLevel: 11,
      teacherId: 'rivera',
      studentIds: ['aisha', 'c_liam', 'c_sofia', 'c_theo', 'c_omar'],
      topics: [
        { name: 'Genetics', mastery: 74 },
        { name: 'Cell biology', mastery: 82 },
        { name: 'Ecology', mastery: 66 },
        { name: 'Human physiology', mastery: 71 },
      ],
      nextDeadline: atDays(2, 22),
    },
  ]

  state.assignments = [
    { id: 'a1', classroomId: 'class_8b', title: 'Cells & systems revision quiz', type: 'homework', due: atDays(3, 18), createdAt: dateDaysAgo(3), subjectId: 'subject_science', instructions: 'Ten questions focused on organelles and transport. Use your notes, then review explanations.', status: 'active', submissions: 17 },
    { id: 'a2', classroomId: 'class_8b', title: 'Unit 2 test — Cells & systems', type: 'test', due: atDays(5, 9), createdAt: dateDaysAgo(6), subjectId: 'subject_science', instructions: 'Closed book. One extended answer on specialised cells.', status: 'active', submissions: 0 },
    { id: 'a3', classroomId: 'class_11c', title: 'Ecology sampling analysis', type: 'homework', due: atDays(2, 22), createdAt: dateDaysAgo(2), subjectId: 'subject_biology', instructions: 'Analyse the quadrat data. Evaluate validity and reliability separately.', status: 'active', submissions: 9 },
    { id: 'a4', classroomId: 'class_3a', title: 'Pushes and pulls picture quiz', type: 'homework', due: atDays(6, 10), createdAt: dateDaysAgo(1), subjectId: 'subject_science', instructions: 'Five picture questions. No timer — take your time!', status: 'active', submissions: 4 },
    { id: 'a5', classroomId: 'class_11c', title: 'Genetics problem set', type: 'homework', due: dateDaysAgo(2), createdAt: dateDaysAgo(9), subjectId: 'subject_biology', instructions: 'Dihybrid crosses, questions 1–8.', status: 'closed', submissions: 22 },
  ]

  state.announcements = [
    { id: 'an1', classroomId: 'class_8b', title: 'Science test: revision resources posted', body: 'I have added a mark-scheme hint and the 2025 Autumn paper. Focus on cell transport — that is where the class lost the most marks last time.', createdAt: dateDaysAgo(1) },
    { id: 'an2', classroomId: 'class_11c', title: 'Field report clinic on Thursday', body: 'Bring your draft data analysis. We will check validity and reliability line by line. No need to have finished the whole report.', createdAt: dateDaysAgo(2) },
    { id: 'an3', classroomId: 'class_3a', title: 'Fraction pizza challenge', body: 'A tiny 15-minute activity tonight. Colouring counts as maths when you label the fractions!', createdAt: dateDaysAgo(1) },
  ]

  const current = monthKey()
  const prev = monthKey(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 1, 1)))
  state.history = [
    {
      month: prev,
      entries: [
        { studentId: 'c_liam', name: 'Liam O.', avatar: 'lion', gradeLevel: 11, className: '11C Biology', quizzes: 10, accuracy: 92 },
        { studentId: 'c_omar', name: 'Omar H.', avatar: 'owl', gradeLevel: 11, className: '11C Biology', quizzes: 9, accuracy: 90 },
        { studentId: 'c_priya', name: 'Priya N.', avatar: 'butterfly', gradeLevel: 8, className: '8B Science', quizzes: 7, accuracy: 90 },
        { studentId: 'c_noah', name: 'Noah K.', avatar: 'octopus', gradeLevel: 8, className: '8B Science', quizzes: 7, accuracy: 86 },
        { studentId: 'aisha', name: 'Aisha Bello', avatar: 'owl', gradeLevel: 11, className: '11C Biology', quizzes: 6, accuracy: 91 },
        { studentId: 'c_sofia', name: 'Sofia R.', avatar: 'penguin', gradeLevel: 11, className: '11C Biology', quizzes: 6, accuracy: 94 },
        { studentId: 'maya', name: 'Maya Chen', avatar: 'fox', gradeLevel: 8, className: '8B Science', quizzes: 4, accuracy: 89 },
        { studentId: 'leo', name: 'Leo Chen', avatar: 'rocket', gradeLevel: 3, className: '3A Discovery', quizzes: 3, accuracy: 93 },
      ],
    },
    {
      month: monthKey(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 2, 1))),
      entries: [
        { studentId: 'c_priya', name: 'Priya N.', avatar: 'butterfly', gradeLevel: 8, className: '8B Science', quizzes: 8, accuracy: 89 },
        { studentId: 'c_sofia', name: 'Sofia R.', avatar: 'penguin', gradeLevel: 11, className: '11C Biology', quizzes: 7, accuracy: 93 },
        { studentId: 'maya', name: 'Maya Chen', avatar: 'fox', gradeLevel: 8, className: '8B Science', quizzes: 5, accuracy: 86 },
        { studentId: 'c_theo', name: 'Theo W.', avatar: 'whale', gradeLevel: 11, className: '11C Biology', quizzes: 5, accuracy: 85 },
        { studentId: 'leo', name: 'Leo Chen', avatar: 'rocket', gradeLevel: 3, className: '3A Discovery', quizzes: 2, accuracy: 90 },
      ],
    },
  ]

  state.lastLeaderboardMonth = current
  return state
}

export function emptyStudentData(): StudentData {
  return emptyStudent()
}

export function createProfile(input: {
  role: Role
  name: string
  avatar: string
  grade?: number
  subjects?: string[]
}): { profile: Profile; student: StudentData } {
  const id = uid('profile')
  const profile = studentProfile(id, input.name, input.avatar, input.grade ?? (input.role === 'student' ? 8 : 0), 'onboarded')
  profile.role = input.role
  if (input.role !== 'student') {
    profile.gradeLevel = undefined
    profile.preferences.appearance = defaultAppearance(input.role)
    profile.preferences.dashboard.widgets = defaultWidgets(input.role)
  }
  const student = emptyStudent()
  student.shop = defaultShop(input.avatar, input.role === 'student' ? 250 : 0)
  if (input.role === 'student') {
    const presets = (input.subjects?.length ? input.subjects : ['mathematics', 'english', 'science'])
      .map((k) => SUBJECT_PRESETS.find((p) => p.key === k))
      .filter(Boolean)
    student.subjects = presets.map((p) => subject(p!.key, 2, 60))
    student.popQuiz = freshPopQuizRuntime(45)
    // Give a brand-new learner a tiny, honest starter record so the analytics
    // can explain what is "not assessed yet" instead of inventing mastery.
    student.notifications = [
      {
        id: uid('notif'),
        kind: 'system',
        category: 'study',
        title: 'Your study space is ready',
        body: 'Add a task or take a starter quiz. Mastery stays "not assessed" until there is real evidence.',
        at: new Date().toISOString(),
        read: false,
        dedupeKey: `welcome_${id}`,
        actionPath: '/learn',
      },
    ]
  }
  return { profile, student }
}

export function createTeacherProfile(name = 'New Teacher', avatar = 'panda'): { profile: Profile; student: StudentData } {
  return createProfile({ role: 'teacher', name, avatar })
}

export function createParentProfile(name = 'New Parent', avatar = 'turtle'): { profile: Profile; student: StudentData } {
  return createProfile({ role: 'parent', name, avatar })
}

export function achievementSeed(record: AchievementRecord): boolean {
  return Boolean(record?.id)
}

export function stageOf(profile: Profile) {
  return gradeToStage(profile.gradeLevel)
}
