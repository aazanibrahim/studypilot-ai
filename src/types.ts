// StudyPilot AI — shared domain types.
// Everything is deliberately readable: students should be able to follow the data model.

export type Role = 'student' | 'teacher' | 'parent'
export type Stage = 'junior' | 'explorer' | 'scholar' | 'senior' | 'adult'
export type ThemeMode = 'light' | 'dark' | 'system'
export type DesignPack = 'auto' | 'playful' | 'minimal' | 'professional' | 'focus'

export interface ThemeTokens {
  primary: string
  primaryContrast: string
  secondary: string
  accent: string
  bg: string
  surface: string
  raised: string
  text: string
  muted: string
  faint: string
  border: string
  sidebar: string
  sidebarText: string
  gradient: string
  pattern: 'none' | 'dots' | 'grid' | 'orbit' | 'waves'
}

export interface CustomTheme {
  id: string
  name: string
  light: ThemeTokens
  dark: ThemeTokens
  createdAt: string
}

export interface AppearancePrefs {
  mode: ThemeMode
  presetId: string
  pack: DesignPack
  light: ThemeTokens
  dark: ThemeTokens
  fontDisplay: string
  fontBody: string
  fontScale: number
  radius: number
  iconStyle: 'rounded' | 'sharp' | 'duotone'
  shadow: 'none' | 'soft' | 'lift'
  transparency: number
  blur: number
  animation: number
  spacing: 'compact' | 'comfortable' | 'airy'
  highContrast: boolean
  reducedMotion: boolean
  gradientEnabled: boolean
  backgroundPattern: 'preset' | 'none' | 'dots' | 'grid' | 'orbit' | 'waves'
  backgroundImage: string | null
  customThemes: CustomTheme[]
}

export interface WidgetPref {
  id: string
  size: 'sm' | 'md' | 'wide'
  hidden: boolean
}

export interface DashboardPrefs {
  widgets: WidgetPref[]
  navStyle: 'sidebar' | 'topbar'
  navOrder?: string[]
  defaultPage: string
  showConfetti: boolean
  dense: boolean
  /** The student hid the dashboard's "Start here" card. */
  startHereDismissed?: boolean
}

export type GoalMetric = 'minutes' | 'coins' | 'quizzes'

export interface StudyPrefs {
  dailyGoalMinutes: number
  dailyGoalMetric: GoalMetric
  dailyGoalCoins: number
  dailyGoalQuizzes: number
  availableMinutes: Record<string, number>
  preferredDays: string[]
  preferredSubjects: string[]
  learningStyles: string[]
  weakTopicKeys: string[]
  subjectDifficulty: 'gentle' | 'balanced' | 'challenging'
  quizDifficulty: 'easy' | 'standard' | 'hard'
  quizQuestions: number
  quizTimeLimitSeconds: number
  quizTimed: boolean
  focusMinutes: number
  breakMinutes: number
  focusTheme: 'calm' | 'paper' | 'midnight' | 'forest'
  focusAccent: string
  ambientSound: 'none' | 'rain' | 'ocean' | 'forest' | 'white'
  ambientVolume: number
  gradingSystem: 'percentage' | 'letter'
  boundaries: { A: number; B: number; C: number; D: number }
  language: 'English' | 'Spanish' | 'French' | 'Welsh'
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'
  timeFormat: '24h' | '12h'
  weekStart: 'monday' | 'sunday'
}

export interface AIPrefs {
  explanationLevel: 'simpler' | 'grade' | 'advanced'
  detail: 'short' | 'medium' | 'detailed'
  tone: 'friendly' | 'professional' | 'encouraging'
  recommendationFrequency: 'low' | 'balanced' | 'high'
  autoPlan: boolean
  adaptive: boolean
  questionTypes: QuestionType[]
  weakFirst: boolean
}

export type NotificationCategory =
  | 'homework'
  | 'test'
  | 'exam'
  | 'study'
  | 'revision'
  | 'goal'
  | 'achievement'
  | 'teacher'
  | 'community'

export interface CategoryRule {
  enabled: boolean
  offsets: number[] // minutes before the due date. 10080 = one week.
}

export interface NotificationPrefs {
  enabled: boolean
  sound: boolean
  /** Short sound effects for answers, finished tasks, quizzes, focus sessions, badges and purchases. */
  effects: boolean
  /** A soft tick on every button press (needs effects on). */
  clicks: boolean
  volume: number
  quietHours: { enabled: boolean; start: string; end: string }
  dnd: boolean
  desktop: boolean
  categories: Record<NotificationCategory, CategoryRule>
}

export interface PopQuizPrefs {
  enabled: boolean
  mode: 'random' | 'scheduled'
  frequencyMinutes: number
  randomMin: number
  randomMax: number
  minGapMinutes: number
  maxPerDay: number
  questionCount: number
  difficulty: 'easy' | 'standard' | 'hard'
  subjects: string[] // subject ids; empty = all
  types: QuestionType[]
  timeLimitSeconds: number
  sound: boolean
  animation: boolean
  allowedStart: string
  allowedEnd: string
  weakPriority: boolean
}

export interface PrivacyPrefs {
  communityOptIn: boolean
  leaderboardOptIn: boolean
  profileVisible: boolean
  anonymous: boolean
  hideStats: boolean
  hideXp: boolean
  hideStreak: boolean
  hideAchievements: boolean
}

export interface GamificationPrefs {
  enabled: boolean
  animations: boolean
  challenges: boolean
  /** Reward Shop shown (grade 8+ starts off). See lib/features.ts. */
  shop: boolean
  /** Monthly Leaderboard page shown (grade 8+ starts off). */
  leaderboard: boolean
  /** XP and levels shown (grade 8+ starts off). */
  xp: boolean
}

export interface Profile {
  id: string
  role: Role
  displayName: string
  avatar: string
  gradeLevel?: number
  mode: 'demo' | 'onboarded'
  createdAt: string
  linkedChildren?: string[]
  classroomIds?: string[]
  title?: string
  reportPrefs?: {
    weekly: boolean
    monthly: boolean
    includeGrades: boolean
    includeQuizzes: boolean
    includeStudyTime: boolean
    includeRecommendations: boolean
  }
  teacherPrefs?: {
    defaultClassroomId: string
    defaultAssignmentType: TaskType
    defaultDueDays: number
    defaultDueTime: string
    notifyStudents: boolean
  }
  preferences: {
    appearance: AppearancePrefs
    dashboard: DashboardPrefs
    study: StudyPrefs
    ai: AIPrefs
    notifications: NotificationPrefs
    popQuiz: PopQuizPrefs
    privacy: PrivacyPrefs
    gamification: GamificationPrefs
  }
}

export interface Topic {
  id: string
  name: string
  key: string
  difficulty: 1 | 2 | 3
}

export interface Chapter {
  id: string
  title: string
  topics: Topic[]
}

export interface Subject {
  id: string
  key: string
  name: string
  color: string
  icon: string
  difficulty: 1 | 2 | 3
  goalMinutes: number
  chapters: Chapter[]
}

export type TaskType = 'homework' | 'assignment' | 'test' | 'exam' | 'revision'

export interface TaskAttachment {
  id: string
  name: string
  mimeType: string
  dataUrl: string
  width: number
  height: number
  bytes: number
  createdAt: string
}

export interface Task {
  id: string
  title: string
  description: string
  subjectId: string
  type: TaskType
  due: string
  start?: string
  estMinutes: number
  priority: 1 | 2 | 3
  recurrence: 'none' | 'daily' | 'weekly'
  /** For the next occurrence of a repeating task: the id of the task it repeats. */
  repeatOf?: string
  completed: boolean
  completedAt?: string
  createdAt: string
  reminders: number[] // minutes before due
  assignedBy?: string
  pastPaper?: string
  rubric?: string[]
  attachments?: TaskAttachment[]
}

export interface Note {
  id: string
  subjectId: string
  chapterId?: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface Flashcard {
  id: string
  subjectId: string
  topicId?: string
  front: string
  back: string
  due: string
  interval: number
  ease: number
  reviews: number
  lastReviewed?: string
  source: 'manual' | 'offline-ai'
}

export type QuestionType = 'mcq' | 'multi' | 'truefalse' | 'short' | 'math'

export interface QuizQuestion {
  id: string
  subjectKey: string
  topicKey: string
  topicName: string
  type: QuestionType
  difficulty: 1 | 2 | 3
  prompt: string
  options?: string[]
  answer: string | string[]
  explanation: string
}

export interface QuizAnswer {
  questionId: string
  topicKey: string
  correct: boolean
  given: string | string[]
  timeMs: number
  difficulty: 1 | 2 | 3
}

export type AttemptMode = 'practice' | 'pop' | 'assigned' | 'exam'

export interface QuizAttempt {
  id: string
  title: string
  subjectId: string
  topicKeys: string[]
  answers: QuizAnswer[]
  score: number
  total: number
  accuracy: number
  difficulty: 'easy' | 'standard' | 'hard'
  questionCount: number
  completedAt: string
  startedAt: string
  mode: AttemptMode
  rankedEligible: boolean
  quizKey: string
  xpEarned: number
  timeLimit?: number
}

export interface GradeEntry {
  id: string
  subjectId: string
  title: string
  score: number
  max: number
  date: string
  weight?: number
}

export interface StudySession {
  id: string
  subjectId: string | null
  taskId: string | null
  minutes: number
  date: string
  mode: 'focus' | 'manual'
  focusMinutes?: number
}

export interface MasteryEntry {
  topicKey: string
  topicName: string
  subjectId: string
  mastery: number | null
  confidence: number
  evidenceCount: number
  lastPractised: string | null
  trend: number
  source: 'quiz' | 'manual' | 'none'
}

export type NotificationKind = 'reminder' | 'achievement' | 'system' | 'teacher' | 'community' | 'goal'
export interface AppNotification {
  id: string
  kind: NotificationKind
  category: NotificationCategory
  title: string
  body: string
  at: string
  read: boolean
  dismissed?: boolean
  snoozedUntil?: string
  dedupeKey: string
  actionPath?: string
  taskId?: string
}

export interface AchievementRecord {
  id: string
  unlockedAt: string
}

export interface PopQuizRuntime {
  nextAt: string
  shownToday: number
  dayKey: string
  lastShownAt: string | null
  skipped: number
}

export interface CharacterLook {
  name: string
  baseId: string
  hatId: string
  accessoryId: string
  backgroundId: string
  accentColor: string
  skinColor?: string
  hairColor?: string
  outfitColor?: string
}

export interface CoinTransaction {
  id: string
  label: string
  amount: number
  at: string
  kind: 'earn' | 'spend'
}

export interface PlayerShop {
  coins: number
  ownedAvatars: string[]
  ownedItems: string[]
  customAvatarDataUrl?: string | null
  character?: CharacterLook
  ledger: CoinTransaction[]
}

export interface StudentData {
  subjects: Subject[]
  tasks: Task[]
  notes: Note[]
  flashcards: Flashcard[]
  attempts: QuizAttempt[]
  grades: GradeEntry[]
  sessions: StudySession[]
  mastery: Record<string, MasteryEntry>
  notifications: AppNotification[]
  achievements: AchievementRecord[]
  seeQuestionIds: string[]
  popQuiz: PopQuizRuntime
  xp: number
  manualStreak?: number
  challengeProgress: Record<string, number>
  shop: PlayerShop
}

export interface CommunityStudent {
  id: string
  name: string
  avatar: string
  gradeLevel: number
  classroomId: string
  xp: number
  streak: number
  badges: string[]
  monthlyQuizCount: number
  accuracy: number
  subjectCounts: Record<string, number>
  previousMonthQuizzes: number
  isDemoProfile?: boolean
}

export interface LeaderboardHistory {
  month: string // YYYY-MM
  entries: { studentId: string; name: string; avatar: string; gradeLevel: number; className: string; quizzes: number; accuracy: number }[]
}

export interface Classroom {
  id: string
  name: string
  subjectId: string
  subjectName: string
  gradeLevel: number
  teacherId: string
  studentIds: string[]
  topics: { name: string; mastery: number }[]
  nextDeadline: string
}

export interface Assignment {
  id: string
  classroomId: string
  title: string
  type: TaskType
  due: string
  createdAt: string
  subjectId: string
  instructions: string
  status: 'active' | 'closed'
  submissions: number
}

export interface Announcement {
  id: string
  classroomId: string
  title: string
  body: string
  createdAt: string
}

export interface AppState {
  version: number
  activeProfileId: string
  profiles: Profile[]
  students: Record<string, StudentData>
  community: CommunityStudent[]
  history: LeaderboardHistory[]
  classrooms: Classroom[]
  assignments: Assignment[]
  announcements: Announcement[]
  firedReminders: string[]
  lastLeaderboardMonth: string
  settingsVersion: number
  /** Parent blocks per child profile id: { shop: false } hides the shop for that child. */
  parentControls: Record<string, Partial<Record<'shop' | 'leaderboard' | 'xp', boolean>>>
}

export interface QuizConfig {
  title: string
  subjectId: string
  subjectIds?: string[]
  topicKeys: string[]
  difficulty: 'easy' | 'standard' | 'hard'
  questionCount: number
  types: QuestionType[]
  mode: AttemptMode
  timeLimit?: number
  ranked: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  at: string
  source?: 'offline' | 'live'
  actions?: { label: string; path: string }[]
}
