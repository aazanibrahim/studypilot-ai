import type { AppState, CommunityStudent, LeaderboardHistory, Profile, QuizAttempt, StudentData } from '../types'
import { monthKey, monthLabel } from './utils'

export const RANK_PASS = 80
export const MIN_RANKED_QUESTIONS = 5
export const LEADERBOARD_TIMEZONE = 'UTC (configured consistently for all demo data)'

export interface RankedQuizSummary {
  uniqueKeys: Set<string>
  quizzes: number
  accuracy: number
  subjectCounts: Record<string, number>
}

export function summariseRankedAttempts(attempts: QuizAttempt[], month = monthKey(), subjectId?: string): RankedQuizSummary {
  const byKey = new Map<string, QuizAttempt>()
  for (const attempt of attempts) {
    if (!attempt.rankedEligible) continue
    if (attempt.questionCount < MIN_RANKED_QUESTIONS) continue
    if (attempt.accuracy < RANK_PASS) continue
    if (monthKey(new Date(attempt.completedAt)) !== month) continue
    if (subjectId && attempt.subjectId !== subjectId) continue
    // Each unique eligible quiz counts once. If repeated, keep the highest
    // accuracy but still one count.
    const existing = byKey.get(attempt.quizKey)
    if (!existing || attempt.accuracy > existing.accuracy) byKey.set(attempt.quizKey, attempt)
  }
  const unique = [...byKey.values()]
  const subjectCounts: Record<string, number> = {}
  for (const attempt of unique) {
    subjectCounts[attempt.subjectId] = (subjectCounts[attempt.subjectId] ?? 0) + 1
  }
  return {
    uniqueKeys: new Set(byKey.keys()),
    quizzes: unique.length,
    accuracy: unique.length ? Math.round(unique.reduce((s, a) => s + a.accuracy, 0) / unique.length) : 0,
    subjectCounts,
  }
}

export type LeaderboardCategory = 'overall' | 'grade' | 'classroom' | 'subject'

export interface LeaderboardEntry {
  studentId: string
  name: string
  avatar: string
  gradeLevel: number
  className: string
  quizzes: number
  accuracy: number
  xp: number
  streak: number
  badges: string[]
  isCurrent: boolean
  rank: number
  hidden?: boolean
  statsHidden?: boolean
  xpHidden?: boolean
  streakHidden?: boolean
  badgesHidden?: boolean
  source: 'profile' | 'demo'
}

export interface LeaderboardResult {
  entries: LeaderboardEntry[]
  currentRank: number | null
  currentEntry: LeaderboardEntry | null
  nextEntry: LeaderboardEntry | null
  total: number
  month: string
  monthLabel: string
  category: LeaderboardCategory
  passesNeeded: number
  threshold: number
}

export function classroomForProfile(state: AppState, profileId: string): string | null {
  const classroom = state.classrooms.find((c) => c.studentIds.includes(profileId))
  return classroom?.id ?? null
}

export function classroomName(state: AppState, profileId: string): string {
  const id = classroomForProfile(state, profileId)
  return state.classrooms.find((c) => c.id === id)?.name ?? 'Independent'
}

function profileEntryFromAttempts(state: AppState, profile: Profile, student: StudentData, month: string, subjectId: string | undefined, activeId: string): LeaderboardEntry | null {
  const summary = summariseRankedAttempts(student.attempts, month, subjectId)
  if (!summary.quizzes && !student.attempts.length) return null
  const classId = classroomForProfile(state, profile.id)
  const className = state.classrooms.find((c) => c.id === classId)?.name ?? 'Independent'
  return {
    studentId: profile.id,
    name: profile.displayName,
    avatar: profile.avatar,
    gradeLevel: profile.gradeLevel ?? 0,
    className,
    quizzes: summary.quizzes,
    accuracy: summary.accuracy,
    xp: student.xp,
    streak: 0,
    badges: student.achievements.map((a) => a.id),
    isCurrent: activeId === profile.id,
    rank: 0,
    source: 'profile',
  }
}

function communityEntry(c: CommunityStudent, state: AppState, activeId: string, subjectId?: string): LeaderboardEntry {
  const quizzes = subjectId ? (c.subjectCounts[subjectId] ?? 0) : c.monthlyQuizCount
  return {
    studentId: c.id,
    name: c.name,
    avatar: c.avatar,
    gradeLevel: c.gradeLevel,
    className: state.classrooms.find((cl) => cl.id === c.classroomId)?.name ?? 'Independent',
    quizzes,
    accuracy: c.accuracy,
    xp: c.xp,
    streak: c.streak,
    badges: c.badges,
    isCurrent: c.id === activeId,
    rank: 0,
    source: 'demo',
  }
}

export function computeLeaderboard(
  state: AppState,
  activeProfile: Profile,
  category: LeaderboardCategory,
  subjectId?: string,
  month = monthKey(),
): LeaderboardResult {
  const activeStudent = state.students[activeProfile.id]
  const baseEntries: LeaderboardEntry[] = []

  for (const profile of state.profiles.filter((p) => p.role === 'student')) {
    const data = state.students[profile.id]
    if (!data) continue
    const entry = profileEntryFromAttempts(state, profile, data, month, subjectId, activeProfile.id)
    if (entry) baseEntries.push(entry)
  }
  for (const c of state.community) {
    baseEntries.push(communityEntry(c, state, activeProfile.id, subjectId))
  }

  let filtered = baseEntries
  if (category === 'grade' && activeProfile.gradeLevel) {
    filtered = baseEntries.filter((e) => e.gradeLevel === activeProfile.gradeLevel)
  } else if (category === 'classroom') {
    const classId = classroomForProfile(state, activeProfile.id)
    if (classId) {
      const ids = new Set(state.classrooms.find((c) => c.id === classId)?.studentIds ?? [])
      filtered = baseEntries.filter((e) => ids.has(e.studentId) || state.community.find((c) => c.id === e.studentId && c.classroomId === classId))
    }
  }

  // Privacy: the active learner can opt out entirely. Other demonstration
  // profiles use public demonstration defaults only.
  const activePrefs = activeProfile.preferences.privacy
  if (!activePrefs.communityOptIn || !activePrefs.leaderboardOptIn) {
    filtered = filtered.filter((e) => !e.isCurrent)
  }

  const scored = filtered
    .map((e) => ({
      ...e,
      name: e.studentId === activeProfile.id && activePrefs.anonymous ? 'Anonymous Learner' : e.name,
      xp: e.studentId === activeProfile.id && activePrefs.hideXp ? 0 : e.xp,
      streak: e.studentId === activeProfile.id && activePrefs.hideStreak ? 0 : e.streak,
      badges: e.studentId === activeProfile.id && activePrefs.hideAchievements ? [] : e.badges,
      statsHidden: e.studentId === activeProfile.id && activePrefs.hideStats,
      xpHidden: e.studentId === activeProfile.id && activePrefs.hideXp,
      streakHidden: e.studentId === activeProfile.id && activePrefs.hideStreak,
      badgesHidden: e.studentId === activeProfile.id && activePrefs.hideAchievements,
    }))
    .filter((e) => e.quizzes > 0)
    .sort((a, b) => b.quizzes - a.quizzes || b.accuracy - a.accuracy || a.name.localeCompare(b.name))

  let previous: { quizzes: number; accuracy: number } | null = null
  let rank = 0
  scored.forEach((entry, index) => {
    if (previous && previous.quizzes === entry.quizzes && previous.accuracy === entry.accuracy) {
      entry.rank = rank
    } else {
      rank = index + 1
      entry.rank = rank
      previous = { quizzes: entry.quizzes, accuracy: entry.accuracy }
    }
  })

  const currentEntry = activeProfile.role === 'student' ? scored.find((e) => e.studentId === activeProfile.id) ?? null : null
  const nextEntry = currentEntry ? scored.filter((e) => e.rank < (currentEntry.rank ?? 0)).slice(-1)[0] ?? null : scored[2] ?? null
  const currentCount = currentEntry?.quizzes ?? 0
  const aboveCount = nextEntry?.quizzes ?? currentCount
  const passesNeeded = currentEntry ? Math.max(1, aboveCount - currentCount + 1) : 1

  return {
    entries: scored,
    currentRank: currentEntry?.rank ?? null,
    currentEntry,
    nextEntry,
    total: scored.length,
    month,
    monthLabel: monthLabel(month),
    category,
    passesNeeded,
    threshold: RANK_PASS,
  }
}

export function leaderboardHistoryFor(state: AppState, month: string): LeaderboardHistory | undefined {
  return state.history.find((h) => h.month === month)
}

export function archiveFromLeaderboard(
  state: AppState,
  previousMonth: string,
  entries: LeaderboardEntry[],
): LeaderboardHistory {
  return {
    month: previousMonth,
    entries: entries.slice(0, 20).map((e) => ({
      studentId: e.studentId,
      name: e.name,
      avatar: e.avatar,
      gradeLevel: e.gradeLevel,
      className: e.className,
      quizzes: e.quizzes,
      accuracy: e.accuracy,
    })),
  }
}

export function monthResetCountdown(now = new Date()): { days: number; hours: number; minutes: number } {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0))
  const diff = next.getTime() - now.getTime()
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
  }
}

export function uniqueQuizKey(base: string, existing: QuizAttempt[]): string {
  let key = base
  let n = 2
  while (existing.some((a) => a.quizKey === key)) {
    key = `${base}#${n}`
    n++
  }
  return key
}

export function demoSameGrade(state: AppState, profile: Profile): CommunityStudent[] {
  return state.community.filter((c) => c.gradeLevel === (profile.gradeLevel ?? 0))
}

export function topCommunity(state: AppState, limit = 6): CommunityStudent[] {
  return [...state.community].sort((a, b) => b.monthlyQuizCount - a.monthlyQuizCount || b.accuracy - a.accuracy).slice(0, limit)
}
