import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type {
  Assignment,
  Announcement,
  AppState,
  Flashcard,
  GradeEntry,
  MasteryEntry,
  Note,
  PopQuizPrefs,
  Profile,
  QuizAttempt,
  CharacterLook,
  PlayerShop,
  Role,
  StudentData,
  StudySession,
  Subject,
  Task,
  AppearancePrefs,
} from '../types'
import { createProfile, defaultNotifications, defaultPopQuiz, defaultWidgets, emptyStudentData, seedAppState, SUBJECT_PRESETS } from '../data/seed'
import { defaultAppearance, packDefaults, presetTokens, THEME_PRESETS } from '../data/themes'
import { exportStateJSON, hasOnboarded as readOnboarded, loadState, normaliseState, saveState, saveStateNow, setOnboarded as writeOnboarded } from '../lib/storage'
import { computeMastery } from '../lib/mastery'
import { newAchievements } from '../lib/achievements'
import { quizCoinReward, type CoinReward } from '../lib/economy'
import { characterUnlocked, defaultCharacter, defaultShop, isAvatarOwned, ownsItem, shopItem, CHARACTER_ACCESSORIES, CHARACTER_BASES, CHARACTER_BACKGROUNDS, CHARACTER_HATS, CHARACTER_SETS, ownedCharacterOption } from '../data/shop'
import { computeLeaderboard, archiveFromLeaderboard, monthResetCountdown } from '../lib/leaderboard'
import { dueReminders, reminderNotification, withinQuietHours } from '../lib/reminders'
import { studyStreak } from '../lib/priority'
import { uid, dateKey, monthKey } from '../lib/utils'
import { getTopicsForSubject } from '../data/questions'
import { removeProfile } from '../lib/profiles'
import { toggleTaskInList } from '../lib/tasks'
import { playEffectFor, type SoundEffect } from '../lib/sfx'
import { useCloudSync, type CloudStatus } from './useCloudSync'
import type { CloudDocs } from '../lib/cloudDocs'
import { canControlChild, defaultFeatureAccess, featuresFor, setControl, type FeatureKey, type FeatureStatus } from '../lib/features'

export interface ToastMessage {
  id: string
  message: string
  kind: 'success' | 'info' | 'warning' | 'achievement' | 'error'
  /** Optional button, e.g. "Make a quiz", that opens an in-app page. */
  action?: { label: string; to: string }
}

export function toast(message: string, kind: ToastMessage['kind'] = 'success', action?: ToastMessage['action']) {
  window.dispatchEvent(new CustomEvent('sp:toast', { detail: { id: uid('toast'), message, kind, action } }))
}

export interface OnboardingInput {
  role: Role
  name: string
  avatar: string
  grade: number
  subjectKeys: string[]
  themePreset: string
  themeMode: 'light' | 'dark' | 'system'
  learningStyles: string[]
  dailyGoalMinutes: number
  availableMinutes: Record<string, number>
  weakTopicKeys: string[]
  notificationsEnabled: boolean
  examReminderOffsets: number[]
  homeworkReminderOffsets: number[]
  popQuizEnabled: boolean
  popQuizFrequency: number
  popQuizQuestions: number
  communityOptIn: boolean
  leaderboardOptIn: boolean
}

interface StoreContextValue {
  state: AppState
  activeProfile: Profile
  activeStudent: StudentData
  onboarded: boolean
  activeMastery: Record<string, MasteryEntry>
  /** Shop / leaderboard / XP access for the active profile (own switches + parent blocks). */
  features: Record<FeatureKey, FeatureStatus>
  /** Parent only: allow (true) or block (false) a feature for a linked child. */
  setParentControl: (childId: string, key: FeatureKey, allowed: boolean) => void
  demoProfiles: Profile[]
  setActiveProfile: (id: string) => void
  updateProfile: (patch: Partial<Profile>) => void
  updatePrefs: <K extends keyof Profile['preferences']>(section: K, patch: Partial<Profile['preferences'][K]>) => void
  setGradeLevel: (grade: number) => void
  setThemeMode: (mode: Profile['preferences']['appearance']['mode']) => void
  applyThemePreset: (presetId: string) => void
  saveCustomTheme: (name: string) => void
  applyCustomTheme: (id: string) => void
  deleteCustomTheme: (id: string) => void
  resetCategory: (section: keyof Profile['preferences']) => void
  resetAllSettings: () => void
  addSubject: (subject: Subject) => void
  updateSubject: (subject: Subject) => void
  deleteSubject: (id: string) => void
  addTask: (task: Task) => void
  addTasks: (tasks: Task[]) => void
  updateTask: (task: Task) => void
  deleteTask: (id: string) => void
  toggleTask: (id: string) => void
  addNote: (note: Note) => void
  updateNote: (note: Note) => void
  deleteNote: (id: string) => void
  addFlashcard: (card: Flashcard) => void
  updateFlashcard: (card: Flashcard) => void
  deleteFlashcard: (id: string) => void
  reviewFlashcard: (id: string, quality: 'again' | 'hard' | 'good' | 'easy') => void
  addGrade: (grade: GradeEntry) => void
  deleteGrade: (id: string) => void
  submitQuiz: (attempt: QuizAttempt, questionIds: string[]) => { newAchievements: string[]; coinReward: CoinReward }
  recordSession: (session: Omit<StudySession, 'id'>) => void
  purchaseShopItem: (itemId: string) => { ok: boolean; message: string }
  equipAvatar: (avatarId: string) => { ok: boolean; message: string }
  setCustomAvatar: (dataUrl: string) => { ok: boolean; message: string }
  saveCharacter: (look: CharacterLook) => { ok: boolean; message: string }
  applyCharacterSet: (setId: string) => { ok: boolean; message: string }
  setManualMastery: (topicKey: string, value: number | null) => void
  updatePopRuntime: (patch: Partial<StudentData['popQuiz']>) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  dismissNotification: (id: string) => void
  snoozeNotification: (id: string, minutes: number) => void
  clearNotifications: () => void
  addTeacherAssignment: (input: { classroomId: string; title: string; type: Task['type']; due: string; instructions: string }) => void
  addGradeToStudent: (studentId: string, grade: GradeEntry) => void
  addAnnouncement: (input: { classroomId: string; title: string; body: string }) => void
  /** Creates the profile and returns its id. */
  completeOnboarding: (input: OnboardingInput) => string
  skipOnboarding: () => void
  /** Marks onboarding as done without changing the active profile (used after sign-in). */
  finishOnboarding: () => void
  resetDemoData: () => void
  /** Removes a profile and its study data. Returns an error message or null. */
  deleteProfile: (profileId: string) => string | null
  clearStudyHistory: () => void
  importState: (raw: string) => void
  exportState: () => string
  restartOnboarding: () => void
  getActiveQuizMonth: () => { days: number; hours: number; minutes: number }
  allProfiles: Profile[]
  /** Live shared data through Supabase: off, signed out, connecting, live or error. */
  cloudStatus: CloudStatus
  /** Lays a full cloud download over local data (cloud sign-in on a new device). */
  applyCloudDocs: (docs: CloudDocs) => void
}

const StoreContext = createContext<StoreContextValue | null>(null)

function mergePrefs<T>(base: T, patch: Partial<T>): T {
  if (!patch || typeof patch !== 'object') return base
  const out = { ...(base as Record<string, unknown>) }
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    const old = (base as Record<string, unknown>)[key]
    out[key] = old && typeof old === 'object' && !Array.isArray(old) && value && typeof value === 'object' && !Array.isArray(value)
      ? mergePrefs(old, value as Record<string, unknown>)
      : value
  }
  return out as T
}

function emptyMastery() {
  return {} as StudentData['mastery']
}

function readInitial(): { state: AppState; onboarded: boolean } {
  const saved = loadState()
  if (saved) return { state: saved, onboarded: readOnboarded() }
  return { state: normaliseState(seedAppState()), onboarded: readOnboarded() }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readInitial, [])
  const [state, setState] = useState<AppState>(initial.state)
  const [onboarded, setOnboardedState] = useState(initial.onboarded)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    saveState(state)
  }, [state])

  const { cloudStatus, applyCloudDocs } = useCloudSync(state, setState)

  useEffect(() => {
    const beforeUnload = () => saveStateNow(stateRef.current)
    window.addEventListener('beforeunload', beforeUnload)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      saveStateNow(stateRef.current)
    }
  }, [])

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0],
    [state.profiles, state.activeProfileId],
  )
  const activeStudent = useMemo(
    () => state.students[activeProfile.id] ?? emptyStudentData(),
    [state.students, activeProfile.id],
  )
  const features = useMemo(() => featuresFor(state, state.activeProfileId), [state.profiles, state.parentControls, state.activeProfileId])
  const activeMastery = useMemo(
    () => Object.keys(activeStudent.mastery ?? {}).length ? activeStudent.mastery : computeMastery(activeStudent, activeStudent.subjects),
    [activeStudent],
  )

  const mutateStudent = useCallback((mutator: (data: StudentData) => StudentData) => {
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid] ?? emptyStudentData()
      const next = mutator(data)
      return { ...prev, students: { ...prev.students, [sid]: next } }
    })
  }, [])

  const updatePrefs = useCallback(<K extends keyof Profile['preferences']>(section: K, patch: Partial<Profile['preferences'][K]>) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId
          ? { ...p, preferences: { ...p.preferences, [section]: mergePrefs(p.preferences[section], patch) } }
          : p,
      ),
    }))
  }, [])

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === prev.activeProfileId ? { ...p, ...patch } : p)),
    }))
  }, [])

  const setActiveProfile = useCallback((id: string) => {
    setState((prev) => (prev.profiles.some((p) => p.id === id) ? { ...prev, activeProfileId: id } : prev))
  }, [])

  const setGradeLevel = useCallback((grade: number) => {
    setState((prev) => {
      const profile = prev.profiles.find((p) => p.id === prev.activeProfileId)
      if (!profile || profile.role !== 'student') return prev
      const oldStage = profile.gradeLevel ? (profile.gradeLevel <= 3 ? 'j' : profile.gradeLevel <= 6 ? 'e' : profile.gradeLevel <= 9 ? 's' : 'r') : ''
      const newStage = grade <= 3 ? 'j' : grade <= 6 ? 'e' : grade <= 9 ? 's' : 'r'
      const shouldAdapt = profile.preferences.appearance.pack === 'auto'
      let appearance = profile.preferences.appearance
      let widgets = profile.preferences.dashboard.widgets
      if (shouldAdapt) {
        const fresh = defaultAppearance('student', grade)
        appearance = {
          ...fresh,
          mode: profile.preferences.appearance.mode,
          customThemes: profile.preferences.appearance.customThemes,
          backgroundImage: profile.preferences.appearance.backgroundImage,
          highContrast: profile.preferences.appearance.highContrast,
          reducedMotion: profile.preferences.appearance.reducedMotion,
        }
        if (oldStage !== newStage) widgets = defaultWidgets('student', grade)
      }
      return {
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === profile.id
            ? {
                ...p,
                gradeLevel: grade,
                preferences: {
                  ...p.preferences,
                  appearance,
                  dashboard: { ...p.preferences.dashboard, widgets, dense: grade >= 10 },
                },
              }
            : p,
        ),
      }
    })
  }, [])

  const setThemeMode = useCallback(
    (mode: Profile['preferences']['appearance']['mode']) => updatePrefs('appearance', { mode }),
    [updatePrefs],
  )

  const applyThemePreset = useCallback(
    (presetId: string) => {
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) => {
          if (p.id !== prev.activeProfileId) return p
          const preset = THEME_PRESETS.find((t) => t.id === presetId) ?? THEME_PRESETS[0]
          const current = p.preferences.appearance
          const nextPack = preset.pack ?? current.pack
          return {
            ...p,
            preferences: {
              ...p.preferences,
              appearance: {
                ...current,
                ...(nextPack !== 'auto' ? packDefaults(nextPack) : {}),
                presetId,
                light: presetTokens(presetId, 'light'),
                dark: presetTokens(presetId, 'dark'),
                pack: nextPack,
              },
            },
          }
        }),
      }))
      toast('Theme applied to this profile.', 'success')
    },
    [],
  )

  const saveCustomTheme = useCallback((name: string) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p
        const appearance = p.preferences.appearance
        return {
          ...p,
          preferences: {
            ...p.preferences,
            appearance: {
              ...appearance,
              customThemes: [
                ...appearance.customThemes,
                { id: uid('theme'), name, light: appearance.light, dark: appearance.dark, createdAt: new Date().toISOString() },
              ],
            },
          },
        }
      }),
    }))
    toast(`Saved custom theme “${name}”.`, 'success')
  }, [])

  const applyCustomTheme = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p
        const theme = p.preferences.appearance.customThemes.find((t) => t.id === id)
        if (!theme) return p
        return {
          ...p,
          preferences: {
            ...p.preferences,
            appearance: { ...p.preferences.appearance, presetId: 'custom', light: theme.light, dark: theme.dark },
          },
        }
      }),
    }))
    toast('Custom theme applied.', 'success')
  }, [])

  const deleteCustomTheme = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId
          ? {
              ...p,
              preferences: {
                ...p.preferences,
                appearance: { ...p.preferences.appearance, customThemes: p.preferences.appearance.customThemes.filter((t) => t.id !== id) },
              },
            }
          : p,
      ),
    }))
  }, [])

  const defaultPrefsFor = (profile: Profile) => ({
    appearance: defaultAppearance(profile.role, profile.gradeLevel),
    dashboard: {
      widgets: defaultWidgets(profile.role, profile.gradeLevel),
      navStyle: 'sidebar' as const,
      defaultPage: '/',
      showConfetti: true,
      dense: false,
    },
    study: {
      ...seedStudyDefaults(profile.gradeLevel),
    },
    ai: {
      explanationLevel: 'grade' as const,
      detail: 'medium' as const,
      tone: 'encouraging' as const,
      recommendationFrequency: 'balanced' as const,
      autoPlan: true,
      adaptive: true,
      questionTypes: ['mcq', 'truefalse', 'multi', 'short', 'math'] as ('mcq' | 'truefalse' | 'multi' | 'short' | 'math')[],
      weakFirst: true,
    },
    notifications: defaultNotifications(profile.gradeLevel),
    popQuiz: defaultPopQuiz(profile.gradeLevel),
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
    gamification: { enabled: true, animations: true, challenges: true, ...defaultFeatureAccess(profile.gradeLevel, profile.role) },
  })

  const resetCategory = useCallback((section: keyof Profile['preferences']) => {
    setState((prev) => {
      const profile = prev.profiles.find((p) => p.id === prev.activeProfileId)
      if (!profile) return prev
      const defaults = defaultPrefsFor(profile)
      return {
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === profile.id ? { ...p, preferences: { ...p.preferences, [section]: defaults[section] } } : p,
        ),
      }
    })
    toast('Settings category reset.', 'info')
  }, [])

  const resetAllSettings = useCallback(() => {
    setState((prev) => {
      const profile = prev.profiles.find((p) => p.id === prev.activeProfileId)
      if (!profile) return prev
      const defaults = defaultPrefsFor(profile)
      return { ...prev, profiles: prev.profiles.map((p) => (p.id === profile.id ? { ...p, preferences: defaults } : p)) }
    })
    toast('All appearance and study settings restored to defaults.', 'success')
  }, [])

  const addSubject = useCallback((subject: Subject) => {
    mutateStudent((data) => ({ ...data, subjects: [...data.subjects, subject], mastery: computeMastery({ ...data, subjects: [...data.subjects, subject] }, [...data.subjects, subject]) }))
    toast('Subject added.', 'success')
  }, [mutateStudent])

  const updateSubject = useCallback((subject: Subject) => {
    mutateStudent((data) => {
      const subjects = data.subjects.map((s) => (s.id === subject.id ? subject : s))
      return { ...data, subjects, mastery: computeMastery({ ...data, subjects }, subjects) }
    })
  }, [mutateStudent])

  const deleteSubject = useCallback((id: string) => {
    mutateStudent((data) => {
      const subjects = data.subjects.filter((s) => s.id !== id)
      return {
        ...data,
        subjects,
        tasks: data.tasks.filter((t) => t.subjectId !== id),
        notes: data.notes.filter((n) => n.subjectId !== id),
        flashcards: data.flashcards.filter((c) => c.subjectId !== id),
        grades: data.grades.filter((g) => g.subjectId !== id),
        attempts: data.attempts.filter((a) => a.subjectId !== id),
        mastery: computeMastery({ ...data, subjects }, subjects),
      }
    })
    toast('Subject and its linked work were removed.', 'warning')
  }, [mutateStudent])

  const addTask = useCallback((task: Task) => {
    mutateStudent((data) => ({ ...data, tasks: [task, ...data.tasks] }))
    toast('Task added and reminders scheduled.', 'success')
  }, [mutateStudent])

  const addTasks = useCallback((tasks: Task[]) => {
    if (!tasks.length) return
    mutateStudent((data) => ({ ...data, tasks: [...tasks, ...data.tasks] }))
    toast(`${tasks.length} task${tasks.length === 1 ? '' : 's'} imported with reminders.`, 'success')
  }, [mutateStudent])

  const updateTask = useCallback((task: Task) => {
    mutateStudent((data) => ({ ...data, tasks: data.tasks.map((t) => (t.id === task.id ? task : t)) }))
    toast('Task updated. Reminders now follow the new date.', 'success')
  }, [mutateStudent])

  const deleteTask = useCallback((id: string) => {
    mutateStudent((data) => ({
      ...data,
      tasks: data.tasks.filter((t) => t.id !== id),
      notifications: data.notifications.filter((n) => n.taskId !== id),
    }))
    toast('Task removed and its reminders cancelled.', 'info')
  }, [mutateStudent])

  // Sound effects follow the active profile's own setting (Settings → Notifications → Sound effects).
  const sfx = (effect: SoundEffect, delayMs = 0) => {
    const s = stateRef.current
    playEffectFor(s.profiles.find((p) => p.id === s.activeProfileId)?.preferences.notifications, effect, delayMs)
  }

  const toggleTask = useCallback((id: string) => {
    const before = stateRef.current
    const task = before.students[before.activeProfileId]?.tasks.find((t) => t.id === id)
    if (!task) return
    const nextCopy: { current: Task | null } = { current: null }
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data) return prev
      const result = toggleTaskInList(data.tasks, id, () => uid('task'))
      if (!result) return prev
      nextCopy.current = result.nextCopy
      // Completing a task gives no XP; XP comes from quizzes, focus sessions and badges.
      let next: StudentData = { ...data, tasks: result.tasks }
      const awarded = awardAchievements(next, prev, sid)
      next = awarded.data
      return { ...prev, students: { ...prev.students, [sid]: next } }
    })
    if (task.completed) {
      toast('Task moved back to your to-do list.', 'info')
      return
    }
    sfx('task')
    const subject = before.students[before.activeProfileId]?.subjects.find((s) => s.id === task.subjectId)
    const repeat = task.recurrence !== 'none' && !before.students[before.activeProfileId]?.tasks.some((t) => t.repeatOf === id)
      ? ` The next one (${task.recurrence}) is on your list for ${new Date(new Date(task.due).getTime() + (task.recurrence === 'daily' ? 1 : 7) * 86400000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}.`
      : ''
    toast(`Task done!${repeat} Lock it in with a quick ${subject ? subject.name + ' ' : ''}quiz.`, 'success', {
      label: 'Make a quiz',
      to: subject ? `/learn?tab=quiz&subject=${subject.id}` : '/learn?tab=quiz',
    })
  }, [])

  const addNote = useCallback((note: Note) => {
    mutateStudent((data) => ({ ...data, notes: [note, ...data.notes] }))
    toast('Note saved.', 'success')
  }, [mutateStudent])

  const updateNote = useCallback((note: Note) => {
    mutateStudent((data) => ({ ...data, notes: data.notes.map((n) => (n.id === note.id ? note : n)) }))
  }, [mutateStudent])

  const deleteNote = useCallback((id: string) => {
    mutateStudent((data) => ({ ...data, notes: data.notes.filter((n) => n.id !== id) }))
  }, [mutateStudent])

  const addFlashcard = useCallback((card: Flashcard) => {
    mutateStudent((data) => ({ ...data, flashcards: [card, ...data.flashcards] }))
  }, [mutateStudent])

  const updateFlashcard = useCallback((card: Flashcard) => {
    mutateStudent((data) => ({ ...data, flashcards: data.flashcards.map((c) => (c.id === card.id ? card : c)) }))
  }, [mutateStudent])

  const deleteFlashcard = useCallback((id: string) => {
    mutateStudent((data) => ({ ...data, flashcards: data.flashcards.filter((c) => c.id !== id) }))
  }, [mutateStudent])

  const reviewFlashcard = useCallback((id: string, quality: 'again' | 'hard' | 'good' | 'easy') => {
    mutateStudent((data) => {
      const card = data.flashcards.find((c) => c.id === id)
      if (!card) return data
      let interval = card.interval
      let ease = card.ease
      if (quality === 'again') interval = 1
      else if (quality === 'hard') { interval = Math.max(1, Math.round(interval * 1.2)); ease = Math.max(1.3, ease - 0.15) }
      else if (quality === 'good') { interval = Math.max(1, Math.round(interval * ease)); ease = Math.min(3, ease + 0.05) }
      else { interval = Math.max(2, Math.round(interval * ease * 1.3)); ease = Math.min(3.2, ease + 0.15) }
      const due = new Date()
      due.setDate(due.getDate() + interval)
      return {
        ...data,
        flashcards: data.flashcards.map((c) =>
          c.id === id ? { ...c, interval, ease, due: dateKey(due), reviews: c.reviews + 1, lastReviewed: new Date().toISOString() } : c,
        ),
      }
    })
  }, [mutateStudent])

  const addGrade = useCallback((grade: GradeEntry) => {
    mutateStudent((data) => ({ ...data, grades: [grade, ...data.grades] }))
    toast('Grade recorded. Prediction will update immediately.', 'success')
  }, [mutateStudent])

  const deleteGrade = useCallback((id: string) => {
    mutateStudent((data) => ({ ...data, grades: data.grades.filter((g) => g.id !== id) }))
  }, [mutateStudent])

  const setManualMasteryAction = useCallback((topicKey: string, value: number | null) => {    mutateStudent((data) => {
      const mastery = { ...data.mastery }
      if (value === null) {
        const base = computeMastery(data, data.subjects)
        if (base[topicKey]) base[topicKey] = { ...base[topicKey], source: 'none', mastery: null, confidence: 0, evidenceCount: 0 }
        return { ...data, mastery: base }
      }
      const current = mastery[topicKey]
      if (current) {
        mastery[topicKey] = {
          ...current,
          mastery: Math.max(0, Math.min(100, Math.round(value))),
          confidence: 1,
          source: 'manual',
          evidenceCount: Math.max(current.evidenceCount, 3),
        }
      }
      return { ...data, mastery }
    })
    toast('Learning profile updated. Recommendations recalculated.', 'success')
  }, [mutateStudent])

  const updatePopRuntime = useCallback((patch: Partial<StudentData['popQuiz']>) => {
    mutateStudent((data) => ({ ...data, popQuiz: { ...data.popQuiz, ...patch } }))
  }, [mutateStudent])

  const submitQuiz = useCallback((attempt: QuizAttempt, questionIds: string[]) => {
    let unlocked: string[] = []
    const reward = quizCoinReward(attempt, studyStreak(activeStudent.sessions))
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data) return prev
      const attempts = [attempt, ...data.attempts]
      let next: StudentData = {
        ...data,
        attempts,
        xp: data.xp + attempt.xpEarned,
        seeQuestionIds: [...new Set([...questionIds, ...data.seeQuestionIds])].slice(0, 500),
        mastery: computeMastery({ ...data, attempts }, data.subjects),
      }
      const currentShop = data.shop ?? defaultShop(prev.profiles.find((p) => p.id === sid)?.avatar ?? 'fox', 0)
      next.shop = {
        ...currentShop,
        coins: currentShop.coins + reward.coins,
        ledger: [
          { id: `coin_quiz_${attempt.id}`, label: `${attempt.title} · ${attempt.accuracy}% accuracy`, amount: reward.coins, at: attempt.completedAt, kind: 'earn' as const },
          ...currentShop.ledger,
        ].slice(0, 60),
      }
      if (attempt.mode === 'pop') {
        const prefs = prev.profiles.find((p) => p.id === sid)?.preferences.popQuiz
        next.popQuiz = {
          ...next.popQuiz,
          lastShownAt: new Date().toISOString(),
          nextAt: nextPopQuizTime(prefs),
        }
      }
      const awarded = awardAchievements(next, prev, sid)
      next = awarded.data
      unlocked = awarded.newIds
      return { ...prev, students: { ...prev.students, [sid]: next } }
    })
    sfx('quizDone')
    if (unlocked.length) toast('New achievement unlocked!', 'achievement')
    return { newAchievements: unlocked, coinReward: reward }
  }, [activeStudent.sessions])

  const purchaseShopItem = useCallback((itemId: string) => {
    const item = shopItem(itemId)
    if (!item) return { ok: false, message: 'That shop item does not exist.' }
    if (activeProfile.role !== 'student') return { ok: false, message: 'The coin shop is available on student profiles.' }
    const shop = activeStudent.shop
    if (!shop) return { ok: false, message: 'This profile has no shop wallet yet.' }
    if (item.kind === 'avatar' && item.assetId && shop.ownedAvatars.includes(item.assetId)) {
      return { ok: false, message: 'You already own that profile picture. Use it from the shop.' }
    }
    if (item.kind !== 'avatar' && ownsItem(shop, item.id)) {
      return { ok: false, message: 'You already own that item.' }
    }
    if (['base', 'hat', 'accessory', 'background'].includes(item.kind) && !ownsItem(shop, 'character_unlock')) {
      return { ok: false, message: 'Unlock the character creator before buying character items.' }
    }
    if (shop.coins < item.price) {
      return { ok: false, message: `You need ${item.price - shop.coins} more coins for that. Earn coins by completing quizzes.` }
    }
    const now = new Date().toISOString()
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data) return prev
      const current = data.shop ?? defaultShop(prev.profiles.find((p) => p.id === sid)?.avatar ?? 'fox', 0)
      const nextShop = {
        ...current,
        coins: Math.max(0, current.coins - item.price),
        ownedAvatars: item.kind === 'avatar' && item.assetId ? [...new Set([...current.ownedAvatars, item.assetId])] : current.ownedAvatars,
        ownedItems: item.kind !== 'avatar' ? [...new Set([...current.ownedItems, item.id])] : current.ownedItems,
        ledger: [
          { id: uid('coin'), label: `Bought ${item.name}`, amount: -item.price, at: now, kind: 'spend' as const },
          ...current.ledger,
        ].slice(0, 60),
        character: item.id === 'character_unlock' && !current.character
          ? defaultCharacter(prev.profiles.find((p) => p.id === sid)?.displayName.split(' ')[0] ?? 'Explorer', '#2fa38d')
          : current.character,
      }
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === sid && item.kind === 'avatar' && item.assetId ? { ...p, avatar: item.assetId } : p)),
        students: { ...prev.students, [sid]: { ...data, shop: nextShop } },
      }
    })
    sfx('coins')
    toast(item.kind === 'avatar' ? `${item.name} bought and applied.` : `${item.name} unlocked.`, 'success')
    return { ok: true, message: `${item.name} unlocked.` }
  }, [activeProfile, activeStudent])

  const equipAvatar = useCallback((avatarId: string) => {
    if (activeProfile.role !== 'student') return { ok: false, message: 'Profile pictures are available on student profiles.' }
    const shop = activeStudent.shop
    if (!shop) return { ok: false, message: 'This profile has no shop wallet yet.' }
    if (avatarId.startsWith('data:image/')) {
      if (!ownsItem(shop, 'custom_avatar')) return { ok: false, message: 'Buy the custom portrait unlock first.' }
      if (shop.customAvatarDataUrl !== avatarId) return { ok: false, message: 'Upload your custom portrait from the shop.' }
    } else if (!isAvatarOwned(avatarId, shop)) {
      return { ok: false, message: 'Buy this profile picture in the shop first.' }
    }
    updateProfile({ avatar: avatarId })
    toast('Profile picture updated.', 'success')
    return { ok: true, message: 'Profile picture updated.' }
  }, [activeProfile, activeStudent, updateProfile])

  const setCustomAvatar = useCallback((dataUrl: string) => {
    if (activeProfile.role !== 'student') return { ok: false, message: 'Custom portraits are available on student profiles.' }
    if (!dataUrl.startsWith('data:image/')) return { ok: false, message: 'That is not a readable image.' }
    const shop = activeStudent.shop
    if (!shop || !ownsItem(shop, 'custom_avatar')) return { ok: false, message: 'Buy the custom portrait unlock first.' }
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data) return prev
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === sid ? { ...p, avatar: dataUrl } : p)),
        students: { ...prev.students, [sid]: { ...data, shop: { ...data.shop, customAvatarDataUrl: dataUrl } } },
      }
    })
    toast('Custom profile picture saved.', 'success')
    return { ok: true, message: 'Custom portrait applied.' }
  }, [activeProfile, activeStudent])

  const saveCharacter = useCallback((look: CharacterLook) => {
    if (activeProfile.role !== 'student') return { ok: false, message: 'Characters are available on student profiles.' }
    const shop = activeStudent.shop
    if (!shop || !characterUnlocked(shop)) return { ok: false, message: 'Unlock the character creator first.' }
    const validBase = CHARACTER_BASES.some((b) => b.id === look.baseId) && ownedCharacterOption(shop, 'base', look.baseId)
    const validHat = CHARACTER_HATS.some((h) => h.id === look.hatId) && ownedCharacterOption(shop, 'hat', look.hatId)
    const validAccessory = CHARACTER_ACCESSORIES.some((a) => a.id === look.accessoryId) && ownedCharacterOption(shop, 'accessory', look.accessoryId)
    const validBackground = CHARACTER_BACKGROUNDS.some((b) => b.id === look.backgroundId) && ownedCharacterOption(shop, 'background', look.backgroundId)
    if (!validBase || !validHat || !validAccessory || !validBackground) {
      return { ok: false, message: 'One of those items is not owned yet. Buy it in the character shop first.' }
    }
    const character: CharacterLook = {
      ...look,
      name: look.name.trim().slice(0, 24) || activeProfile.displayName.split(' ')[0],
      accentColor: /^#[0-9a-f]{6}$/i.test(look.accentColor) ? look.accentColor.toLowerCase() : '#2fa38d',
      skinColor: /^#[0-9a-f]{6}$/i.test(look.skinColor ?? '') ? look.skinColor!.toLowerCase() : undefined,
      hairColor: /^#[0-9a-f]{6}$/i.test(look.hairColor ?? '') ? look.hairColor!.toLowerCase() : undefined,
      outfitColor: /^#[0-9a-f]{6}$/i.test(look.outfitColor ?? '') ? look.outfitColor!.toLowerCase() : undefined,
    }
    mutateStudent((data) => ({ ...data, shop: { ...data.shop, character } }))
    toast('Character saved.', 'success')
    return { ok: true, message: 'Character saved.' }
  }, [activeProfile, activeStudent, mutateStudent])

  const applyCharacterSet = useCallback((setId: string) => {
    if (activeProfile.role !== 'student') return { ok: false, message: 'Characters are available on student profiles.' }
    const set = CHARACTER_SETS.find((candidate) => candidate.id === setId)
    if (!set) return { ok: false, message: 'That set does not exist.' }
    const shop = activeStudent.shop
    if (!shop || !ownsItem(shop, 'character_unlock')) return { ok: false, message: 'Unlock the character creator before using sets.' }
    const missing = set.items.filter((itemId) => !ownsItem(shop, itemId))
    const total = missing.reduce((sum, itemId) => sum + (shopItem(itemId)?.price ?? 0), 0)
    if (shop.coins < total) {
      return { ok: false, message: `You need ${total - shop.coins} more coins for the ${set.name} set.` }
    }
    const now = new Date().toISOString()
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data?.shop) return prev
      const name = data.shop.character?.name || prev.profiles.find((p) => p.id === sid)?.displayName.split(' ')[0] || 'Explorer'
      return {
        ...prev,
        students: {
          ...prev.students,
          [sid]: {
            ...data,
            shop: {
              ...data.shop,
              coins: data.shop.coins - total,
              ownedItems: [...new Set([...data.shop.ownedItems, ...missing])],
              ledger: total
                ? [{ id: uid('coin'), label: `Bought ${set.name} set`, amount: -total, at: now, kind: 'spend' as const }, ...data.shop.ledger].slice(0, 60)
                : data.shop.ledger,
              character: { ...set.look, name },
            },
          },
        },
      }
    })
    toast(missing.length ? `${set.name} set bought and applied.` : `${set.name} set applied.`, 'success')
    return { ok: true, message: `${set.name} set ready.` }
  }, [activeProfile, activeStudent])

  const recordSession = useCallback((session: Omit<StudySession, 'id'>) => {
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data) return prev
      const profile = prev.profiles.find((p) => p.id === sid)
      let next: StudentData = {
        ...data,
        sessions: [{ ...session, id: uid('session') }, ...data.sessions],
        xp: data.xp + Math.max(5, Math.round(session.minutes * 2)),
      }
      if (session.mode === 'focus') {
        const category = profile?.preferences.notifications.categories.study
        if (profile?.preferences.notifications.enabled && category?.enabled) {
          next.notifications = [
            {
              id: uid('notif'),
              kind: 'system',
              category: 'study',
              title: 'Focus session complete',
              body: `Nice work — ${session.minutes} minutes recorded${session.subjectId ? '' : ''}. Recommendations now include this session.`,
              at: new Date().toISOString(),
              read: false,
              dedupeKey: `focus:${Date.now()}`,
              actionPath: '/progress',
            },
            ...next.notifications,
          ]
        }
      }
      const awarded = awardAchievements(next, prev, sid)
      next = awarded.data
      return { ...prev, students: { ...prev.students, [sid]: next } }
    })
    sfx(session.mode === 'focus' ? 'focusDone' : 'task')
    toast('Study session saved to your progress.', 'success')
  }, [])

  const markNotificationRead = useCallback((id: string) => {
    mutateStudent((data) => ({
      ...data,
      notifications: data.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }))
  }, [mutateStudent])

  const markAllNotificationsRead = useCallback(() => {
    mutateStudent((data) => ({ ...data, notifications: data.notifications.map((n) => ({ ...n, read: true })) }))
    toast('All notifications marked as read.', 'info')
  }, [mutateStudent])

  const dismissNotification = useCallback((id: string) => {
    mutateStudent((data) => ({
      ...data,
      notifications: data.notifications.map((n) => (n.id === id ? { ...n, dismissed: true, read: true } : n)),
    }))
  }, [mutateStudent])

  const snoozeNotification = useCallback((id: string, minutes: number) => {
    mutateStudent((data) => ({
      ...data,
      notifications: data.notifications.map((n) =>
        n.id === id ? { ...n, snoozedUntil: new Date(Date.now() + minutes * 60000).toISOString(), read: true } : n,
      ),
    }))
    toast(`Snoozed for ${minutes} minutes.`, 'info')
  }, [mutateStudent])

  const clearNotifications = useCallback(() => {
    mutateStudent((data) => ({ ...data, notifications: data.notifications.map((n) => ({ ...n, dismissed: true, read: true })) }))
  }, [mutateStudent])

  const addTeacherAssignment = useCallback((input: { classroomId: string; title: string; type: Task['type']; due: string; instructions: string }) => {
    setState((prev) => {
      const classroom = prev.classrooms.find((c) => c.id === input.classroomId)
      const teacher = prev.profiles.find((p) => p.id === prev.activeProfileId)
      if (!classroom) return prev
      const assignment: Assignment = {
        id: uid('assignment'),
        classroomId: classroom.id,
        title: input.title,
        type: input.type,
        due: input.due,
        createdAt: new Date().toISOString(),
        subjectId: classroom.subjectId,
        instructions: input.instructions,
        status: 'active',
        submissions: 0,
      }
      const students = { ...prev.students }
      const category = input.type === 'test' ? 'test' : input.type === 'exam' ? 'exam' : 'homework'
      for (const sid of classroom.studentIds) {
        const data = students[sid]
        if (!data) continue
        const subject = data.subjects.find((s) => s.name === classroom.subjectName) ?? data.subjects[0]
        const profilePrefs = prev.profiles.find((p) => p.id === sid)?.preferences.notifications
        const offsets = profilePrefs?.categories[category]?.offsets ?? [1440]
        const canNotify = teacher?.teacherPrefs?.notifyStudents !== false && profilePrefs?.enabled !== false && profilePrefs?.categories.teacher?.enabled !== false
        students[sid] = {
          ...data,
          tasks: [
            {
              id: uid('task'),
              title: input.title,
              description: input.instructions,
              subjectId: subject?.id ?? '',
              type: input.type,
              due: input.due,
              estMinutes: input.type === 'exam' ? 90 : input.type === 'test' ? 60 : 35,
              priority: input.type === 'exam' || input.type === 'test' ? 3 : 2,
              recurrence: 'none',
              completed: false,
              createdAt: new Date().toISOString(),
              reminders: [...offsets],
              assignedBy: teacher?.displayName ?? 'Teacher',
            },
            ...data.tasks,
          ],
          notifications: canNotify ? [
            {
              id: uid('notif'),
              kind: 'teacher',
              category: 'teacher',
              title: `Teacher assigned: ${input.title}`,
              body: `${classroom.name} · due ${new Date(input.due).toLocaleDateString()}. ${input.instructions.slice(0, 120)}`,
              at: new Date().toISOString(),
              read: false,
              dedupeKey: `assigned:${assignment.id}:${sid}`,
              actionPath: '/work',
            },
            ...data.notifications,
          ] : data.notifications,
        }
      }
      return {
        ...prev,
        assignments: [assignment, ...prev.assignments],
        classrooms: prev.classrooms.map((c) => (c.id === classroom.id ? { ...c, nextDeadline: input.due } : c)),
        students,
      }
    })
    toast('Assignment published. Demonstration student profiles now see it in My Work.', 'success')
  }, [])

  const addGradeToStudent = useCallback((studentId: string, grade: GradeEntry) => {
    setState((prev) => {
      const data = prev.students[studentId]
      if (!data) return prev
      const next: StudentData = { ...data, grades: [grade, ...data.grades] }
      return { ...prev, students: { ...prev.students, [studentId]: next } }
    })
    toast('Mark recorded in the linked student profile. Their grade tracker updates immediately.', 'success')
  }, [])

  const addAnnouncement = useCallback((input: { classroomId: string; title: string; body: string }) => {    setState((prev) => {
      const announcement: Announcement = { id: uid('announcement'), ...input, createdAt: new Date().toISOString() }
      return { ...prev, announcements: [announcement, ...prev.announcements] }
    })
    toast('Announcement posted.', 'success')
  }, [])

  const completeOnboarding = useCallback((input: OnboardingInput) => {
    // Create outside the updater so the new id can be returned to the caller (sign-up links it to an account).
    const created = createProfile({
      role: input.role,
      name: input.name.trim() || demoName(input.role),
      avatar: input.avatar,
      grade: input.role === 'student' ? input.grade : undefined,
      subjects: input.subjectKeys,
    })
    setState((prev) => {
      const { profile, student } = created
      profile.mode = 'onboarded'
      profile.createdAt = new Date().toISOString()
      profile.preferences.appearance.mode = input.themeMode
      profile.preferences.appearance = {
        ...profile.preferences.appearance,
        ...themeChoice(input.themePreset, profile.preferences.appearance),
      }
      profile.preferences.study = {
        ...profile.preferences.study,
        dailyGoalMinutes: input.dailyGoalMinutes,
        availableMinutes: { ...profile.preferences.study.availableMinutes, ...input.availableMinutes },
        learningStyles: input.learningStyles,
        weakTopicKeys: input.weakTopicKeys,
        focusMinutes: input.grade <= 3 ? 10 : 25,
      }
      profile.preferences.notifications = {
        ...profile.preferences.notifications,
        enabled: input.notificationsEnabled,
        categories: {
          ...profile.preferences.notifications.categories,
          exam: { enabled: input.notificationsEnabled, offsets: input.examReminderOffsets },
          test: { enabled: input.notificationsEnabled, offsets: input.examReminderOffsets },
          homework: { enabled: input.notificationsEnabled, offsets: input.homeworkReminderOffsets },
        },
      }
      profile.preferences.popQuiz = {
        ...profile.preferences.popQuiz,
        enabled: input.popQuizEnabled,
        frequencyMinutes: input.popQuizFrequency,
        randomMin: Math.max(30, Math.round(input.popQuizFrequency * (2 / 3))),
        randomMax: Math.max(input.popQuizFrequency + 30, Math.round(input.popQuizFrequency * 1.4)),
        questionCount: input.popQuizQuestions,
        subjects: [],
      }
      profile.preferences.privacy = {
        ...profile.preferences.privacy,
        leaderboardOptIn: input.leaderboardOptIn,
        communityOptIn: input.communityOptIn,
      }
      if (input.role === 'teacher') {
        profile.title = 'Educator'
        profile.classroomIds = prev.classrooms.map((c) => c.id)
      }
      if (input.role === 'parent') {
        profile.title = 'Parent'
        profile.linkedChildren = prev.profiles.filter((p) => p.role === 'student').slice(0, 2).map((p) => p.id)
        profile.reportPrefs = { weekly: true, monthly: true, includeGrades: true, includeQuizzes: true, includeStudyTime: true, includeRecommendations: true }
      }
      const subjects = student.subjects
      const selectedPresets = input.subjectKeys.map((k) => SUBJECT_PRESETS.find((p) => p.key === k)).filter(Boolean)
      if (input.role === 'student' && selectedPresets.length) {
        student.subjects = subjects.filter((s) => selectedPresets.some((p) => p?.name === s.name))
      }
      if (!student.notifications.length) {
        student.notifications = [
          {
            id: uid('notif'),
            kind: 'system',
            category: 'study',
            title: 'Welcome to StudyPilot',
            body: 'Your smart study space is ready. Mastery starts as “not assessed” and grows only from real answers.',
            at: new Date().toISOString(),
            read: false,
            dedupeKey: `welcome:${profile.id}`,
            actionPath: '/',
          },
        ]
      }
      student.mastery = computeMastery(student, student.subjects)
      return {
        ...prev,
        profiles: [...prev.profiles, profile],
        students: { ...prev.students, [profile.id]: student },
        activeProfileId: profile.id,
      }
    })
    setOnboarded(true)
    toast('Welcome aboard. Your space has been created.', 'success')
    return created.profile.id
  }, [])

  const finishOnboarding = useCallback(() => setOnboarded(true), [])

  const skipOnboarding = useCallback(() => {
    setOnboarded(true)
    setState((prev) => {
      const studentProfile = prev.profiles.find((p) => p.role === 'student' && p.id === 'maya') ?? prev.profiles.find((p) => p.role === 'student')
      return studentProfile ? { ...prev, activeProfileId: studentProfile.id } : prev
    })
    toast('Exploring with demonstration profiles. Change grade, theme and role any time.', 'info')
  }, [])

  const setOnboarded = (value: boolean) => {
    writeOnboarded(value)
    setOnboardedState(value)
  }

  const resetDemoData = useCallback(() => {
    setState(normaliseState(seedAppState()))
    toast('Demonstration data restored to its original state.', 'success')
  }, [])

  const deleteProfile = useCallback((profileId: string): string | null => {
    const { state: next, error } = removeProfile(stateRef.current, profileId)
    if (error) return error
    setState(next)
    return null
  }, [])

  const clearStudyHistory = useCallback(() => {
    setState((prev) => {
      const sid = prev.activeProfileId
      const data = prev.students[sid]
      if (!data) return prev
      const next: StudentData = {
        ...data,
        attempts: [],
        sessions: [],
        mastery: emptyMastery(),
        seeQuestionIds: [],
        xp: 0,
      }
      return { ...prev, students: { ...prev.students, [sid]: next } }
    })
    toast('Study history, quiz evidence, mastery and XP cleared for this profile. Notes, tasks and grades were kept.', 'warning')
  }, [])

  const importState = useCallback((raw: string) => {
    const parsed = JSON.parse(raw) as { state?: unknown } | unknown
    const candidate = parsed && typeof parsed === 'object' && 'state' in (parsed as Record<string, unknown>)
      ? (parsed as { state: unknown }).state
      : parsed
    if (!candidate || typeof candidate !== 'object' || !Array.isArray((candidate as AppState).profiles)) {
      throw new Error('This file does not look like a StudyPilot export.')
    }
    const next = normaliseState(candidate)
    setState(next)
    setOnboarded(true)
    toast('Data imported successfully.', 'success')
  }, [])

  const exportState = useCallback(() => exportStateJSON(stateRef.current), [])

  const setParentControl = useCallback((childId: string, key: FeatureKey, allowed: boolean) => {
    setState((prev) => {
      const parent = prev.profiles.find((p) => p.id === prev.activeProfileId)
      if (!canControlChild(parent, childId)) return prev
      return { ...prev, parentControls: setControl(prev.parentControls, childId, key, allowed) }
    })
  }, [])

  const restartOnboarding = useCallback(() => {
    writeOnboarded(false)
    setOnboardedState(false)
  }, [])

  const getActiveQuizMonth = useCallback(() => monthResetCountdown(), [])

  // Reminder engine: checks once per 20s. In-app only. Background push requires
  // a service worker + push provider, which this demo deliberately does not fake.
  useEffect(() => {
    const tick = () => {
      setState((prev) => {
        const profile = prev.profiles.find((p) => p.id === prev.activeProfileId)
        const data = prev.students[prev.activeProfileId]
        if (!profile || !data) return prev
        const nPrefs = profile.preferences.notifications
        if (!nPrefs.enabled || nPrefs.dnd) return prev
        if (withinQuietHours(nPrefs)) return prev
        const fired = new Set(prev.firedReminders)
        const existingKeys = new Set(data.notifications.map((n) => n.dedupeKey))
        const candidates = dueReminders(data.tasks, [...fired], new Date(), 36)
          .filter((d) => nPrefs.categories[d.category]?.enabled !== false)
          .filter((d) => !existingKeys.has(d.dedupeKey))
          .slice(0, 3)
        if (!candidates.length) return prev
        const notifications = candidates.map(reminderNotification)
        const nextData: StudentData = {
          ...data,
          notifications: [...notifications, ...data.notifications],
        }
        return {
          ...prev,
          firedReminders: [...new Set([...prev.firedReminders, ...candidates.map((c) => c.dedupeKey)])].slice(-1500),
          students: { ...prev.students, [profile.id]: nextData },
        }
      })
    }
    tick()
    const timer = window.setInterval(tick, 20000)
    return () => window.clearInterval(timer)
  }, [])

  // Monthly leaderboard rollover, checked while the app is open.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.lastLeaderboardMonth === monthKey()) return prev
        const studentProfile = prev.profiles.find((p) => p.role === 'student')
        if (!studentProfile) return prev
        const previous = computeLeaderboard(prev, studentProfile, 'overall', undefined, prev.lastLeaderboardMonth)
        const archived = archiveFromLeaderboard(prev, prev.lastLeaderboardMonth, previous.entries)
        const stored = { ...prev.students }
        const history = prev.history.some((h) => h.month === archived.month) ? prev.history : [...prev.history, archived]
        // Reset demonstration community counts for the new month, preserving
        // the previous total for "rising star" style comparisons.
        return {
          ...prev,
          history,
          community: prev.community.map((c) => ({
            ...c,
            previousMonthQuizzes: c.monthlyQuizCount,
            monthlyQuizCount: 0,
            subjectCounts: {},
          })),
          students: stored,
          lastLeaderboardMonth: monthKey(),
        }
      })
    }, 60000)
    return () => window.clearInterval(timer)
  }, [])

  const value: StoreContextValue = {
    state,
    activeProfile,
    activeStudent,
    onboarded,
    activeMastery,
    features,
    setParentControl,
    demoProfiles: state.profiles,
    setActiveProfile,
    updateProfile,
    updatePrefs,
    setGradeLevel,
    setThemeMode,
    applyThemePreset,
    saveCustomTheme,
    applyCustomTheme,
    deleteCustomTheme,
    resetCategory,
    resetAllSettings,
    addSubject,
    updateSubject,
    deleteSubject,
    addTask,
    addTasks,
    updateTask,
    deleteTask,
    toggleTask,
    addNote,
    updateNote,
    deleteNote,
    addFlashcard,
    updateFlashcard,
    deleteFlashcard,
    reviewFlashcard,
    addGrade,
    deleteGrade,
    submitQuiz,
    recordSession,
    purchaseShopItem,
    equipAvatar,
    setCustomAvatar,
    saveCharacter,
    applyCharacterSet,
    setManualMastery: setManualMasteryAction,
    updatePopRuntime,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    snoozeNotification,
    clearNotifications,
    addTeacherAssignment,
    addGradeToStudent,
    addAnnouncement,
    completeOnboarding,
    skipOnboarding,
    finishOnboarding,
    resetDemoData,
    deleteProfile,
    clearStudyHistory,
    importState,
    exportState,
    restartOnboarding,
    getActiveQuizMonth,
    allProfiles: state.profiles,
    cloudStatus,
    applyCloudDocs,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useApp(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

function awardAchievements(data: StudentData, prev: AppState, profileId: string): { data: StudentData; newIds: string[] } {
  const profile = prev.profiles.find((p) => p.id === profileId)
  const streak = studyStreak(data.sessions)
  const unlocked = newAchievements(
    { student: data, streak, profileId, history: prev.history },
    data.achievements,
  )
  if (!unlocked.length) return { data, newIds: [] }
  const now = new Date().toISOString()
  const newIds = unlocked.map((a) => a.id)
  const gamificationOn = profile?.preferences.gamification.enabled !== false
  const notifications = gamificationOn
    ? unlocked.map((a) => ({
        id: uid('notif'),
        kind: 'achievement' as const,
        category: 'achievement' as const,
        title: `Achievement unlocked: ${a.name}`,
        body: a.description,
        at: now,
        read: false,
        dedupeKey: `achievement:${a.id}:${profileId}`,
        actionPath: '/achievements',
      }))
    : []
  return {
    data: {
      ...data,
      achievements: [...unlocked.map((a) => ({ id: a.id, unlockedAt: now })), ...data.achievements],
      xp: data.xp + unlocked.reduce((s, a) => s + a.xp, 0),
      notifications: [...notifications, ...data.notifications].slice(0, 200),
    },
    newIds,
  }
}

function nextPopQuizTime(prefs?: PopQuizPrefs): string {
  if (!prefs) return new Date(Date.now() + 90 * 60000).toISOString()
  if (prefs.mode === 'scheduled') return new Date(Date.now() + Math.max(5, prefs.frequencyMinutes) * 60000).toISOString()
  const min = Math.max(5, prefs.randomMin)
  const max = Math.max(min, prefs.randomMax)
  const minutes = min + Math.random() * (max - min)
  return new Date(Date.now() + minutes * 60000).toISOString()
}

function demoName(role: Role) {
  return role === 'student' ? 'Alex Learner' : role === 'teacher' ? 'Jordan Ellis' : 'Sam Taylor'
}

function themeChoice(presetId: string, current: AppearancePrefs): Partial<AppearancePrefs> {
  const preset = THEME_PRESETS.find((p) => p.id === presetId) ?? THEME_PRESETS[0]
  const pack = preset.pack ?? current.pack
  return {
    presetId,
    light: presetTokens(presetId, 'light'),
    dark: presetTokens(presetId, 'dark'),
    pack,
    ...(pack !== 'auto' ? packDefaults(pack) : {}),
  }
}

function seedStudyDefaults(grade?: number) {
  return {
    dailyGoalMinutes: grade && grade <= 3 ? 20 : grade && grade <= 9 ? 45 : 60,
    dailyGoalMetric: 'minutes' as const,
    dailyGoalCoins: 100,
    dailyGoalQuizzes: 3,
    availableMinutes: { mon: 45, tue: 45, wed: 45, thu: 45, fri: 45, sat: 60, sun: 30 },
    preferredDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
    preferredSubjects: [] as string[],
    learningStyles: ['practice'],
    weakTopicKeys: [] as string[],
    subjectDifficulty: 'balanced' as const,
    quizDifficulty: 'standard' as const,
    quizQuestions: 6,
    quizTimeLimitSeconds: 300,
    quizTimed: true,
    focusMinutes: grade && grade <= 3 ? 10 : 25,
    breakMinutes: 5,
    focusTheme: 'calm' as const,
    focusAccent: '#2fa38d',
    ambientSound: 'none' as const,
    ambientVolume: 0.4,
    gradingSystem: 'percentage' as const,
    boundaries: { A: 80, B: 70, C: 60, D: 50 },
    language: 'English' as const,
    dateFormat: 'DD/MM/YYYY' as const,
    timeFormat: '24h' as const,
    weekStart: 'monday' as const,
  }
}

export { getTopicsForSubject }
