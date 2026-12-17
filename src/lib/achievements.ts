import type { AchievementRecord, LeaderboardHistory, StudentData } from '../types'
import { subjectMastery } from './mastery'
import { monthKey } from './utils'

export interface AchievementDef {
  id: string
  name: string
  description: string
  icon: string
  tier: 'bronze' | 'silver' | 'gold' | 'special'
  xp: number
  check: (ctx: AchievementContext) => boolean
  progress?: (ctx: AchievementContext) => { value: number; target: number; label: string }
}

export interface AchievementContext {
  student: StudentData
  streak: number
  profileId: string
  history: LeaderboardHistory[]
}

export function completedQuizzes(student: StudentData): number {
  return student.attempts.length
}

export function onTimeCompletions(student: StudentData): number {
  return student.tasks.filter((t) => t.completed && t.completedAt && new Date(t.completedAt).getTime() <= new Date(t.due).getTime()).length
}

function dominantSubjectMastery(student: StudentData): number {
  return Math.max(0, ...student.subjects.map((s) => subjectMastery(s, student.mastery).value ?? 0))
}

export function currentMonthQuizCount(student: StudentData): number {
  return student.attempts.filter((a) => monthKey(new Date(a.completedAt)) === monthKey()).length
}

function previousMonthQuizCount(student: StudentData): number {
  const now = new Date()
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
  return student.attempts.filter((a) => monthKey(new Date(a.completedAt)) === monthKey(prev)).length
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_steps',
    name: 'First Steps',
    description: 'Complete your first practice quiz.',
    icon: 'Footprints',
    tier: 'bronze',
    xp: 40,
    check: (c) => completedQuizzes(c.student) >= 1,
    progress: (c) => ({ value: Math.min(1, completedQuizzes(c.student)), target: 1, label: 'quiz completed' }),
  },
  {
    id: 'quiz_10',
    name: 'Quiz Explorer',
    description: 'Complete 10 quizzes.',
    icon: 'Compass',
    tier: 'silver',
    xp: 120,
    check: (c) => completedQuizzes(c.student) >= 10,
    progress: (c) => ({ value: Math.min(10, completedQuizzes(c.student)), target: 10, label: 'quizzes' }),
  },
  {
    id: 'quiz_25',
    name: 'Quiz Navigator',
    description: 'Complete 25 quizzes.',
    icon: 'Map',
    tier: 'gold',
    xp: 240,
    check: (c) => completedQuizzes(c.student) >= 25,
    progress: (c) => ({ value: Math.min(25, completedQuizzes(c.student)), target: 25, label: 'quizzes' }),
  },
  {
    id: 'quiz_100',
    name: 'Quiz Master',
    description: 'Successfully complete 100 eligible quizzes at 80% or above.',
    icon: 'Crown',
    tier: 'special',
    xp: 600,
    check: (c) => c.student.attempts.filter((a) => a.rankedEligible && a.accuracy >= 80).length >= 100,
    progress: (c) => ({ value: Math.min(100, c.student.attempts.filter((a) => a.rankedEligible && a.accuracy >= 80).length), target: 100, label: 'eligible quizzes' }),
  },
  {
    id: 'perfect_score',
    name: 'Perfect Score',
    description: 'Score 100% on an eligible quiz.',
    icon: 'Sparkles',
    tier: 'gold',
    xp: 150,
    check: (c) => c.student.attempts.some((a) => a.accuracy === 100 && a.rankedEligible),
  },
  {
    id: 'comeback_champion',
    name: 'Comeback Champion',
    description: 'Improve a topic by at least 20 points after targeted revision.',
    icon: 'TrendingUp',
    tier: 'gold',
    xp: 180,
    check: (c) => Object.values(c.student.mastery).some((m) => m.trend >= 20 && m.evidenceCount >= 5),
  },
  {
    id: 'streak_3',
    name: 'Warm Start',
    description: 'Study on three days in a row.',
    icon: 'Flame',
    tier: 'bronze',
    xp: 50,
    check: (c) => c.streak >= 3,
    progress: (c) => ({ value: Math.min(3, c.streak), target: 3, label: 'day streak' }),
  },
  {
    id: 'streak_7',
    name: 'Consistency King',
    description: 'Study consistently for seven days in a row.',
    icon: 'CalendarCheck2',
    tier: 'gold',
    xp: 180,
    check: (c) => c.streak >= 7,
    progress: (c) => ({ value: Math.min(7, c.streak), target: 7, label: 'day streak' }),
  },
  {
    id: 'streak_30',
    name: 'Habit Architect',
    description: 'Build a 30-day study streak.',
    icon: 'Trophy',
    tier: 'special',
    xp: 500,
    check: (c) => c.streak >= 30,
    progress: (c) => ({ value: Math.min(30, c.streak), target: 30, label: 'day streak' }),
  },
  {
    id: 'subject_master',
    name: 'Subject Master',
    description: 'Reach 85% average mastery in a subject, with real evidence.',
    icon: 'GraduationCap',
    tier: 'gold',
    xp: 260,
    check: (c) => dominantSubjectMastery(c.student) >= 85,
    progress: (c) => ({ value: Math.round(dominantSubjectMastery(c.student)), target: 85, label: '% mastery' }),
  },
  {
    id: 'focus_five',
    name: 'Focus Master',
    description: 'Complete five focused study sessions.',
    icon: 'Timer',
    tier: 'silver',
    xp: 100,
    check: (c) => c.student.sessions.filter((s) => s.mode === 'focus').length >= 5,
    progress: (c) => ({ value: Math.min(5, c.student.sessions.filter((s) => s.mode === 'focus').length), target: 5, label: 'focus sessions' }),
  },
  {
    id: 'focus_twenty',
    name: 'Deep Work',
    description: 'Complete 20 focused study sessions.',
    icon: 'TimerReset',
    tier: 'gold',
    xp: 220,
    check: (c) => c.student.sessions.filter((s) => s.mode === 'focus').length >= 20,
    progress: (c) => ({ value: Math.min(20, c.student.sessions.filter((s) => s.mode === 'focus').length), target: 20, label: 'focus sessions' }),
  },
  {
    id: 'deadline_hero',
    name: 'Deadline Hero',
    description: 'Complete five tasks on or before their deadline.',
    icon: 'ShieldCheck',
    tier: 'silver',
    // Tasks never give XP, so this badge is recognition only.
    xp: 0,
    check: (c) => onTimeCompletions(c.student) >= 5,
    progress: (c) => ({ value: Math.min(5, onTimeCompletions(c.student)), target: 5, label: 'on-time tasks' }),
  },
  {
    id: 'hard_mode',
    name: 'Hard Mode Hero',
    description: 'Earn 80%+ on a Hard Mode quiz.',
    icon: 'Swords',
    tier: 'silver',
    xp: 140,
    check: (c) => c.student.attempts.some((a) => a.difficulty === 'hard' && a.accuracy >= 80),
  },
  {
    id: 'rising_star',
    name: 'Rising Star',
    description: 'Grow this month’s quiz count by 50% or more over last month.',
    icon: 'Rocket',
    tier: 'silver',
    xp: 130,
    check: (c) => previousMonthQuizCount(c.student) > 0 && currentMonthQuizCount(c.student) >= previousMonthQuizCount(c.student) * 1.5,
  },
  {
    id: 'monthly_champion',
    name: 'Monthly Champion',
    description: 'Finish first on a monthly leaderboard.',
    icon: 'Medal',
    tier: 'special',
    xp: 400,
    check: (c) => c.history.some((h) => h.entries[0]?.studentId === c.profileId),
  },
]

export function evaluateAchievements(ctx: AchievementContext): string[] {
  return ACHIEVEMENTS.filter((a) => a.check(ctx)).map((a) => a.id)
}

export function newAchievements(ctx: AchievementContext, unlocked: AchievementRecord[]): AchievementDef[] {
  const unlockedIds = new Set(unlocked.map((a) => a.id))
  return ACHIEVEMENTS.filter((a) => !unlockedIds.has(a.id) && a.check(ctx))
}

export function achievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id)
}

export const LEVELS = [0, 120, 300, 600, 1000, 1500, 2200, 3000, 4000, 5200, 6600, 8200, 10000]

export function levelForXp(xp: number): { level: number; current: number; needed: number; progress: number; nextXp: number } {
  let level = 1
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i]) level = i + 1
  }
  const nextXp = LEVELS[level] ?? LEVELS[LEVELS.length - 1] + 2000 * (level - LEVELS.length + 1)
  const current = LEVELS[level - 1] ?? 0
  return {
    level,
    current: xp - current,
    needed: Math.max(1, nextXp - current),
    progress: Math.max(0, Math.min(1, (xp - current) / Math.max(1, nextXp - current))),
    nextXp,
  }
}

export interface Challenge {
  id: string
  title: string
  description: string
  target: number
  progress: number
  unit: string
  reward: number
  period: 'daily' | 'weekly' | 'monthly'
}

export function challengesFor(student: StudentData, streak: number, history: LeaderboardHistory[]): Challenge[] {
  const today = new Date().toDateString()
  const todaySessions = student.sessions.filter((s) => new Date(s.date).toDateString() === today).reduce((sum, s) => sum + s.minutes, 0)
  const todayQuizzes = student.attempts.filter((a) => new Date(a.completedAt).toDateString() === today).length
  const weekStart = new Date()
  weekStart.setDate(weekStart.getDate() - 6)
  const weekQuizzes = student.attempts.filter((a) => new Date(a.completedAt) >= weekStart).length
  return [
    {
      id: 'daily_focus',
      title: 'One focused block',
      description: 'Complete any focus session today.',
      target: 1,
      progress: Math.min(1, student.sessions.filter((s) => new Date(s.date).toDateString() === today && s.mode === 'focus').length),
      unit: 'session',
      reward: 25,
      period: 'daily',
    },
    {
      id: 'daily_study',
      title: 'Move the needle',
      description: 'Study for at least 20 minutes today.',
      target: 20,
      progress: Math.min(20, todaySessions),
      unit: 'min',
      reward: 30,
      period: 'daily',
    },
    {
      id: 'weekly_quiz',
      title: 'Practice sprint',
      description: 'Complete 3 quizzes this week.',
      target: 3,
      progress: Math.min(3, weekQuizzes),
      unit: 'quizzes',
      reward: 80,
      period: 'weekly',
    },
    {
      id: 'daily_retrieval',
      title: 'Retrieval reps',
      description: 'Complete 1 quiz today.',
      target: 1,
      progress: Math.min(1, todayQuizzes),
      unit: 'quiz',
      reward: 20,
      period: 'daily',
    },
    {
      id: 'monthly_consistent',
      title: 'Monthly rhythm',
      description: 'Reach a 10-day streak this month.',
      target: 10,
      progress: Math.min(10, streak),
      unit: 'days',
      reward: 150,
      period: 'monthly',
    },
  ]
}
