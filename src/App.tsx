import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AppProvider, useApp, toast } from './store/AppStore'
import { AppShell } from './components/AppShell'
import { Onboarding } from './pages/Onboarding'
import { LoginPage } from './pages/Login'
import { AuthProvider, useAuth } from './store/AuthStore'
import { StudentDashboard } from './pages/student/Dashboard'
import { TeacherDashboard } from './pages/teacher/Dashboard'
import { ParentDashboard } from './pages/parent/Dashboard'
import { PopQuizHost, ToastHost, CelebrationHost } from './components/overlays'
import { SoundEffects } from './components/SoundEffects'
import type { FeatureKey } from './lib/features'
import { resolvePack } from './data/themes'
import { gradeToStage, withAlpha } from './lib/utils'
import { Card } from './components/ui'

// Route-level lazy loading keeps the first paint fast.
const SubjectsPage = lazy(() => import('./pages/student/Subjects').then((m) => ({ default: m.SubjectsPage })))
const SubjectDetailPage = lazy(() => import('./pages/student/SubjectDetail').then((m) => ({ default: m.SubjectDetailPage })))
const WorkPage = lazy(() => import('./pages/student/Work').then((m) => ({ default: m.WorkPage })))
const LearningPage = lazy(() => import('./pages/student/Learning').then((m) => ({ default: m.LearningPage })))
const AssistantPage = lazy(() => import('./pages/student/Assistant').then((m) => ({ default: m.AssistantPage })))
const ProgressPage = lazy(() => import('./pages/student/Progress').then((m) => ({ default: m.ProgressPage })))
const FocusPage = lazy(() => import('./pages/student/Focus').then((m) => ({ default: m.FocusPage })))
const CommunityPage = lazy(() => import('./pages/student/Community').then((m) => ({ default: m.CommunityPage })))
const LeaderboardPage = lazy(() => import('./pages/student/Leaderboard').then((m) => ({ default: m.LeaderboardPage })))
const AchievementsPage = lazy(() => import('./pages/student/Achievements').then((m) => ({ default: m.AchievementsPage })))
const PopQuizSettingsPage = lazy(() => import('./pages/student/PopQuizSettings').then((m) => ({ default: m.PopQuizSettingsPage })))
const ShopPage = lazy(() => import('./pages/student/Shop').then((m) => ({ default: m.ShopPage })))
const QuizPage = lazy(() => import('./pages/QuizPage').then((m) => ({ default: m.QuizPage })))
const CreditsPage = lazy(() => import('./pages/Credits').then((m) => ({ default: m.CreditsPage })))
const NotificationsPage = lazy(() => import('./pages/Notifications').then((m) => ({ default: m.NotificationsPage })))
const SettingsPage = lazy(() => import('./pages/Settings').then((m) => ({ default: m.SettingsPage })))
const ClassroomPage = lazy(() => import('./pages/teacher/Classroom').then((m) => ({ default: m.ClassroomPage })))
const TeacherAssignmentsPage = lazy(() => import('./pages/teacher/Assignments').then((m) => ({ default: m.TeacherAssignmentsPage })))
const TeacherAnalyticsPage = lazy(() => import('./pages/teacher/Analytics').then((m) => ({ default: m.TeacherAnalyticsPage })))
const TeacherAnnouncementsPage = lazy(() => import('./pages/teacher/Announcements').then((m) => ({ default: m.TeacherAnnouncementsPage })))
const ParentChildrenPage = lazy(() => import('./pages/parent/Children').then((m) => ({ default: m.ParentChildrenPage })))
const ParentReportsPage = lazy(() => import('./pages/parent/Reports').then((m) => ({ default: m.ParentReportsPage })))

function fontStack(name: string) {
  if (name === 'Fraunces') return "'Fraunces', Georgia, serif"
  if (name === 'Outfit') return "'Outfit', system-ui, sans-serif"
  if (name === 'DM Sans') return "'DM Sans', system-ui, sans-serif"
  if (name === 'Georgia') return 'Georgia, serif'
  return 'system-ui, sans-serif'
}

function ThemeSync() {
  const { activeProfile } = useApp()
  const appearance = activeProfile.preferences.appearance
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const resolvedMode = appearance.mode === 'system' ? (systemDark ? 'dark' : 'light') : appearance.mode
  const tokens = appearance[resolvedMode]
  const pack = resolvePack(appearance.pack, activeProfile.role, activeProfile.gradeLevel)
  const stage = gradeToStage(activeProfile.gradeLevel)
  const highestContrast = appearance.highContrast
  const contrastText = resolvedMode === 'dark' ? '#ffffff' : '#000000'
  const contrastMuted = resolvedMode === 'dark' ? '#d8d8d8' : '#2b2b2b'
  const contrastBorder = resolvedMode === 'dark' ? '#8c8c8c' : '#5a5a5a'
  const root = document.documentElement

  useEffect(() => {
    root.dataset.theme = resolvedMode
    root.dataset.pack = pack
    root.dataset.stage = stage
    root.dataset.iconStyle = appearance.iconStyle
    root.style.colorScheme = resolvedMode
    const vars: Record<string, string> = {
      '--bg': tokens.bg,
      '--surface': tokens.surface,
      '--surface-raised': tokens.raised,
      '--text': highestContrast ? contrastText : tokens.text,
      '--text-muted': highestContrast ? contrastMuted : tokens.muted,
      '--text-faint': highestContrast ? contrastMuted : `color-mix(in srgb, ${tokens.muted} 82%, ${tokens.text})`,
      '--border': highestContrast ? contrastBorder : tokens.border,
      '--primary': tokens.primary,
      '--primary-contrast': tokens.primaryContrast,
      '--secondary': tokens.secondary,
      '--accent': tokens.accent,
      '--sidebar': tokens.sidebar,
      '--sidebar-text': tokens.sidebarText,
      '--gradient': appearance.gradientEnabled ? tokens.gradient : `linear-gradient(135deg, ${tokens.primary}, ${tokens.primary})`,
      '--primary-soft': withAlpha(tokens.primary, 0.11),
      '--primary-faint': withAlpha(tokens.primary, 0.055),
      '--accent-soft': withAlpha(tokens.accent, 0.12),
      '--card-bg': withAlpha(tokens.surface, 1 - appearance.transparency / 100),
      '--font-display': fontStack(appearance.fontDisplay),
      '--font-body': fontStack(appearance.fontBody),
      '--font-scale': String(appearance.fontScale),
      '--radius': `${appearance.radius}px`,
      '--motion': appearance.reducedMotion || appearance.animation === 0 ? '0' : String(appearance.animation),
      '--space-gutter': `${activeProfile.preferences.dashboard.dense ? (appearance.spacing === 'airy' ? 22 : appearance.spacing === 'compact' ? 12 : 16) : appearance.spacing === 'airy' ? 28 : appearance.spacing === 'compact' ? 14 : 22}px`,
      '--blur': `${appearance.blur}px`,
      '--pattern-ink': withAlpha(tokens.muted, highestContrast ? 0.4 : resolvedMode === 'dark' ? 0.3 : 0.26),
      '--shadow-card': appearance.shadow === 'none' ? 'none' : appearance.shadow === 'lift' ? `0 2px 6px ${withAlpha('#000000', 0.06)}, 0 26px 50px -26px ${withAlpha('#000000', 0.38)}` : `0 1px 2px ${withAlpha('#000000', 0.04)}, 0 12px 30px -24px ${withAlpha('#000000', 0.28)}`,
      '--shadow-lift': `0 2px 6px ${withAlpha('#000000', 0.06)}, 0 26px 52px -24px ${withAlpha('#000000', 0.36)}`,
    }
    if (appearance.backgroundImage) vars['--custom-bg-image'] = `url("${appearance.backgroundImage}")`
    for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value)
    root.classList.toggle('contrast-high', appearance.highContrast)
    root.classList.toggle('reduce-motion', appearance.reducedMotion || appearance.animation === 0)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', tokens.bg)
    document.title = 'StudyPilot AI — Your Smart Study Space'
  }, [appearance, pack, stage, resolvedMode, tokens, root, activeProfile.preferences.dashboard.dense])

  return null
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen grid place-items-center p-6" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
          <Card className="max-w-md p-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>!</div>
            <h1 className="mt-3 text-lg font-semibold">Something went wrong in this view</h1>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>Your saved data is still in this browser. Try reloading the page. If the problem repeats, export your data from Settings.</p>
            <div className="mt-4 flex justify-center gap-2">
              <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
              <button className="btn btn-ghost" onClick={() => { this.setState({ error: null }); window.location.hash = '#/' }}>Return home</button>
            </div>
            <details className="mt-4 text-left text-[0.65rem]" style={{ color: 'var(--text-faint)' }}><summary>Technical details</summary><pre className="mt-1 whitespace-pre-wrap">{String(this.state.error?.message ?? this.state.error)}</pre></details>
          </Card>
        </div>
      )
    }
    return this.props.children
  }
}

function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading page">
      <div className="skeleton h-24 w-full rounded-2xl" />
      <div className="grid gap-4 md:grid-cols-3"><div className="skeleton h-40 rounded-2xl" /><div className="skeleton h-40 rounded-2xl md:col-span-2" /></div>
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  )
}

function RoleHome() {
  const { activeProfile, features } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const defaultPage = activeProfile.preferences.dashboard.defaultPage
  const allowed = activeProfile.role === 'student'
    ? ['/', '/subjects', '/work', '/learn', '/assistant', '/progress', '/focus', ...(features.leaderboard.on ? ['/leaderboard'] : [])]
    : activeProfile.role === 'teacher' ? ['/', '/classroom', '/assignments', '/analytics'] : ['/', '/children', '/reports']
  useEffect(() => {
    if (defaultPage && defaultPage !== '/' && allowed.includes(defaultPage) && location.pathname === '/') navigate(defaultPage, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultPage])
  if (activeProfile.role === 'teacher') return <TeacherDashboard />
  if (activeProfile.role === 'parent') return <ParentDashboard />
  return <StudentDashboard />
}

/** A page for a feature (shop, leaderboard) that is switched off redirects home. */
function FeatureOn({ feature, children }: { feature: FeatureKey; children: ReactNode }) {
  const { features } = useApp()
  return features[feature].on ? <>{children}</> : <Navigate to="/" replace />
}

function StudentOnly({ children }: { children: ReactNode }) {
  const { activeProfile } = useApp()
  return activeProfile.role === 'student' ? <>{children}</> : <Navigate to="/" replace />
}
function TeacherOnly({ children }: { children: ReactNode }) {
  const { activeProfile } = useApp()
  return activeProfile.role === 'teacher' ? <>{children}</> : <Navigate to="/" replace />
}
function ParentOnly({ children }: { children: ReactNode }) {
  const { activeProfile } = useApp()
  return activeProfile.role === 'parent' ? <>{children}</> : <Navigate to="/" replace />
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [pathname])
  return null
}

function AuthenticatedApp() {
  const { onboarded } = useApp()
  const { session, signingUp } = useAuth()
  // Signed out: sign-in screen, or the sign-up flow (onboarding) when "Create an account" is chosen.
  if (!session) return signingUp ? <Onboarding /> : <LoginPage />
  // Signed in and "Create another profile" was chosen: onboarding creates and signs in to a new account.
  if (!onboarded) return <Onboarding />
  return (
    <AppShell>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<RoleHome />} />
          <Route path="/subjects" element={<StudentOnly><SubjectsPage /></StudentOnly>} />
          <Route path="/subjects/:id" element={<StudentOnly><SubjectDetailPage /></StudentOnly>} />
          <Route path="/work" element={<StudentOnly><WorkPage /></StudentOnly>} />
          <Route path="/learn" element={<StudentOnly><LearningPage /></StudentOnly>} />
          <Route path="/assistant" element={<StudentOnly><AssistantPage /></StudentOnly>} />
          <Route path="/progress" element={<StudentOnly><ProgressPage /></StudentOnly>} />
          <Route path="/focus" element={<StudentOnly><FocusPage /></StudentOnly>} />
          <Route path="/community" element={<StudentOnly><CommunityPage /></StudentOnly>} />
          <Route path="/shop" element={<StudentOnly><FeatureOn feature="shop"><ShopPage /></FeatureOn></StudentOnly>} />
          <Route path="/leaderboard" element={<StudentOnly><FeatureOn feature="leaderboard"><LeaderboardPage /></FeatureOn></StudentOnly>} />
          <Route path="/achievements" element={<StudentOnly><AchievementsPage /></StudentOnly>} />
          <Route path="/pop-quiz-settings" element={<StudentOnly><PopQuizSettingsPage /></StudentOnly>} />
          <Route path="/quiz" element={<StudentOnly><QuizPage /></StudentOnly>} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="/classroom" element={<TeacherOnly><ClassroomPage /></TeacherOnly>} />
          <Route path="/assignments" element={<TeacherOnly><TeacherAssignmentsPage /></TeacherOnly>} />
          <Route path="/analytics" element={<TeacherOnly><TeacherAnalyticsPage /></TeacherOnly>} />
          <Route path="/announcements" element={<TeacherOnly><TeacherAnnouncementsPage /></TeacherOnly>} />
          <Route path="/children" element={<ParentOnly><ParentChildrenPage /></ParentOnly>} />
          <Route path="/reports" element={<ParentOnly><ParentReportsPage /></ParentOnly>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  )
}

function Root() {
  return (
    <>
      <ThemeSync />
      <SoundEffects />
      <ScrollTop />
      <AuthenticatedApp />
      <ToastHost />
      <CelebrationHost />
      <SignedInOnly><PopQuizHost /></SignedInOnly>
    </>
  )
}

function SignedInOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  return session ? <>{children}</> : null
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AuthProvider>
          <HashRouter>
            <Root />
          </HashRouter>
        </AuthProvider>
      </AppProvider>
    </ErrorBoundary>
  )
}
