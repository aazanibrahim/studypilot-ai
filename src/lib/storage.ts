import type { AppState, Profile } from '../types'
import { seedAppState, defaultWidgets } from '../data/seed'
import { defaultAppearance, LIGHT_BASE, DARK_BASE } from '../data/themes'
import { defaultShop } from '../data/shop'
import { computeMastery } from './mastery'
import { dateKey, monthKey, uid } from './utils'
import { defaultFeatureAccess } from './features'

export const STORAGE_KEY = 'studypilot:v1'
export const ONBOARDING_KEY = 'studypilot:onboarded:v1'

function deepMerge<T>(base: T, patch: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(patch) ? patch : base) as T
  if (base && typeof base === 'object') {
    if (!patch || typeof patch !== 'object') return base
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) }
    for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
      const baseValue = (base as Record<string, unknown>)[key]
      out[key] = baseValue && typeof baseValue === 'object' && !Array.isArray(baseValue) ? deepMerge(baseValue, value) : value
    }
    return out as T
  }
  return (patch === undefined ? base : patch) as T
}

function normaliseProfile(p: Profile, index: number): Profile {
  const role = p.role ?? 'student'
  const grade = p.gradeLevel
  const appearanceDefault = defaultAppearance(role, grade)
  const appearance = deepMerge(appearanceDefault, p.preferences?.appearance ?? {})
  // Older/partial theme objects may miss tokens.
  appearance.light = deepMerge({ ...LIGHT_BASE }, appearance.light ?? {})
  appearance.dark = deepMerge({ ...DARK_BASE }, appearance.dark ?? {})
  appearance.customThemes = Array.isArray(appearance.customThemes) ? appearance.customThemes : []
  const widgets = Array.isArray(p.preferences?.dashboard?.widgets) && p.preferences.dashboard.widgets.length
    ? p.preferences.dashboard.widgets
    : defaultWidgets(role, grade)
  return {
    ...p,
    id: p.id || `profile_${index}`,
    role,
    displayName: p.displayName || `Learner ${index + 1}`,
    avatar: p.avatar || 'fox',
    createdAt: p.createdAt || new Date().toISOString(),
    mode: p.mode ?? 'demo',
    reportPrefs: p.reportPrefs ?? (role === 'parent' ? { weekly: true, monthly: true, includeGrades: true, includeQuizzes: true, includeStudyTime: true, includeRecommendations: true } : undefined),
    teacherPrefs: role === 'teacher'
      ? {
          defaultClassroomId: p.teacherPrefs?.defaultClassroomId || 'class_8b',
          defaultAssignmentType: p.teacherPrefs?.defaultAssignmentType ?? 'homework',
          defaultDueDays: Number.isFinite(p.teacherPrefs?.defaultDueDays) ? Math.max(0, Math.min(30, p.teacherPrefs!.defaultDueDays)) : 3,
          defaultDueTime: p.teacherPrefs?.defaultDueTime || '18:00',
          notifyStudents: p.teacherPrefs?.notifyStudents !== false,
        }
      : p.teacherPrefs,
    preferences: {
      appearance,
      dashboard: deepMerge({ widgets, navStyle: 'sidebar', defaultPage: '/', showConfetti: true, dense: false, startHereDismissed: false }, p.preferences?.dashboard ?? {}),
      study: deepMerge(
        {
          dailyGoalMinutes: grade && grade <= 3 ? 20 : 60,
          dailyGoalMetric: 'minutes' as const,
          dailyGoalCoins: 100,
          dailyGoalQuizzes: 3,
          availableMinutes: { mon: 45, tue: 45, wed: 45, thu: 45, fri: 45, sat: 60, sun: 30 },
          preferredDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
          preferredSubjects: [],
          learningStyles: ['practice'],
          weakTopicKeys: [],
          subjectDifficulty: 'balanced',
          quizDifficulty: 'standard',
          quizQuestions: 6,
          quizTimeLimitSeconds: 300,
          quizTimed: true,
          focusMinutes: 25,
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
        p.preferences?.study ?? {},
      ),
      ai: deepMerge(
        {
          explanationLevel: 'grade',
          detail: 'medium',
          tone: 'encouraging',
          recommendationFrequency: 'balanced',
          autoPlan: true,
          adaptive: true,
          questionTypes: ['mcq', 'truefalse', 'multi', 'short', 'math'],
          weakFirst: true,
        },
        p.preferences?.ai ?? {},
      ),
      notifications: deepMerge(
        {
          enabled: true,
          sound: true,
          effects: true,
          clicks: true,
          volume: 0.6,
          quietHours: { enabled: false, start: '21:30', end: '07:00' },
          dnd: false,
          desktop: false,
          categories: {
            homework: { enabled: true, offsets: [1440, 60] },
            test: { enabled: true, offsets: [1440, 60] },
            exam: { enabled: true, offsets: [10080, 1440, 30] },
            study: { enabled: true, offsets: [15] },
            revision: { enabled: true, offsets: [1440] },
            goal: { enabled: true, offsets: [0] },
            achievement: { enabled: true, offsets: [0] },
            teacher: { enabled: true, offsets: [0] },
            community: { enabled: false, offsets: [0] },
          },
        },
        p.preferences?.notifications ?? {},
      ),
      popQuiz: deepMerge(
        {
          enabled: true,
          mode: 'random',
          frequencyMinutes: 90,
          randomMin: 60,
          randomMax: 120,
          minGapMinutes: 30,
          maxPerDay: 4,
          questionCount: 5,
          difficulty: 'standard',
          subjects: [],
          types: ['mcq', 'truefalse', 'short'],
          timeLimitSeconds: 180,
          sound: true,
          animation: true,
          allowedStart: '07:00',
          allowedEnd: '20:30',
          weakPriority: true,
        },
        p.preferences?.popQuiz ?? {},
      ),
      privacy: deepMerge(
        { communityOptIn: true, leaderboardOptIn: true, profileVisible: true, anonymous: false, hideStats: false, hideXp: false, hideStreak: false, hideAchievements: false },
        p.preferences?.privacy ?? {},
      ),
      // Shop / leaderboard / XP default by grade (off for grade 8+) when older saved data has no value.
      gamification: deepMerge({ enabled: true, animations: true, challenges: true, ...defaultFeatureAccess(p.gradeLevel, p.role) }, p.preferences?.gamification ?? {}),
    },
  }
}

export function normaliseState(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') return seedAppState()
  const state = raw as AppState
  if (!Array.isArray(state.profiles) || state.profiles.length === 0) return seedAppState()
  const profiles = state.profiles.map(normaliseProfile)
  const students = { ...(state.students ?? {}) }
  for (const profile of profiles) {
    if (profile.role === 'student' && !students[profile.id]) {
      students[profile.id] = {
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
        popQuiz: { nextAt: new Date(Date.now() + 90 * 60000).toISOString(), shownToday: 0, dayKey: dateKey(), lastShownAt: null, skipped: 0 },
        xp: 0,
        challengeProgress: {},
        shop: defaultShop(profile.avatar, 250),
      }
    }
    if (students[profile.id]) {
      const s = students[profile.id]
      s.subjects = Array.isArray(s.subjects) ? s.subjects : []
      s.tasks = Array.isArray(s.tasks) ? s.tasks : []
      s.notes = Array.isArray(s.notes) ? s.notes : []
      s.flashcards = Array.isArray(s.flashcards) ? s.flashcards : []
      s.attempts = Array.isArray(s.attempts) ? s.attempts : []
      s.grades = Array.isArray(s.grades) ? s.grades : []
      s.sessions = Array.isArray(s.sessions) ? s.sessions : []
      s.notifications = Array.isArray(s.notifications) ? s.notifications : []
      s.achievements = Array.isArray(s.achievements) ? s.achievements : []
      s.seeQuestionIds = Array.isArray(s.seeQuestionIds) ? s.seeQuestionIds : []
      s.challengeProgress = s.challengeProgress ?? {}
      if (!s.shop) {
        s.shop = defaultShop(profile.avatar, 250)
      } else {
        s.shop.coins = Number.isFinite(s.shop.coins) ? s.shop.coins : 250
        s.shop.ownedAvatars = Array.isArray(s.shop.ownedAvatars) ? s.shop.ownedAvatars : []
        s.shop.ownedItems = Array.isArray(s.shop.ownedItems) ? s.shop.ownedItems : []
        s.shop.ledger = Array.isArray(s.shop.ledger) ? s.shop.ledger : []
      }
      if (profile.role === 'student' && !profile.avatar.startsWith('data:image/') && !s.shop.ownedAvatars.includes(profile.avatar)) {
        s.shop.ownedAvatars.push(profile.avatar)
      }
      // The parent focus goal was removed; drop any rule saved by older builds.
      delete (s as { focusLock?: unknown }).focusLock
      // Older builds granted Maya an unrealistic 100k demo balance. Remove that grant once.
      if ((state.version ?? 1) < 3 && profile.id === 'maya') {
        const grants = s.shop.ledger.filter((e) => e.label === 'Demo coin grant')
        if (grants.length) {
          const granted = grants.reduce((sum, e) => sum + e.amount, 0)
          s.shop.ledger = s.shop.ledger.filter((e) => e.label !== 'Demo coin grant')
          s.shop.coins = Math.max(0, s.shop.coins - granted)
        } else if (s.shop.coins >= 100000) {
          s.shop.coins = 1250
        }
      }
      if (!s.popQuiz) {
        s.popQuiz = { nextAt: new Date(Date.now() + 90 * 60000).toISOString(), shownToday: 0, dayKey: dateKey(), lastShownAt: null, skipped: 0 }
      }
      if (s.popQuiz.dayKey !== dateKey()) {
        s.popQuiz = { ...s.popQuiz, dayKey: dateKey(), shownToday: 0 }
      }
      s.mastery = computeMastery(s, s.subjects)
    }
  }
  const activeProfileId = profiles.some((p) => p.id === state.activeProfileId) ? state.activeProfileId : profiles[0].id
  return {
    version: 3,
    activeProfileId,
    profiles,
    students,
    community: Array.isArray(state.community) ? state.community : [],
    history: Array.isArray(state.history) ? state.history : [],
    classrooms: Array.isArray(state.classrooms) ? state.classrooms : [],
    assignments: Array.isArray(state.assignments) ? state.assignments : [],
    announcements: Array.isArray(state.announcements) ? state.announcements : [],
    firedReminders: Array.isArray(state.firedReminders) ? state.firedReminders : [],
    lastLeaderboardMonth: state.lastLeaderboardMonth || monthKey(),
    settingsVersion: state.settingsVersion ?? 1,
    parentControls: state.parentControls && typeof state.parentControls === 'object' ? state.parentControls : {},
  }
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return normaliseState(JSON.parse(raw))
  } catch (err) {
    console.warn('StudyPilot could not read saved data; starting from demonstration data.', err)
    return null
  }
}

let saveTimer: number | undefined
export function saveState(state: AppState) {
  try {
    window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch (err) {
        console.error('StudyPilot could not save state. Storage may be full.', err)
        window.dispatchEvent(new CustomEvent('sp:toast', { detail: { id: `save_${Date.now()}`, message: 'StudyPilot could not save to this browser. Storage may be full — export your data from Settings now.', kind: 'error' } }))
      }
    }, 180)
  } catch {
    // SSR / restricted storage safety.
  }
}

export function saveStateNow(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (err) {
    console.error('StudyPilot could not save state.', err)
    window.dispatchEvent(new CustomEvent('sp:toast', { detail: { id: `save_${Date.now()}`, message: 'StudyPilot could not save to this browser. Export your data from Settings.', kind: 'error' } }))
  }
}

export function hasOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_KEY) === 'true'
  } catch {
    return false
  }
}

export function setOnboarded(value = true) {
  try {
    if (value) localStorage.setItem(ONBOARDING_KEY, 'true')
    else localStorage.removeItem(ONBOARDING_KEY)
  } catch {
    // ignore
  }
}

export function exportStateJSON(state: AppState): string {
  return JSON.stringify({ app: 'StudyPilot AI', exportedAt: new Date().toISOString(), schema: 1, state }, null, 2)
}
