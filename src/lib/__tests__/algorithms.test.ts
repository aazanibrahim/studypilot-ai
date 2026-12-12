import { describe, expect, it } from 'vitest'
import type { AppState, MasteryEntry, Profile, QuizQuestion, StudentData, Task } from '../../types'
import { computeMastery, masteryFromEvidence, subjectMastery, weakTopics } from '../mastery'
import { answersMatch, dateKey, monthKey, normalizeAnswer } from '../utils'
import { buildAttempt, isRankedEligible, scoreAnswers } from '../quiz'
import { buildQuiz } from '../../data/questions'
import { computePriorities, studyBudget, studyStreak } from '../priority'
import { dueReminders, reminderSchedule, withinQuietHours, categoryForTask } from '../reminders'
import { archiveFromLeaderboard, computeLeaderboard, MIN_RANKED_QUESTIONS, RANK_PASS, summariseRankedAttempts } from '../leaderboard'
import { predictGrade, weightedAverage, letterGrade } from '../grades'
import { seedAppState } from '../../data/seed'
import { defaultNotifications, defaultPopQuiz } from '../../data/seed'
import { generateFlashcards, generateQuizDraft, summariseText } from '../ai'
import { draftToTask, importTaskData, parseDuePhrase, parseTaskCsv, parseTaskJson, parseTaskText, type TaskImportDefaults } from '../taskImport'
import { fileToTaskAttachment, imageSizeLabel, taskAttachmentTotalBytes } from '../taskImages'
import { dailyGoalProgress, dailyGoalTargetLabel, difficultyCoinMultiplier, focusLockProgress, quizCoinReward, streakMultiplier } from '../economy'
import { focusTargetLabel, normaliseWebsite } from '../../data/focusTargets'
import { normaliseState } from '../storage'
import { CHARACTER_SETS, defaultCharacter, defaultShop, hasGalleryPass, isAvatarOwned, ownsItem, ownedCharacterOption, characterUnlocked, SHOP_ITEMS, shopItem } from '../../data/shop'

const now = new Date('2026-12-11T10:00:00Z')

function attempt(overrides: Partial<import('../../types').QuizAttempt> = {}): import('../../types').QuizAttempt {
  return {
    id: `a_${Math.random()}`,
    title: 'Test quiz',
    subjectId: 'subject_mathematics',
    topicKeys: ['algebra'],
    answers: Array.from({ length: 6 }, (_, i) => ({ questionId: `q${i}`, topicKey: 'algebra', correct: i < 5, given: 'x', timeMs: 1000, difficulty: 2 as const })),
    score: 5,
    total: 6,
    accuracy: 83,
    difficulty: 'standard',
    questionCount: 6,
    completedAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    mode: 'practice',
    rankedEligible: true,
    quizKey: `quiz:${Math.random()}`,
    xpEarned: 60,
    ...overrides,
  }
}

describe('mastery engine', () => {
  it('does not label a topic with fewer than 3 answers', () => {
    expect(masteryFromEvidence([{ correct: true, weight: 1, date: now.getTime(), difficulty: 2, recent: true }]).mastery).toBeNull()
    expect(masteryFromEvidence([
      { correct: true, weight: 1, date: now.getTime(), difficulty: 2, recent: true },
      { correct: false, weight: 1, date: now.getTime(), difficulty: 2, recent: true },
      { correct: true, weight: 1, date: now.getTime(), difficulty: 2, recent: true },
    ]).mastery).toBe(67)
  })

  it('weights harder and more recent answers more', () => {
    const hard = masteryFromEvidence([
      { correct: true, weight: 1, date: now.getTime(), difficulty: 3, recent: true },
      { correct: true, weight: 1, date: now.getTime(), difficulty: 3, recent: true },
      { correct: false, weight: 1, date: now.getTime(), difficulty: 1, recent: true },
    ]).mastery!
    const easy = masteryFromEvidence([
      { correct: true, weight: 1, date: now.getTime(), difficulty: 1, recent: true },
      { correct: true, weight: 1, date: now.getTime(), difficulty: 1, recent: true },
      { correct: false, weight: 1, date: now.getTime(), difficulty: 3, recent: true },
    ]).mastery!
    expect(hard).toBeGreaterThan(easy)
  })

  it('computes mastery from real quiz answers and exposes weak topics', () => {
    const state = seedAppState()
    const student = state.students.maya
    const mastery = computeMastery(student, student.subjects, now)
    expect(Object.keys(mastery).length).toBeGreaterThan(15)
    expect(mastery.algebra.mastery).not.toBeNull()
    expect(mastery.algebra.evidenceCount).toBeGreaterThanOrEqual(3)
    expect(weakTopics(mastery, 3)[0].mastery ?? 0).toBeLessThanOrEqual(weakTopics(mastery, 3)[1].mastery ?? 0)
    const subject = student.subjects.find((s) => s.id === 'subject_mathematics')!
    expect(subjectMastery(subject, mastery).assessed).toBeGreaterThan(0)
  })

  it('preserves a manual adjustment instead of silently overwriting it', () => {
    const state = seedAppState()
    const student = state.students.maya
    const manual: MasteryEntry = { topicKey: 'algebra', topicName: 'Algebra', subjectId: 'subject_mathematics', mastery: 91, confidence: 1, evidenceCount: 5, lastPractised: now.toISOString(), trend: 0, source: 'manual' }
    const mastery = computeMastery({ ...student, mastery: { algebra: manual } }, student.subjects, now)
    expect(mastery.algebra.mastery).toBe(91)
    expect(mastery.algebra.source).toBe('manual')
  })
})

describe('quiz scoring', () => {
  it('normalises short answers and fractions safely', () => {
    expect(answersMatch(' 4 ', '4')).toBe(true)
    expect(answersMatch('0.50', '0.5')).toBe(true)
    expect(answersMatch('Nucleus', 'nucleus')).toBe(true)
    expect(answersMatch('3/4', '0.75')).toBe(true)
    expect(normalizeAnswer('  The   Answer! ')).toBe('the answer')
  })

  it('scores multiple-answer questions regardless of order', () => {
    expect(answersMatch(['mitochondria', 'nucleus'], ['nucleus', 'mitochondria'])).toBe(true)
    expect(answersMatch(['nucleus'], ['nucleus', 'mitochondria'])).toBe(false)
  })

  it('builds an attempt with computed accuracy and deterministic marking', () => {
    const questions: QuizQuestion[] = Array.from({ length: 6 }, (_, i) => ({
      id: `q${i}`, subjectKey: 'mathematics', topicKey: 'algebra', topicName: 'Algebra', type: 'short', difficulty: 2, prompt: `Q${i}`, answer: String(i), explanation: 'Because.',
    }))
    const responses = Object.fromEntries(questions.map((q, i) => [q.id, { given: String(i), timeMs: 1000 }]))
    const config = { title: 'Quiz', subjectId: 'subject_mathematics', topicKeys: ['algebra'], difficulty: 'standard' as const, questionCount: 6, types: ['short'] as import('../../types').QuestionType[], mode: 'practice' as const, ranked: true }
    const result = buildAttempt(questions, responses, config, now.toISOString())
    expect(result.accuracy).toBe(100)
    expect(result.score).toBe(6)
    expect(result.rankedEligible).toBe(true)
    expect(isRankedEligible(config, questions, 6, 6)).toBe(true)
  })

  it('does not mark an easy or custom quiz as ranked-eligible', () => {
    const questions: QuizQuestion[] = Array.from({ length: 5 }, (_, i) => ({ id: `q${i}`, subjectKey: 'mathematics', topicKey: 'algebra', topicName: 'Algebra', type: 'short', difficulty: 1, prompt: '', answer: '1', explanation: '' }))
    expect(isRankedEligible({ title: 'x', subjectId: 's', topicKeys: ['algebra'], difficulty: 'easy', questionCount: 5, types: ['short'], mode: 'practice', ranked: true }, questions, 5, 5)).toBe(false)
    expect(isRankedEligible({ title: 'x', subjectId: 's', topicKeys: ['algebra'], difficulty: 'standard', questionCount: 5, types: ['short'], mode: 'practice', ranked: false }, questions, 5, 5)).toBe(false)
  })

  it('emits all supported question types across a larger builder run', () => {
    const questions = buildQuiz({ title: 'x', subjectId: 'subject_science', topicKeys: ['cells', 'forces', 'grammar', 'algebra'], difficulty: 'standard', questionCount: 12, types: ['mcq', 'truefalse', 'multi', 'short', 'math'], mode: 'practice', ranked: true }, { seed: 42, grade: 8 })
    expect(questions.length).toBeGreaterThanOrEqual(10)
    expect(new Set(questions.map((q) => q.prompt)).size).toBe(questions.length)
    expect(questions.every((q) => q.explanation.length > 0)).toBe(true)
  })
})

describe('study prioritisation', () => {
  it('never plans beyond the learner daily goal', () => {
    const state = seedAppState()
    const profile = state.profiles.find((p) => p.id === 'maya')!
    const plan = computePriorities(profile, state.students.maya, state.students.maya.mastery, now)
    expect(studyBudget(profile, now)).toBeLessThanOrEqual(profile.preferences.study.dailyGoalMinutes)
    expect(plan.allocated).toBeLessThanOrEqual(plan.budget + 1)
    expect(plan.plan.every((p) => p.reason.length > 0)).toBe(true)
  })

  it('prioritises the urgent science test over later revision', () => {
    const state = seedAppState()
    const profile = state.profiles.find((p) => p.id === 'maya')!
    const student = state.students.maya
    const plan = computePriorities(profile, student, student.mastery, now)
    expect(plan.plan.length).toBeGreaterThan(0)
    expect(plan.plan[0].title).toContain('Science unit test')
  })

  it('calculates streaks from actual sessions, not calendar guesses', () => {
    const state = seedAppState()
    const streak = studyStreak(state.students.maya.sessions, new Date())
    expect(streak).toBeGreaterThanOrEqual(1)
    expect(studyStreak([], now)).toBe(0)
  })
})

describe('reminder scheduling', () => {
  const task = (overrides: Partial<Task> = {}): Task => ({
    id: 't1', title: 'Maths exam', description: '', subjectId: 'subject_mathematics', type: 'exam',
    due: new Date(now.getTime() + 7 * 86400000 + 3600000).toISOString(), estMinutes: 60, priority: 3, recurrence: 'none', completed: false,
    createdAt: now.toISOString(), reminders: [10080, 1440, 30], ...overrides,
  })

  it('supports multiple reminders and reschedules when the due date changes', () => {
    const first = reminderSchedule([task()], now)
    expect(first).toHaveLength(3)
    expect(first[0].taskTitle).toBe('Maths exam')
    const moved = reminderSchedule([task({ due: new Date(now.getTime() + 10 * 86400000).toISOString() })], now)
    expect(new Date(moved[0].at).getTime()).toBeGreaterThan(new Date(first[0].at).getTime())
  })

  it('does not schedule reminders for completed tasks', () => {
    expect(reminderSchedule([task({ completed: true })], now)).toHaveLength(0)
  })

  it('uses dedupe keys so the same reminder cannot fire twice', () => {
    const due = new Date(now.getTime() + 30 * 60000).toISOString()
    const t = task({ due, reminders: [60] })
    const candidates = dueReminders([t], [], new Date(new Date(due).getTime() - 1000), 24)
    expect(candidates).toHaveLength(1)
    expect(dueReminders([t], [candidates[0].dedupeKey], new Date(new Date(due).getTime() + 1000), 24)).toHaveLength(0)
  })

  it('maps task types to notification categories and handles quiet hours', () => {
    expect(categoryForTask(task({ type: 'test' }))).toBe('test')
    expect(categoryForTask(task({ type: 'assignment' }))).toBe('homework')
    const prefs = defaultNotifications(8)
    prefs.quietHours = { enabled: true, start: '21:00', end: '07:00' }
    expect(withinQuietHours(prefs, new Date('2026-12-11T23:00:00'))).toBe(true)
    expect(withinQuietHours(prefs, new Date('2026-12-11T12:00:00'))).toBe(false)
    expect(defaultPopQuiz(3).maxPerDay).toBeLessThan(defaultPopQuiz(11).maxPerDay)
  })
})

describe('leaderboard', () => {
  function stateWithAttempts(): AppState {
    const state = seedAppState()
    state.community = []
    state.history = []
    state.activeProfileId = 'maya'
    const maya = state.students.maya
    state.students.leo.attempts = []
    maya.attempts = [
      attempt({ quizKey: 'math-algebra-1', accuracy: 90 }),
      attempt({ quizKey: 'math-algebra-1', accuracy: 95 }), // duplicate key counts once
      attempt({ quizKey: 'math-algebra-2', accuracy: 80 }),
      attempt({ quizKey: 'math-algebra-3', accuracy: 60 }), // below threshold
      attempt({ quizKey: 'math-algebra-4', accuracy: 90, rankedEligible: false }), // unranked
      attempt({ quizKey: 'math-algebra-5', accuracy: 90, questionCount: 4, total: 4 }), // too short (though total 4)
    ]
    state.students.aisha.attempts = [
      attempt({ quizKey: 'bio-1', accuracy: 90, subjectId: 'subject_biology' }),
      attempt({ quizKey: 'bio-2', accuracy: 86, subjectId: 'subject_biology' }),
    ]
    return state
  }

  it('counts unique eligible quizzes once and excludes below-threshold attempts', () => {
    const state = stateWithAttempts()
    const summary = summariseRankedAttempts(state.students.maya.attempts)
    expect(summary.quizzes).toBe(2)
    expect(summary.accuracy).toBe(88)
  })

  it('ranks by successful quizzes then accuracy and preserves shared ranks', () => {
    const state = stateWithAttempts()
    // Aisha has 2 quizzes at 85% too -> shared rank 1 with Maya.
    const maya = state.profiles.find((p) => p.id === 'maya')!
    const result = computeLeaderboard(state, maya, 'overall')
    expect(result.entries[0].quizzes).toBe(2)
    expect(result.entries.filter((e) => e.rank === 1)).toHaveLength(2)
    expect(result.entries[0].accuracy).toBe(88)
    expect(result.threshold).toBe(RANK_PASS)
    expect(result.entries.every((e) => e.quizzes > 0)).toBe(true)
  })

  it('applies subject filtering and month filtering', () => {
    const state = stateWithAttempts()
    const maya = state.profiles.find((p) => p.id === 'maya')!
    const bio = computeLeaderboard(state, maya, 'subject', 'subject_biology')
    expect(bio.entries).toHaveLength(1)
    expect(bio.entries[0].studentId).toBe('aisha')
    state.students.maya.attempts.forEach((a) => { a.completedAt = '2025-01-01T00:00:00.000Z' })
    const current = computeLeaderboard(state, maya, 'overall')
    expect(current.entries.find((e) => e.studentId === 'maya')).toBeUndefined()
  })

  it('keeps the active learner out when they opt out', () => {
    const state = stateWithAttempts()
    const maya = state.profiles.find((p) => p.id === 'maya')!
    maya.preferences.privacy.leaderboardOptIn = false
    const result = computeLeaderboard(state, maya, 'overall')
    expect(result.entries.find((e) => e.isCurrent)).toBeUndefined()
    const aisha = state.profiles.find((p) => p.id === 'aisha')!
    expect(computeLeaderboard(state, aisha, 'overall').entries.find((e) => e.isCurrent)?.studentId).toBe('aisha')
  })

  it('archives a previous month snapshot', () => {
    const state = seedAppState()
    const maya = state.profiles.find((p) => p.id === 'maya')!
    const result = computeLeaderboard(state, maya, 'overall')
    const archived = archiveFromLeaderboard(state, '2026-11', result.entries)
    expect(archived.month).toBe('2026-11')
    expect(archived.entries.length).toBeGreaterThan(0)
    expect(archived.entries[0]).toHaveProperty('quizzes')
  })

  it('enforces the documented minimum question count', () => {
    expect(MIN_RANKED_QUESTIONS).toBe(5)
  })
})

describe('grades', () => {
  it('calculates a weighted average and letter boundary', () => {
    const entries = [
      { id: '1', subjectId: 's', title: 'A', score: 80, max: 100, date: '2026-11-01', weight: 2 },
      { id: '2', subjectId: 's', title: 'B', score: 60, max: 100, date: '2026-11-10', weight: 1 },
    ]
    expect(Math.round(weightedAverage(entries)!)).toBe(73)
    expect(letterGrade(85, { A: 80, B: 70, C: 60, D: 50 })).toBe('A')
    expect(letterGrade(55, { A: 80, B: 70, C: 60, D: 50 })).toBe('D')
  })

  it('produces a labelled future estimate and admits low-confidence data', () => {
    const entries = [
      { id: '1', subjectId: 's', title: 'A', score: 60, max: 100, date: '2026-10-01', weight: 1 },
      { id: '2', subjectId: 's', title: 'B', score: 70, max: 100, date: '2026-10-20', weight: 1 },
      { id: '3', subjectId: 's', title: 'C', score: 80, max: 100, date: '2026-11-10', weight: 1 },
    ]
    const prediction = predictGrade(entries, 's')
    expect(prediction.predicted).toBeGreaterThan(prediction.current!)
    expect(prediction.confidence).toBe('medium')
    expect(prediction.method).toContain('estimate')
    expect(predictGrade([], 's').predicted).toBeNull()
  })
})

describe('date helpers used by scheduling', () => {
  it('uses local calendar dates for deadlines and UTC months for rankings', () => {
    const d = new Date('2026-12-11T12:00:00Z')
    expect(dateKey(d)).toMatch(/^2026-12-1[01]$/)
    expect(monthKey(d)).toBe('2026-12')
  })
})

describe('offline learning-content generation', () => {  const material = 'Photosynthesis is the process where plants use light energy to convert carbon dioxide and water into glucose and oxygen. Chlorophyll is the green pigment that absorbs light. The light-dependent reactions happen in the thylakoid membranes. The Calvin cycle fixes carbon dioxide into glucose.'

  it('extracts a readable summary without inventing new facts', () => {
    const summary = summariseText(material, 3)
    expect(summary.length).toBeGreaterThan(40)
    expect(material).toContain(summary.split(/(?<=[.!?])\s+/)[0])
  })

  it('creates multiple reviewed-draft flashcards and avoids splitting hyphenated words', () => {
    const cards = generateFlashcards(material, 'Photosynthesis', 6)
    expect(cards.length).toBeGreaterThanOrEqual(3)
    expect(cards.some((c) => c.front.includes('What is Photosynthesis?'))).toBe(true)
    expect(cards.some((c) => c.front === 'What is The light?')).toBe(false)
  })

  it('builds a material quiz draft that stays unranked', () => {
    const draft = generateQuizDraft(material, 'Photosynthesis', 4)
    expect(draft.questions.length).toBeGreaterThan(0)
    expect(draft.ranked).toBe(false)
    expect(draft.questions[0].options).toContain(draft.questions[0].answer)
  })
})

describe('task import (paste, CSV, JSON and quick-fill)', () => {
  const state = seedAppState()
  const subjects = state.students.maya.subjects.map((s) => ({ id: s.id, name: s.name, key: s.key }))
  const defaults = (): TaskImportDefaults => ({
    subjects,
    defaultSubjectId: 'subject_english',
    defaultDue: new Date('2026-12-15T18:00:00').toISOString(),
    defaultType: 'homework',
    reminders: [60],
    now: new Date('2026-12-11T10:00:00'),
  })

  it('parses structured pasted rows with title, due, type, subject and minutes', () => {
    const rows = parseTaskText('Science test | Cells unit test | 2026-12-18 09:00 | test | Science | 60', defaults())
    expect(rows).toHaveLength(1)
    expect(rows[0].title).toBe('Science test')
    expect(rows[0].type).toBe('test')
    expect(rows[0].subjectId).toBe('subject_science')
    expect(rows[0].estMinutes).toBe(60)
    expect(new Date(rows[0].due).getHours()).toBe(9)
    expect(rows[0].description).toContain('Cells unit test')
  })

  it('detects plain-language dates, subjects, types, duration and priority', () => {
    const rows = parseTaskText('Science test: Cells unit test tomorrow at 9am, about 60 minutes, high priority', defaults())
    expect(rows[0].type).toBe('test')
    expect(rows[0].subjectId).toBe('subject_science')
    expect(rows[0].estMinutes).toBe(60)
    expect(rows[0].priority).toBe(3)
    expect(new Date(rows[0].due).getDate()).toBe(12)
    expect(new Date(rows[0].due).getHours()).toBe(9)
    expect(rows[0].title).toBe('Science test: Cells unit test')
  })

  it('understands UK dates and relative due phrases', () => {
    const uk = new Date(parseDuePhrase('due 15/12/2026 at 18:00', new Date('2026-12-11T10:00:00'))!.due)
    expect(uk.getDate()).toBe(15)
    expect(uk.getHours()).toBe(18)
    const relative = new Date(parseDuePhrase('tomorrow at 2pm', new Date('2026-12-11T10:00:00'))!.due)
    expect(relative.getDate()).toBe(12)
    expect(relative.getHours()).toBe(14)
    const rows = parseTaskText('Maths revision due 15/12/2026 at 18:00, 30 minutes', defaults())
    expect(rows[0].subjectId).toBe('subject_mathematics')
    expect(rows[0].estMinutes).toBe(30)
    expect(rows[0].type).toBe('revision')
    expect(rows[0].title).toBe('Maths revision')
    const essay = parseTaskText('English essay due 18/12 at 10pm, about 90 minutes, high priority', defaults())[0]
    expect(essay.title).toBe('English essay')
    expect(essay.subjectId).toBe('subject_english')
    expect(new Date(essay.due).getHours()).toBe(22)
  })

  it('imports a CSV with headers and one task per row', () => {
    const csv = 'title,description,due,type,subject,minutes,priority\nAlgebra worksheet,Questions 1-10,2026-12-15 18:00,homework,Mathematics,30,2\nEnglish essay,Draft,2026-12-16 22:00,assignment,English,90,2'
    const rows = parseTaskCsv(csv, defaults())
    expect(rows).toHaveLength(2)
    expect(rows[0].title).toBe('Algebra worksheet')
    expect(rows[0].subjectId).toBe('subject_mathematics')
    expect(rows[1].type).toBe('assignment')
    expect(rows[1].estMinutes).toBe(90)
  })

  it('imports JSON and chooses the right parser automatically', () => {
    const json = JSON.stringify([{ title: 'History source questions', due: '2026-12-17T17:00:00', type: 'homework', subject: 'History', minutes: 25 }])
    const rows = parseTaskJson(json, defaults())
    expect(rows[0].subjectId).toBe('subject_history')
    expect(importTaskData(json, defaults(), 'tasks.json')).toHaveLength(1)
    const csv = 'title,subject,due\nReading log,English,2026-12-18 18:00'
    expect(importTaskData(csv, defaults(), 'tasks.csv')).toHaveLength(1)
  })

  it('converts a parsed draft into a complete task', () => {
    const draft = parseTaskText('Algebra practice | 2026-12-15 18:00 | homework | Mathematics | 30', defaults())[0]
    const task = draftToTask(draft)
    expect(task.title).toContain('Algebra')
    expect(task.subjectId).toBe('subject_mathematics')
    expect(task.completed).toBe(false)
    expect(task.reminders).toEqual([60])
    expect(task.estMinutes).toBe(30)
  })

  it('caps a huge paste to a safe batch size', () => {
    const text = Array.from({ length: 300 }, (_, i) => `Task number ${i + 1}`).join('\n')
    expect(parseTaskText(text, defaults()).length).toBeLessThanOrEqual(120)
  })
})

describe('task reference images', () => {
  it('labels sizes and totals attachments without external uploads', () => {
    const attachments = [
      { id: 'a', name: 'a.jpg', mimeType: 'image/jpeg', dataUrl: 'data:image/jpeg;base64,AA', width: 200, height: 100, bytes: 700, createdAt: '' },
      { id: 'b', name: 'b.jpg', mimeType: 'image/jpeg', dataUrl: 'data:image/jpeg;base64,AA', width: 200, height: 100, bytes: 1_500_000, createdAt: '' },
    ]
    expect(imageSizeLabel(700)).toBe('700 B')
    expect(imageSizeLabel(13_000)).toContain('KB')
    expect(imageSizeLabel(1_500_000)).toContain('MB')
    expect(taskAttachmentTotalBytes(attachments)).toBe(1_500_700)
  })

  it('rejects unsupported file types before reading them', async () => {
    await expect(fileToTaskAttachment(new File(['not an image'], 'notes.txt', { type: 'text/plain' }))).rejects.toThrow(/PNG/)
  })
})

describe('coin economy', () => {
  const quiz = (overrides: Partial<import('../../types').QuizAttempt> = {}) => attempt({
    score: 6, total: 6, accuracy: 100, difficulty: 'standard', questionCount: 6, ...overrides,
  })

  it('pays more for higher accuracy at the same difficulty and streak', () => {
    const strong = quizCoinReward(quiz({ score: 6, accuracy: 100 }), 0)
    const weak = quizCoinReward(quiz({ score: 2, accuracy: 33 }), 0)
    expect(strong.coins).toBeGreaterThan(weak.coins)
  })

  it('pays more for harder difficulty at the same score', () => {
    const hard = quizCoinReward(quiz({ difficulty: 'hard' }), 0)
    const standard = quizCoinReward(quiz({ difficulty: 'standard' }), 0)
    const easy = quizCoinReward(quiz({ difficulty: 'easy' }), 0)
    expect(hard.coins).toBeGreaterThan(standard.coins)
    expect(standard.coins).toBeGreaterThan(easy.coins)
  })

  it('pays more as the streak grows without a cap', () => {
    const none = quizCoinReward(quiz(), 0)
    const week = quizCoinReward(quiz(), 7)
    const year = quizCoinReward(quiz(), 365)
    expect(week.coins).toBeGreaterThan(none.coins)
    expect(year.coins).toBeGreaterThan(quizCoinReward(quiz(), 60).coins)
    expect(streakMultiplier(200)).toBeCloseTo(1 + 200 * 0.02)
    expect(streakMultiplier(1)).toBeCloseTo(1.02)
  })

  it('keeps the reduced quiz payout', () => {
    const perfect = quizCoinReward(quiz({ score: 6, accuracy: 100, difficulty: 'standard' }), 0)
    expect(perfect.base).toBe(18)
    expect(perfect.accuracyBonus).toBe(15)
    expect(perfect.perfectBonus).toBe(10)
    expect(perfect.coins).toBe(52)
  })

  it('always awards at least one coin and reports a breakdown', () => {
    const reward = quizCoinReward(quiz({ score: 0, accuracy: 0 }), 0)
    expect(reward.coins).toBeGreaterThanOrEqual(1)
    expect(reward.coins).toBe(Math.round((reward.base + reward.accuracyBonus + reward.perfectBonus) * reward.difficultyMultiplier * reward.streakMultiplier))
  })
})

describe('shop ownership and pricing', () => {
  const shop = defaultShop('fox', 500)
  shop.ownedAvatars = ['owl']
  shop.ownedItems = ['character_unlock', 'gallery_pass']

  it('free avatars are usable, premium avatars need buying', () => {
    expect(isAvatarOwned('fox', shop)).toBe(true)
    expect(isAvatarOwned('owl', shop)).toBe(true)
    expect(isAvatarOwned('dragon', shop)).toBe(false)
    expect(isAvatarOwned('data:image/jpeg;base64,abc', shop)).toBe(true)
  })

  it('tracks unlocked character, gallery and per-item ownership', () => {
    expect(characterUnlocked(shop)).toBe(false) // no saved character yet
    shop.character = defaultCharacter('Maya')
    expect(characterUnlocked(shop)).toBe(true)
    expect(hasGalleryPass(shop)).toBe(true)
    expect(ownedCharacterOption(shop, 'base', 'explorer')).toBe(true)
    expect(ownedCharacterOption(shop, 'base', 'wizard')).toBe(false)
    expect(ownsItem(shop, 'gallery_pass')).toBe(true)
  })

  it('every catalogue item has a positive price', () => {
    for (const item of SHOP_ITEMS) expect(item.price).toBeGreaterThan(0)
    const ids = SHOP_ITEMS.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(shopItem('custom_avatar')?.price).toBeLessThanOrEqual(500)
  })
})

describe('daily goal metrics', () => {
  const seeded = seedAppState()
  const mayaProfile = seeded.profiles.find((p) => p.id === 'maya')!
  const baseStudy = { ...mayaProfile.preferences.study, dailyGoalMetric: 'coins' as const, dailyGoalCoins: 100 }

  it('counts only coins earned today, not the starting grant or older earnings', () => {
    const student = structuredClone(seeded.students.maya)
    student.shop.ledger = [
      { id: 'coin_quiz_today', label: 'Quiz', amount: 60, at: now.toISOString(), kind: 'earn' },
      { id: 'coin_start_1', label: 'Starting grant', amount: 999, at: now.toISOString(), kind: 'earn' },
      { id: 'coin_quiz_old', label: 'Old quiz', amount: 40, at: new Date(now.getTime() - 86400000).toISOString(), kind: 'earn' },
      { id: 'coin_buy', label: 'Bought', amount: -20, at: now.toISOString(), kind: 'spend' },
    ]
    const goal = dailyGoalProgress(student, baseStudy, now)
    expect(goal.value).toBe(60)
    expect(goal.percent).toBe(60)
    expect(goal.remaining).toBe(40)
    expect(dailyGoalTargetLabel(baseStudy)).toBe('100 coins')
  })

  it('counts quizzes completed today and caps the percentage at 100', () => {
    const student = structuredClone(seeded.students.maya)
    const todayAttempt = { ...student.attempts[0], completedAt: now.toISOString() }
    student.attempts = [todayAttempt, { ...todayAttempt, id: 'a_second_today' }]
    const goal = dailyGoalProgress(student, { ...baseStudy, dailyGoalMetric: 'quizzes', dailyGoalQuizzes: 1 }, now)
    expect(goal.value).toBe(2)
    expect(goal.percent).toBe(100)
    expect(goal.remaining).toBe(0)
  })

  it('counts study minutes logged today', () => {
    const student = structuredClone(seeded.students.maya)
    student.sessions = [{ ...student.sessions[0], date: now.toISOString() }]
    const goal = dailyGoalProgress(student, { ...baseStudy, dailyGoalMetric: 'minutes', dailyGoalMinutes: 60 }, now)
    expect(goal.value).toBe(student.sessions[0].minutes)
    expect(goal.unit).toBe('min')
  })
})

describe('demo data migration', () => {
  it('removes the old 100,000 demo coin grant from saved state once', () => {
    const state = seedAppState()
    state.version = 2
    state.students.maya.shop.coins = 100000
    state.students.maya.shop.ledger = [
      { id: 'grant', label: 'Demo coin grant', amount: 100000 - 344, at: now.toISOString(), kind: 'earn' },
      ...state.students.maya.shop.ledger,
    ]
    const migrated = normaliseState(state)
    expect(migrated.version).toBe(3)
    expect(migrated.students.maya.shop.coins).toBe(344)
    expect(migrated.students.maya.shop.ledger.some((e) => e.label === 'Demo coin grant')).toBe(false)
  })

  it('starts Maya with a realistic coin balance', () => {
    expect(seedAppState().students.maya.shop.coins).toBe(1250)
  })
})

describe('character sets', () => {
  it('reference real items and cover every paid character item', () => {
    const ids = new Set(SHOP_ITEMS.map((item) => item.id))
    for (const set of CHARACTER_SETS) {
      for (const itemId of set.items) expect(ids.has(itemId)).toBe(true)
    }
    const paid = SHOP_ITEMS.filter((item) => ['base', 'hat', 'accessory', 'background'].includes(item.kind))
    for (const item of paid) {
      expect(CHARACTER_SETS.some((set) => set.items.includes(item.id)), item.id).toBe(true)
    }
  })
})

describe('parent focus lock', () => {
  it('uses the parent goal metric and today-only progress', () => {
    const student = structuredClone(seedAppState().students.maya)
    const lock = { enabled: true, metric: 'quizzes' as const, amount: 2, blockedTargets: ['app:tiktok'], setBy: 'Jordan Chen', updatedAt: now.toISOString() }
    // Seed dates follow the real clock, so pin history to the day before the test's "now".
    student.attempts = [{ ...student.attempts[0], completedAt: new Date(now.getTime() - 86400000).toISOString() }]
    expect(focusLockProgress(student, lock, now).percent).toBe(0)
    student.attempts = [
      { ...student.attempts[0], completedAt: now.toISOString() },
      { ...student.attempts[0], id: 'focus_second', completedAt: now.toISOString() },
    ]
    expect(focusLockProgress(student, lock, now).percent).toBe(100)
  })

  it('labels catalogue and custom blocked targets', () => {
    expect(focusTargetLabel('app:tiktok')).toBe('TikTok')
    expect(focusTargetLabel('site:example.com')).toBe('example.com')
    expect(normaliseWebsite('https://www.Example.com/path')).toBe('example.com')
  })
})

describe('hard mode timer', () => {
  it('always times Hard Mode at a shorter limit than standard', async () => {
    const { quizTimeLimit } = await import('../quiz')
    expect(quizTimeLimit('hard', 600, false)).toBe(420)
    expect(quizTimeLimit('hard', 600, true)).toBeLessThan(quizTimeLimit('standard', 600, true)!)
    expect(quizTimeLimit('standard', 600, false)).toBeUndefined()
    expect(quizTimeLimit('hard', 30, false)).toBe(60)
  })
})

describe('device-local sign-in', () => {
  it('hashes with a known-good SHA-256', async () => {
    const { sha256Hex } = await import('../auth')
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })

  it('never stores the PIN and signs in only with the right one', async () => {
    const { createAccount, verifySignIn } = await import('../auth')
    const account = createAccount('maya', 'Maya', '4821')
    expect(account.username).toBe('maya')
    expect(JSON.stringify(account)).not.toContain('4821')
    expect(verifySignIn([account], 'MAYA', '4821').result.ok).toBe(true)
    expect(verifySignIn([account], 'maya', '0000').result.ok).toBe(false)
    expect(verifySignIn([account], 'nobody', '4821').result).toMatchObject({ ok: false, reason: 'unknown' })
  })

  it('locks an account after five wrong PINs', async () => {
    const { createAccount, verifySignIn, MAX_ATTEMPTS, LOCK_MS } = await import('../auth')
    let accounts = [createAccount('leo', 'leo', '1234')]
    const t = 1_000_000
    for (let i = 0; i < MAX_ATTEMPTS; i++) accounts = verifySignIn(accounts, 'leo', '9999', t).accounts
    expect(verifySignIn(accounts, 'leo', '1234', t + 1000).result).toMatchObject({ ok: false, reason: 'locked' })
    expect(verifySignIn(accounts, 'leo', '1234', t + LOCK_MS + 1).result.ok).toBe(true)
  })

  it('validates usernames and PINs and seeds demo accounts once', async () => {
    const { validatePin, validateUsername, withDemoAccounts, changePin, createAccount, verifySignIn, DEMO_PIN } = await import('../auth')
    expect(validateUsername('ab')).not.toBeNull()
    expect(validateUsername('study fox')).not.toBeNull()
    expect(validateUsername('study_fox')).toBeNull()
    expect(validatePin('12a4')).not.toBeNull()
    expect(validatePin('123456')).toBeNull()
    const demo = withDemoAccounts([], ['maya', 'rivera'])
    expect(demo.map((a) => a.username)).toEqual(['maya', 'daniel'])
    expect(withDemoAccounts(demo, ['maya', 'rivera'])).toHaveLength(2)
    expect(verifySignIn(demo, 'daniel', DEMO_PIN).result.ok).toBe(true)
    const changed = changePin([createAccount('aisha', 'aisha', '1111')], 'aisha', '1111', '2222')
    expect(changed.error).toBeNull()
    expect(verifySignIn(changed.accounts, 'aisha', '2222').result.ok).toBe(true)
    expect(changePin(changed.accounts, 'aisha', '1111', '3333').error).toBe('Current PIN is wrong.')
  })
})

describe('role-specific settings', () => {
  it('clamps teacher assignment defaults and keeps the notify choice', () => {
    const state = seedAppState()
    const teacher = state.profiles.find((p) => p.id === 'rivera')!
    teacher.teacherPrefs = { ...teacher.teacherPrefs!, defaultDueDays: 99, notifyStudents: false }
    const normalised = normaliseState(state)
    const prefs = normalised.profiles.find((p) => p.id === 'rivera')!.teacherPrefs!
    expect(prefs.defaultDueDays).toBe(30)
    expect(prefs.notifyStudents).toBe(false)
    expect(prefs.defaultDueTime).toBe('18:00')
  })
})

describe('focus guard bridge', () => {
  const lock = { enabled: true, metric: 'minutes' as const, amount: 30, blockedTargets: ['app:tiktok', 'site:youtube.com', 'site:x.com', 'site:https://www.Example.org/page'], setBy: 'Jordan Chen', updatedAt: now.toISOString() }

  it('maps targets to websites the extension can block', async () => {
    const { focusTargetDomains } = await import('../../data/focusTargets')
    expect(focusTargetDomains(lock.blockedTargets)).toEqual(['tiktok.com', 'youtube.com', 'x.com', 'twitter.com', 'example.org'])
    expect(focusTargetDomains(['site:not a domain'])).toEqual([])
  })

  it('blocks until today’s goal is met, then locks again on a new day', async () => {
    const { buildFocusStatus, shouldBlock } = await import('../focusBridge')
    const student = structuredClone(seedAppState().students.maya)
    student.focusLock = lock
    student.sessions = []
    const pending = buildFocusStatus(student, 'Maya Chen', 'http://localhost:5173/', now)
    expect(pending.enabled).toBe(true)
    expect(pending.completedToday).toBe(false)
    expect(shouldBlock(pending, dateKey(now))).toBe(true)

    student.sessions = [{ ...seedAppState().students.maya.sessions[0], date: now.toISOString(), minutes: 30 }]
    const done = buildFocusStatus(student, 'Maya Chen', 'http://localhost:5173/', now)
    expect(done.completedToday).toBe(true)
    expect(shouldBlock(done, dateKey(now))).toBe(false)
    expect(shouldBlock(done, '2099-01-01')).toBe(true)

    student.focusLock = undefined
    expect(shouldBlock(buildFocusStatus(student, 'Maya Chen', '', now), dateKey(now))).toBe(false)
  })
})

describe('google account linking', () => {
  const clientId = 'test-client.apps.googleusercontent.com'
  const token = (payload: Record<string, unknown>) => {
    const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    return `${b64({ alg: 'RS256' })}.${b64(payload)}.signature`
  }
  const valid = { sub: '1234567890', aud: clientId, iss: 'https://accounts.google.com', exp: 2_000_000_000, name: 'Real Name', email: 'real@gmail.com', picture: 'https://x/p.png' }

  it('accepts only tokens for this app that have not expired', async () => {
    const { parseGoogleCredential } = await import('../auth')
    const nowMs = 1_900_000_000_000
    expect(parseGoogleCredential(token(valid), clientId, nowMs)).toEqual({ sub: '1234567890' })
    expect(parseGoogleCredential(token({ ...valid, aud: 'other' }), clientId, nowMs)).toHaveProperty('error')
    expect(parseGoogleCredential(token({ ...valid, iss: 'evil.example' }), clientId, nowMs)).toHaveProperty('error')
    expect(parseGoogleCredential(token({ ...valid, exp: 1 }), clientId, nowMs)).toHaveProperty('error')
    expect(parseGoogleCredential('not-a-token', clientId, nowMs)).toHaveProperty('error')
  })

  it('stores only a scrambled id and links one Google account to one profile', async () => {
    const { createAccount, findByGoogle, googleIdHash, linkGoogle, unlinkGoogle } = await import('../auth')
    const id = googleIdHash('1234567890')
    expect(id).not.toContain('1234567890')
    let accounts = [createAccount('maya', 'maya', '1234'), createAccount('leo', 'leo', '1234')]
    const linked = linkGoogle(accounts, 'maya', id)
    expect(linked.error).toBeNull()
    accounts = linked.accounts
    expect(JSON.stringify(accounts)).not.toMatch(/Real Name|real@gmail\.com|p\.png/)
    expect(findByGoogle(accounts, id)?.username).toBe('maya')
    expect(linkGoogle(accounts, 'leo', id).error).toMatch(/already linked/)
    accounts = unlinkGoogle(accounts, 'maya')
    expect(findByGoogle(accounts, id)).toBeUndefined()
  })
})

describe('email linking and PIN reset (browser side)', () => {
  it('links one verified email per account and signs in with it', async () => {
    const { createAccount, linkEmail, unlinkEmail, verifySignIn, validateEmail } = await import('../auth')
    expect(validateEmail('not-an-email')).not.toBeNull()
    expect(validateEmail(' Maya@Example.com ')).toBeNull()
    let accounts = [createAccount('maya', 'maya', '4821'), createAccount('leo', 'leo', '1234')]
    const linked = linkEmail(accounts, 'maya', ' Maya@Example.com ', now)
    expect(linked.error).toBeNull()
    accounts = linked.accounts
    expect(accounts[0].email).toBe('maya@example.com')
    expect(accounts[0].emailVerifiedAt).toBe(now.toISOString())
    expect(linkEmail(accounts, 'leo', 'maya@example.com').error).toMatch(/already linked/)
    expect(verifySignIn(accounts, 'MAYA@example.com', '4821').result.ok).toBe(true)
    expect(verifySignIn(accounts, 'nobody@example.com', '4821').result).toMatchObject({ ok: false, reason: 'unknown' })
    accounts = unlinkEmail(accounts, 'maya')
    expect(accounts[0].email).toBeUndefined()
  })

  it('resets a PIN only for a linked email and clears lockout', async () => {
    const { createAccount, linkEmail, resetPinByEmail, verifySignIn, MAX_ATTEMPTS } = await import('../auth')
    let accounts = linkEmail([createAccount('aisha', 'aisha', '1111')], 'aisha', 'aisha@example.com').accounts
    for (let i = 0; i < MAX_ATTEMPTS; i++) accounts = verifySignIn(accounts, 'aisha', '0000').accounts
    expect(resetPinByEmail(accounts, 'other@example.com', '2222').error).toMatch(/No account/)
    expect(resetPinByEmail(accounts, 'aisha@example.com', '12').error).not.toBeNull()
    const reset = resetPinByEmail(accounts, 'aisha@example.com', '2222')
    expect(reset.error).toBeNull()
    expect(verifySignIn(reset.accounts, 'aisha', '2222').result.ok).toBe(true)
    expect(verifySignIn(reset.accounts, 'aisha', '1111').result.ok).toBe(false)
  })
})

describe('email codes (server side, local mode)', () => {
  it('sends a code, limits resends and wrong tries, and accepts it once', async () => {
    // @ts-expect-error plain JavaScript server module
    const mail = await import('../../../server/email.mjs')
    mail._resetEmailState()
    const t = 1_000_000
    const [s1, r1] = await mail.sendCode({ email: 'Kid@Example.com', purpose: 'link' }, 'ip1', t)
    expect(s1).toBe(200)
    expect(r1).toMatchObject({ sent: false, mode: 'local' })
    expect(r1.devCode).toMatch(/^\d{6}$/)
    expect((await mail.sendCode({ email: 'kid@example.com', purpose: 'link' }, 'ip1', t + 1000))[0]).toBe(429)
    expect((await mail.sendCode({ email: 'nope', purpose: 'link' }, 'ip1', t))[0]).toBe(400)
    expect(mail.verifyCode({ email: 'kid@example.com', code: r1.devCode, purpose: 'reset' }, t)[0]).toBe(400)
    const wrong = r1.devCode === '000000' ? '111111' : '000000'
    expect(mail.verifyCode({ email: 'kid@example.com', code: wrong, purpose: 'link' }, t)[1].error).toMatch(/Wrong code/)
    expect(mail.verifyCode({ email: 'kid@example.com', code: r1.devCode, purpose: 'link' }, t)).toEqual([200, { verified: true, email: 'kid@example.com' }])
    expect(mail.verifyCode({ email: 'kid@example.com', code: r1.devCode, purpose: 'link' }, t)[0]).toBe(400)
  })

  it('expires codes after 10 minutes and locks after 5 wrong tries', async () => {
    // @ts-expect-error plain JavaScript server module
    const mail = await import('../../../server/email.mjs')
    mail._resetEmailState()
    const t = 5_000_000
    const [, a] = await mail.sendCode({ email: 'a@example.com', purpose: 'reset' }, 'ip2', t)
    expect(mail.verifyCode({ email: 'a@example.com', code: a.devCode, purpose: 'reset' }, t + 10 * 60_000 + 1)[1].error).toMatch(/expired/)
    const [, b] = await mail.sendCode({ email: 'b@example.com', purpose: 'reset' }, 'ip2', t)
    const wrong = b.devCode === '000000' ? '111111' : '000000'
    for (let i = 0; i < 5; i++) mail.verifyCode({ email: 'b@example.com', code: wrong, purpose: 'reset' }, t)
    expect(mail.verifyCode({ email: 'b@example.com', code: b.devCode, purpose: 'reset' }, t)[0]).toBe(400)
  })
})

describe('deleting an account', () => {
  it('removes the profile, its study data and every link to it', async () => {
    const { removeProfile } = await import('../profiles')
    const seeded = seedAppState()
    const base = { ...seeded, activeProfileId: 'maya', history: [{ month: '2026-11', entries: [{ studentId: 'maya', name: 'Maya', avatar: 'fox', gradeLevel: 8, className: '8B', quizzes: 5, accuracy: 90 }] }] }
    const { state, error } = removeProfile(base, 'maya')
    expect(error).toBeNull()
    expect(state.profiles.some((p) => p.id === 'maya')).toBe(false)
    expect(state.students.maya).toBeUndefined()
    expect(state.activeProfileId).not.toBe('maya')
    expect(state.profiles.some((p) => p.id === state.activeProfileId)).toBe(true)
    expect(state.classrooms.every((c) => !c.studentIds.includes('maya'))).toBe(true)
    expect(state.profiles.every((p) => !(p.linkedChildren ?? []).includes('maya'))).toBe(true)
    expect(state.history[0].entries).toHaveLength(0)
    // Other accounts keep their data.
    expect(state.students.leo).toBe(base.students.leo)
  })

  it('refuses to delete the last profile or an unknown one', async () => {
    const { removeProfile } = await import('../profiles')
    const seeded = seedAppState()
    const single = { ...seeded, profiles: seeded.profiles.filter((p) => p.id === 'maya'), activeProfileId: 'maya' }
    expect(removeProfile(single, 'maya').error).toMatch(/only account/)
    expect(removeProfile(seeded, 'nobody').error).toMatch(/no longer exists/)
  })

  it('does not bring a deleted demo account back', async () => {
    const { withDemoAccounts } = await import('../auth')
    const remaining = seedAppState().profiles.map((p) => p.id).filter((id) => id !== 'maya')
    expect(withDemoAccounts([], remaining).some((a) => a.username === 'maya')).toBe(false)
  })
})
