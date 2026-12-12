import type { QuizAnswer, QuizAttempt, QuizConfig, QuizQuestion } from '../types'
import { answersMatch, uid } from './utils'
import { quizKey as makeQuizKey } from '../data/questions'

export interface QuizResponse {
  given: string | string[]
  timeMs: number
}

export function scoreAnswers(questions: QuizQuestion[], responses: Record<string, QuizResponse>): QuizAnswer[] {
  return questions.map((q) => {
    const response = responses[q.id] ?? { given: '', timeMs: 0 }
    return {
      questionId: q.id,
      topicKey: q.topicKey,
      correct: answersMatch(response.given, q.answer),
      given: response.given,
      timeMs: response.timeMs,
      difficulty: q.difficulty,
    }
  })
}

export function isRankedEligible(config: QuizConfig, questions: QuizQuestion[], score: number, total: number): boolean {
  return Boolean(
    config.ranked &&
      questions.length >= 5 &&
      total === questions.length &&
      config.mode !== 'exam' &&
      (config.difficulty === 'standard' || config.difficulty === 'hard') &&
      // A quiz must be a real attempt: not an empty or arbitrary generated set.
      questions.every((q) => q.id.length > 0),
  )
}

export function buildAttempt(
  questions: QuizQuestion[],
  responses: Record<string, QuizResponse>,
  config: QuizConfig,
  startedAt: string,
): QuizAttempt {
  const answers = scoreAnswers(questions, responses)
  const score = answers.filter((a) => a.correct).length
  const total = questions.length
  const accuracy = total ? Math.round((score / total) * 100) : 0
  const multiplier = config.difficulty === 'hard' ? 1.25 : config.difficulty === 'easy' ? 0.85 : 1
  const xpEarned = Math.round((score * 10 + (accuracy === 100 ? 25 : 0)) * multiplier + (config.mode === 'pop' ? 10 : 0))
  return {
    id: uid('attempt'),
    title: config.title,
    subjectId: config.subjectId,
    topicKeys: [...new Set(questions.map((q) => q.topicKey))],
    answers,
    score,
    total,
    accuracy,
    difficulty: config.difficulty,
    questionCount: total,
    completedAt: new Date().toISOString(),
    startedAt,
    mode: config.mode,
    rankedEligible: isRankedEligible(config, questions, score, total),
    quizKey: makeQuizKey(config),
    xpEarned,
    timeLimit: config.timeLimit,
  }
}

export function quizFeedback(attempt: QuizAttempt): { headline: string; body: string; tone: 'great' | 'good' | 'keep-going' } {
  if (attempt.accuracy >= 90) {
    return {
      headline: 'Excellent retrieval',
      body: 'That is strong evidence. StudyPilot will space this topic out a little further, but will still revisit it to keep it warm.',
      tone: 'great',
    }
  }
  if (attempt.accuracy >= 70) {
    return {
      headline: 'Solid progress',
      body: 'You are close. Review the explanations for the questions you missed, then retry those topics tomorrow rather than tonight.',
      tone: 'good',
    }
  }
  return {
    headline: 'Useful evidence',
    body: 'A low score is information, not a verdict. Read one explanation at a time and try a shorter retry. Mastery updates from every attempt.',
    tone: 'keep-going',
  }
}

export function quizReviewRows(questions: QuizQuestion[], attempt: QuizAttempt) {
  return attempt.answers.map((answer) => {
    const question = questions.find((q) => q.id === answer.questionId)
    return {
      answer,
      question,
      correctText: question ? (Array.isArray(question.answer) ? question.answer.join(', ') : question.answer) : '',
    }
  })
}

/** Hard Mode always runs against the clock: 70% of the normal limit, never under one minute. */
export const HARD_MODE_TIME_FACTOR = 0.7

export function quizTimeLimit(difficulty: QuizConfig['difficulty'], baseSeconds: number, timed: boolean): number | undefined {
  const base = Math.max(60, Math.round(baseSeconds))
  if (difficulty === 'hard') return Math.max(60, Math.round(base * HARD_MODE_TIME_FACTOR))
  return timed ? base : undefined
}
