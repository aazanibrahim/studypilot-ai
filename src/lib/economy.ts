import type { FocusLockRule, QuizAttempt, StudentData, StudyPrefs } from '../types'
import { dateKey, minutesLabel } from './utils'

export const STREAK_STEP = 0.02

export function streakMultiplier(streakDays: number): number {
  return 1 + Math.max(0, streakDays) * STREAK_STEP
}

export function difficultyCoinMultiplier(difficulty: QuizAttempt['difficulty']): number {
  if (difficulty === 'hard') return 1.75
  if (difficulty === 'easy') return 0.9
  return 1.2
}

export interface CoinReward {
  coins: number
  base: number
  accuracyBonus: number
  perfectBonus: number
  difficultyMultiplier: number
  streakMultiplier: number
  streak: number
}

/**
 * Transparent quiz reward. Accuracy, difficulty and the learner's current
 * streak all increase the payout. The exact breakdown is shown on results.
 */
export function quizCoinReward(attempt: QuizAttempt, streakDays: number): CoinReward {
  const base = Math.max(1, attempt.score) * 3
  const accuracyBonus = Math.round(attempt.accuracy * 0.15)
  const perfectBonus = attempt.accuracy === 100 ? 10 : 0
  const diff = difficultyCoinMultiplier(attempt.difficulty)
  const streak = streakMultiplier(streakDays)
  const coins = Math.max(1, Math.round((base + accuracyBonus + perfectBonus) * diff * streak))
  return {
    coins,
    base,
    accuracyBonus,
    perfectBonus,
    difficultyMultiplier: diff,
    streakMultiplier: streak,
    streak: streakDays,
  }
}

export function coinLabel(coins: number) {
  return `${Math.round(coins).toLocaleString()} coin${Math.round(coins) === 1 ? '' : 's'}`
}

export function multiplierLabel(multiplier: number) {
  return `${multiplier.toFixed(2).replace(/0$/, '')}×`
}

export function nextStreakMultiplier(streakDays: number) {
  return streakMultiplier(streakDays + 1)
}

export type DailyGoalMetric = StudyPrefs['dailyGoalMetric']

export interface DailyGoalProgress {
  metric: DailyGoalMetric
  value: number
  target: number
  remaining: number
  percent: number
  unit: string
  label: string
}

/** Today's progress against the learner's chosen daily goal. */
export function dailyGoalProgress(student: StudentData, study: StudyPrefs, now = new Date()): DailyGoalProgress {
  const metric: DailyGoalMetric = study.dailyGoalMetric ?? 'minutes'
  const target = metric === 'minutes' ? study.dailyGoalMinutes : metric === 'coins' ? study.dailyGoalCoins : study.dailyGoalQuizzes
  return goalProgress(student, metric, target, now)
}

/** Progress against a parent-set focus goal, used until the child completes it. */
export function focusLockProgress(student: StudentData, lock: FocusLockRule, now = new Date()): DailyGoalProgress {
  return goalProgress(student, lock.metric, lock.amount, now)
}

function goalValue(student: StudentData, metric: DailyGoalMetric, now: Date) {
  const today = dateKey(now)
  if (metric === 'minutes') {
    return student.sessions.filter((s) => dateKey(new Date(s.date)) === today).reduce((sum, s) => sum + s.minutes, 0)
  }
  if (metric === 'coins') {
    return (student.shop?.ledger ?? [])
      .filter((e) => e.kind === 'earn' && !e.id.startsWith('coin_start_') && dateKey(new Date(e.at)) === today)
      .reduce((sum, e) => sum + e.amount, 0)
  }
  return student.attempts.filter((a) => dateKey(new Date(a.completedAt)) === today).length
}

function goalProgress(student: StudentData, metric: DailyGoalMetric, targetValue: number, now: Date): DailyGoalProgress {
  const value = goalValue(student, metric, now)
  const target = Math.max(1, Math.round(targetValue))
  return {
    metric,
    value,
    target,
    remaining: Math.max(0, target - value),
    percent: Math.min(100, Math.round((value / target) * 100)),
    unit: metric === 'minutes' ? 'min' : metric === 'coins' ? 'coins' : 'quizzes',
    label: metric === 'minutes' ? 'study time' : metric === 'coins' ? 'coins earned' : 'quizzes completed',
  }
}

export function dailyGoalTargetLabel(study: StudyPrefs): string {
  const metric = study.dailyGoalMetric ?? 'minutes'
  if (metric === 'coins') return coinLabel(study.dailyGoalCoins)
  if (metric === 'quizzes') return `${study.dailyGoalQuizzes} ${study.dailyGoalQuizzes === 1 ? 'quiz' : 'quizzes'}`
  return `${minutesLabel(study.dailyGoalMinutes)}`
}
