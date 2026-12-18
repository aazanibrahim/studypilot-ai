import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coins,
  Command,
  Compass,
  Flame,
  GraduationCap,
  Info,
  KeyRound,
  LogOut,
  Home,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  School,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Timer,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useAuth } from '../store/AuthStore'
import { CloudBadge } from './CloudStatus'
import { PIN_MAX_LENGTH } from '../lib/auth'
import type { Role } from '../types'
import { AVATARS } from '../data/seed'
import { cx, gradeToStage, greeting, initials, roleLabel } from '../lib/utils'
import { levelForXp } from '../lib/achievements'
import { studyStreak } from '../lib/priority'
import { notificationSound } from '../lib/reminders'
import { playEffectFor } from '../lib/sfx'
import { featureForRoute } from '../lib/features'
import { Alert, Avatar, Button, IconButton, Modal } from './ui'

export interface NavItem {
  to: string
  label: string
  icon: typeof Home
  badge?: number
}

function sortNav(items: NavItem[], order: string[] = []): NavItem[] {
  if (!order.length) return items
  return [...items].sort((a, b) => {
    const ai = order.indexOf(a.to)
    const bi = order.indexOf(b.to)
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
  })
}

export interface NavSection {
  label: string
  items: NavItem[]
}

const STUDENT_GROUPS: { label: string; paths: string[] }[] = [
  { label: 'Plan', paths: ['/', '/subjects', '/work'] },
  { label: 'Learn', paths: ['/learn', '/assistant', '/focus'] },
  { label: 'Track', paths: ['/progress', '/achievements', '/leaderboard'] },
  { label: 'Rewards & community', paths: ['/shop', '/community'] },
  { label: 'Account', paths: ['/notifications', '/settings', '/credits'] },
]

const ACCOUNT_PATHS = ['/notifications', '/settings', '/credits']

/** Splits a role's pages into small labelled groups so the sidebar reads as plan → learn → track. */
export function navSections(role: Role, items: NavItem[]): NavSection[] {
  if (role !== 'student') {
    return [
      { label: role === 'teacher' ? 'Teaching' : 'Family', items: items.filter((i) => !ACCOUNT_PATHS.includes(i.to)) },
      { label: 'Account', items: items.filter((i) => ACCOUNT_PATHS.includes(i.to)) },
    ].filter((g) => g.items.length)
  }
  const sections = STUDENT_GROUPS.map((g) => ({ label: g.label, items: items.filter((i) => g.paths.includes(i.to)) }))
  const known = STUDENT_GROUPS.flatMap((g) => g.paths)
  const other = items.filter((i) => !known.includes(i.to))
  if (other.length) sections.splice(sections.length - 1, 0, { label: 'More', items: other })
  return sections.filter((g) => g.items.length)
}

/** One-word labels for the mobile dock (the full label is kept for screen readers). */
const DOCK_LABELS: Record<string, string> = {
  '/': 'Home',
  '/subjects': 'Subjects',
  '/work': 'Work',
  '/learn': 'Learn',
  '/assistant': 'AI help',
  '/progress': 'Progress',
  '/focus': 'Focus',
  '/classroom': 'Classes',
  '/assignments': 'Tasks',
  '/analytics': 'Analytics',
  '/announcements': 'News',
  '/children': 'Children',
  '/reports': 'Reports',
}

export function navFor(role: Role, grade: number | undefined, unread: number): { primary: NavItem[]; secondary: NavItem[] } {
  if (role === 'teacher') {
    return {
      primary: [
        { to: '/', label: 'Overview', icon: LayoutDashboard },
        { to: '/classroom', label: 'Classrooms', icon: School },
        { to: '/assignments', label: 'Assignments', icon: ClipboardList },
        { to: '/analytics', label: 'Class analytics', icon: BarChart3 },
        { to: '/announcements', label: 'Announcements', icon: MessageSquareText },
      ],
      secondary: [
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
        { to: '/settings', label: 'Settings', icon: Settings },
        { to: '/credits', label: 'Credits', icon: Info },
      ],
    }
  }
  if (role === 'parent') {
    return {
      primary: [
        { to: '/', label: 'Family overview', icon: Home },
        { to: '/children', label: 'Children', icon: Users },
        { to: '/reports', label: 'Weekly reports', icon: ClipboardList },
      ],
      secondary: [
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
        { to: '/settings', label: 'Settings', icon: Settings },
        { to: '/credits', label: 'Credits', icon: Info },
      ],
    }
  }
  const stage = gradeToStage(grade)
  if (stage === 'junior') {
    return {
      primary: [
        { to: '/', label: 'My Den', icon: Home },
        { to: '/subjects', label: 'My Subjects', icon: BookOpen },
        { to: '/work', label: 'My Jobs', icon: ClipboardList },
        { to: '/learn', label: 'Play & Learn', icon: Sparkles },
        { to: '/focus', label: 'Quiet Time', icon: Timer },
      ],
      secondary: [
        { to: '/achievements', label: 'My Stars', icon: Trophy },
        { to: '/shop', label: 'Coin Shop', icon: Coins },
        { to: '/notifications', label: 'News', icon: Bell, badge: unread },
        { to: '/settings', label: 'Settings', icon: Settings },
        { to: '/credits', label: 'Credits', icon: Info },
      ],
    }
  }
  if (stage === 'explorer') {
    return {
      primary: [
        { to: '/', label: 'Home Base', icon: Home },
        { to: '/subjects', label: 'Subjects', icon: BookOpen },
        { to: '/work', label: 'My Work', icon: ClipboardList },
        { to: '/learn', label: 'Learn Lab', icon: Sparkles },
        { to: '/assistant', label: 'AI Buddy', icon: MessageSquareText },
        { to: '/focus', label: 'Focus Quest', icon: Timer },
        { to: '/progress', label: 'My Growth', icon: BarChart3 },
      ],
      secondary: [
        { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
        { to: '/achievements', label: 'Badges', icon: ShieldCheck },
        { to: '/community', label: 'Community', icon: Users },
        { to: '/shop', label: 'Reward Shop', icon: Coins },
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
        { to: '/settings', label: 'Settings', icon: Settings },
        { to: '/credits', label: 'Credits', icon: Info },
      ],
    }
  }
  if (stage === 'senior') {
    return {
      primary: [
        { to: '/', label: 'Overview', icon: Compass },
        { to: '/subjects', label: 'Subjects', icon: BookOpen },
        { to: '/work', label: 'Workload', icon: ClipboardList },
        { to: '/learn', label: 'Learning', icon: BrainCircuit },
        { to: '/assistant', label: 'Study assistant', icon: MessageSquareText },
        { to: '/progress', label: 'Analytics', icon: BarChart3 },
        { to: '/focus', label: 'Deep focus', icon: Target },
      ],
      secondary: [
        { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
        { to: '/community', label: 'Community', icon: Users },
        { to: '/achievements', label: 'Achievements', icon: GraduationCap },
        { to: '/shop', label: 'Reward Shop', icon: Coins },
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
        { to: '/settings', label: 'Settings', icon: Settings },
        { to: '/credits', label: 'Credits', icon: Info },
      ],
    }
  }
  return {
    primary: [
      { to: '/', label: 'Dashboard', icon: Home },
      { to: '/subjects', label: 'My Subjects', icon: BookOpen },
      { to: '/work', label: 'My Work', icon: ClipboardList },
      { to: '/learn', label: 'My Learning', icon: BookOpen },
      { to: '/assistant', label: 'AI Assistant', icon: MessageSquareText },
      { to: '/progress', label: 'My Progress', icon: BarChart3 },
      { to: '/focus', label: 'Focus Mode', icon: Timer },
    ],
    secondary: [
      { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
      { to: '/community', label: 'Community', icon: Users },
      { to: '/achievements', label: 'Achievements', icon: GraduationCap },
      { to: '/shop', label: 'Reward Shop', icon: Coins },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
      { to: '/settings', label: 'Settings', icon: Settings },
        { to: '/credits', label: 'Credits', icon: Info },
    ],
  }
}

const PAGE_TITLES: Record<string, string> = {
  '/': 'Study space',
  '/subjects': 'My Subjects',
  '/work': 'My Work',
  '/learn': 'My Learning',
  '/assistant': 'AI Study Assistant',
  '/progress': 'My Progress',
  '/focus': 'Focus Mode',
  '/leaderboard': 'Monthly Leaderboard',
  '/community': 'Community',
  '/shop': 'Reward Shop',
  '/achievements': 'Achievements',
  '/notifications': 'Notification Centre',
  '/settings': 'Settings',
  '/pop-quiz-settings': 'Pop Quiz Settings',
  '/classroom': 'Classrooms',
  '/assignments': 'Assignments',
  '/analytics': 'Class Analytics',
  '/announcements': 'Announcements',
  '/children': 'Children',
  '/reports': 'Progress Reports',
  '/quiz': 'Quiz',
  '/credits': 'Credits',
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, activeProfile, activeStudent, setThemeMode, markAllNotificationsRead, features } = useApp()
  const { signOut, usernameFor } = useAuth()
  const [switchTarget, setSwitchTarget] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [query, setQuery] = useState('')
  const bellRef = useRef<HTMLDivElement>(null)
  const lastNotifCount = useRef(activeStudent.notifications.length)

  const visibleNotifications = activeStudent.notifications.filter((n) => !n.dismissed && (!n.snoozedUntil || new Date(n.snoozedUntil) <= new Date()))
  const unread = visibleNotifications.filter((n) => !n.read).length
  const nav = useMemo(() => {
    const base = navFor(activeProfile.role, activeProfile.gradeLevel, unread)
    const order = activeProfile.preferences.dashboard.navOrder ?? []
    // Pages for features that are switched off (by the student or a parent) leave the sidebar.
    const shown = (item: NavItem) => { const key = featureForRoute(item.to); return !key || features[key].on }
    return { primary: sortNav(base.primary.filter(shown), order), secondary: sortNav(base.secondary.filter(shown), order) }
  }, [activeProfile.role, activeProfile.gradeLevel, activeProfile.preferences.dashboard.navOrder, unread, features])
  const sections = useMemo(() => navSections(activeProfile.role, [...nav.primary, ...nav.secondary]), [activeProfile.role, nav])
  const level = levelForXp(activeStudent.xp)
  const streak = studyStreak(activeStudent.sessions)
  const avatar = AVATARS.find((a) => a.id === activeProfile.avatar)
  const stage = gradeToStage(activeProfile.gradeLevel)
  const roleTitle = activeProfile.role === 'teacher' ? 'Teacher overview' : activeProfile.role === 'parent' ? 'Family overview' : 'Study space'
  const pageTitle = PAGE_TITLES[location.pathname] ?? (location.pathname.startsWith('/subjects/') ? 'Subject detail' : 'Study space')
  const appearance = activeProfile.preferences.appearance
  const resolvedMode = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  const resolvedTokens = appearance[resolvedMode]
  const pattern = appearance.backgroundPattern === 'preset' ? resolvedTokens.pattern : appearance.backgroundPattern
  const topNav = activeProfile.preferences.dashboard.navStyle === 'topbar'

  useEffect(() => {
    const openSwitch = () => setProfileOpen(true)
    const switchProfileEvent = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      if (detail) {
        setSwitchTarget(detail)
        setProfileOpen(true)
      }
    }
    window.addEventListener('sp:open-profile-switch', openSwitch)
    window.addEventListener('sp:switch-profile', switchProfileEvent)
    return () => {
      window.removeEventListener('sp:open-profile-switch', openSwitch)
      window.removeEventListener('sp:switch-profile', switchProfileEvent)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Badge sound effect: only when the same profile gains a new achievement while the app is open.
  const lastBadgeCount = useRef<{ id: string; n: number } | null>(null)
  useEffect(() => {
    const n = activeStudent.achievements?.length ?? 0
    const last = lastBadgeCount.current
    if (last && last.id === activeProfile.id && n > last.n) playEffectFor(activeProfile.preferences.notifications, 'achievement', 700)
    lastBadgeCount.current = { id: activeProfile.id, n }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStudent.achievements?.length, activeProfile.id])

  // Level-up sound: when the same profile reaches a higher level while the app is open (only if XP & levels are shown).
  const lastLevel = useRef<{ id: string; n: number } | null>(null)
  useEffect(() => {
    const last = lastLevel.current
    if (last && last.id === activeProfile.id && level.level > last.n && features.xp.on) playEffectFor(activeProfile.preferences.notifications, 'levelUp', 1300)
    lastLevel.current = { id: activeProfile.id, n: level.level }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.level, activeProfile.id])

  // Notification sound (optional). Only plays when a genuinely new notification
  // appears while the app is open.
  useEffect(() => {
    if (activeStudent.notifications.length > lastNotifCount.current) {
      const notifPrefs = activeProfile.preferences.notifications
      const latest = activeStudent.notifications[0]
      const quiet = notifPrefs.quietHours.enabled && (() => {
        const cur = new Date().getHours() * 60 + new Date().getMinutes()
        const [sh, sm] = notifPrefs.quietHours.start.split(':').map(Number)
        const [eh, em] = notifPrefs.quietHours.end.split(':').map(Number)
        const start = sh * 60 + (sm || 0)
        const end = eh * 60 + (em || 0)
        return start < end ? cur >= start && cur < end : cur >= start || cur < end
      })()
      if (notifPrefs.sound && notifPrefs.enabled && !notifPrefs.dnd && !quiet) notificationSound(notifPrefs.volume)
      if (notifPrefs.desktop && notifPrefs.enabled && !notifPrefs.dnd && !quiet && typeof Notification !== 'undefined' && Notification.permission === 'granted' && latest) {
        try { new Notification(latest.title, { body: latest.body }) } catch { /* browser may block notifications */ }
      }
    }
    lastNotifCount.current = activeStudent.notifications.length
  }, [activeStudent.notifications.length, activeProfile.preferences.notifications])

  useEffect(() => {
    setMobileOpen(false)
    setBellOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const allNav = [...nav.primary, ...nav.secondary]
  const commandItems = allNav.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()))

  const toggleMode = () => {
    const current = activeProfile.preferences.appearance.mode
    const resolved = current === 'system' ? (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light') : current
    setThemeMode(resolved === 'dark' ? 'light' : 'dark')
  }

  const closeAccountModal = () => {
    setProfileOpen(false)
    setSwitchTarget(null)
  }

  return (
    <div className="app-shell min-h-screen" data-pattern={pattern} data-background-image={appearance.backgroundImage ? 'true' : 'false'}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[color:var(--primary)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[color:var(--primary-contrast)]">Skip to main content</a>
      {/* Desktop sidebar */}
      <aside
        className={cx('sidebar fixed left-0 top-0 bottom-0 z-30 hidden flex-col border-r', topNav ? 'lg:hidden' : 'lg:flex')}
        data-collapsed={collapsed}
        style={{ background: 'var(--sidebar)', borderColor: 'var(--border)', color: 'var(--sidebar-text)' }}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between px-4 border-b" style={{ borderColor: 'color-mix(in srgb, var(--border) 65%, transparent)' }}>
          <button onClick={() => navigate('/')} className="flex items-center gap-2.5 min-w-0" title="StudyPilot home">
            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-[11px]" style={{ background: 'var(--gradient)', color: '#fff', boxShadow: '0 8px 20px -12px var(--primary)' }}>
              <Compass size={19} />
            </span>
            <span className="sidebar-brand-text text-left leading-tight">
              <span className="block text-[0.92rem] font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>StudyPilot</span>
              <span className="block text-[0.6rem] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--text-faint)' }}>AI study space</span>
            </span>
          </button>
          <button className="icon-btn hidden xl:grid" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}>
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <div className="px-3 py-4 flex-1 overflow-y-auto">
          {sections.map((section, index) => (
            <div key={section.label} className={index ? 'mt-4' : undefined}>
              <p className="nav-section-label px-2 mb-1.5 text-[0.58rem] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-faint)' }}>{section.label}</p>
              <nav className="space-y-0.5" aria-label={section.label}>
                {section.items.map((item) => (
                  <SidebarLink key={item.to} item={item} collapsed={collapsed} />
                ))}
              </nav>
            </div>
          ))}
        </div>

        {activeProfile.role === 'student' && (
          <div className="mx-3 mb-3">
            <div className="rounded-[calc(var(--radius)*0.65)] border p-3" style={{ borderColor: 'color-mix(in srgb, var(--border) 70%, transparent)', background: 'color-mix(in srgb, var(--surface) 55%, transparent)' }}>
              {features.xp.on ? (
                <>
                  <div className="flex items-center justify-between text-[0.68rem] font-semibold">
                    <span className="flex items-center gap-1"><Zap size={11} style={{ color: 'var(--secondary)' }} /> Level {level.level}</span>
                    <span style={{ color: 'var(--text-faint)' }}>{activeStudent.xp.toLocaleString()} XP</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                    <div className="h-full rounded-full" style={{ width: `${level.progress * 100}%`, background: 'var(--gradient)' }} />
                  </div>
                </>
              ) : null}
              <div className={cx('flex items-center gap-1 text-[0.64rem]', features.xp.on && 'mt-2')} style={{ color: 'var(--text-faint)' }}><Flame size={10} /> {streak}-day streak · {stage === 'junior' ? 'keep collecting stars!' : 'keep it warm'}</div>
            </div>
          </div>
        )}

        <div className="border-t p-3" style={{ borderColor: 'color-mix(in srgb, var(--border) 65%, transparent)' }}>
          <button onClick={() => setProfileOpen(true)} className="w-full flex items-center gap-2.5 rounded-[calc(var(--radius)*0.6)] p-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5">
            <Avatar avatar={activeProfile.avatar} size={34} name={activeProfile.displayName} ring />
            <span className={cx('min-w-0 flex-1', collapsed && 'hidden')}>
              <span className="block truncate text-[0.8rem] font-semibold">{activeProfile.displayName}</span>
              <span className="block truncate text-[0.65rem]" style={{ color: 'var(--text-faint)' }}>{activeProfile.title ?? `${roleLabel(activeProfile.role)}${activeProfile.gradeLevel ? ` · Grade ${activeProfile.gradeLevel}` : ''}`}</span>
            </span>
            {!collapsed ? <MoreHorizontal size={15} className="opacity-40" /> : null}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
          <aside className="absolute left-0 top-0 bottom-0 w-[280px] flex flex-col border-r animate-fade-up" style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-[11px]" style={{ background: 'var(--gradient)', color: '#fff' }}><Compass size={19} /></span>
                <div>
                  <p className="text-sm font-bold" style={{ fontFamily: 'var(--font-display)' }}>StudyPilot</p>
                  <p className="text-[0.6rem] uppercase tracking-widest" style={{ color: 'var(--text-faint)' }}>AI study space</p>
                </div>
              </div>
              <IconButton label="Close menu" onClick={() => setMobileOpen(false)}><X size={18} /></IconButton>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {sections.map((section, index) => (
                <div key={section.label} className={index ? 'mt-4' : undefined}>
                  <p className="px-2 mb-1.5 text-[0.58rem] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-faint)' }}>{section.label}</p>
                  <nav className="space-y-0.5" aria-label={section.label}>
                    {section.items.map((item) => (
                      <SidebarLink key={item.to} item={item} collapsed={false} />
                    ))}
                  </nav>
                </div>
              ))}
            </div>
            <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
              <button onClick={() => { setMobileOpen(false); setProfileOpen(true) }} className="flex w-full items-center gap-2.5">
                <Avatar avatar={activeProfile.avatar} size={34} />
                <div className="text-left">
                  <p className="text-xs font-semibold">{activeProfile.displayName}</p>
                  <p className="text-[0.65rem]" style={{ color: 'var(--text-faint)' }}>@{usernameFor(activeProfile.id) ?? 'account'} · switch account</p>
                </div>
              </button>
              <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => { setMobileOpen(false); signOut() }}><LogOut size={14} /> Sign out</Button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main column */}
      <div className={cx('relative z-10 min-h-screen transition-[padding] duration-200', topNav ? 'lg:pl-0' : collapsed ? 'lg:pl-[78px]' : 'lg:pl-[252px]')}>
        <header className="sticky top-0 z-20 border-b" style={{ borderColor: 'color-mix(in srgb, var(--border) 70%, transparent)', background: 'color-mix(in srgb, var(--bg) 82%, transparent)', backdropFilter: 'blur(14px)' }}>
          <div className="flex h-16 items-center gap-2 px-4 md:px-6">
            <button className="icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
            <div className="hidden sm:block min-w-0">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] faint">{greeting()} · {roleLabel(activeProfile.role)}</p>
              <h1 className="text-[0.98rem] font-semibold truncate" style={{ fontFamily: 'var(--font-display)' }}>
                {location.pathname === '/' ? roleTitle : pageTitle}
              </h1>
            </div>

            <button
              onClick={() => setCommandOpen(true)}
              className="ml-auto hidden md:flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs faint transition-colors hover:border-[color:var(--primary)]"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            >
              <Search size={14} />
              <span className="w-28 text-left">Jump to…</span>
              <kbd className="flex items-center gap-0.5"><Command size={9} />K</kbd>
            </button>

            <div className="flex items-center gap-1 ml-auto md:ml-1">
              {activeProfile.role === 'student' && features.shop.on && (
                <button
                  onClick={() => navigate('/shop')}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[0.72rem] font-semibold badge mr-1"
                  style={{ background: 'color-mix(in srgb, var(--secondary) 16%, transparent)', color: 'var(--text)', borderColor: 'color-mix(in srgb, var(--secondary) 30%, var(--border))' }}
                  title="Open the reward shop"
                >
                  <Coins size={12} style={{ color: 'var(--secondary)' }} /> {activeStudent.shop?.coins ?? 0}
                </button>
              )}
              <CloudBadge />
              {activeProfile.role === 'student' && (
                <button
                  onClick={() => navigate('/learn?tab=quiz')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[0.72rem] font-semibold badge badge-warm mr-1"
                  title="Start a practice quiz"
                >
                  <Flame size={12} /> {streak > 0 ? `${streak}-day streak` : 'Start a streak'}
                </button>
              )}
              <IconButton
                label={`Switch to ${document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'} mode`}
                onClick={toggleMode}
                className="tooltip"
                data-tip={`Appearance: ${activeProfile.preferences.appearance.mode}`}
              >
                {document.documentElement.dataset.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </IconButton>
              <div className="relative" ref={bellRef}>
                <button className="icon-btn relative" onClick={() => setBellOpen((v) => !v)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={bellOpen}>
                  <Bell size={17} />
                  {unread > 0 ? (
                    <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.55rem] font-bold text-white" style={{ background: 'var(--accent)' }}>{unread > 9 ? '9+' : unread}</span>
                  ) : null}
                </button>
                {bellOpen ? (
                  <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] overflow-hidden rounded-[calc(var(--radius)*0.8)] border shadow-2xl animate-pop-in" style={{ background: 'var(--surface-raised)', borderColor: 'var(--border)' }}>
                    <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                      <div>
                        <p className="text-sm font-semibold">Notifications</p>
                        <p className="text-[0.65rem] faint">{unread} unread · reminders are in-app</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={markAllNotificationsRead} disabled={!unread}>Mark all read</Button>
                    </div>
                    <div className="max-h-[340px] overflow-y-auto">
                      {visibleNotifications.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          className="w-full text-left px-4 py-3 border-b last:border-0 transition-colors hover:bg-[color:var(--primary-faint)]"
                          style={{ borderColor: 'var(--border)' }}
                          onClick={() => { setBellOpen(false); navigate(n.actionPath ?? '/notifications') }}
                        >
                          <div className="flex gap-2.5">
                            <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: n.read ? 'var(--border)' : 'var(--accent)' }} />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold leading-snug">{n.title}</p>
                              <p className="mt-0.5 text-[0.68rem] faint line-clamp-2 leading-snug">{n.body}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                      {!visibleNotifications.length ? <p className="px-4 py-8 text-center text-xs faint">You are all caught up.</p> : null}
                    </div>
                    <div className="border-t p-2" style={{ borderColor: 'var(--border)' }}>
                      <Button variant="ghost" className="w-full" size="sm" onClick={() => { setBellOpen(false); navigate('/notifications') }}>Open notification centre</Button>
                    </div>
                  </div>
                ) : null}
              </div>
              <button
                onClick={() => setProfileOpen(true)}
                className="ml-1 rounded-full border p-0.5 transition-transform hover:scale-105"
                style={{ borderColor: 'var(--border)' }}
                aria-label="Account and sign out"
              >
                <Avatar avatar={activeProfile.avatar} size={31} name={activeProfile.displayName} />
              </button>
            </div>
          </div>
        </header>

        {topNav ? (
          <div className="sticky top-16 z-10 hidden border-b lg:block" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 88%, transparent)', backdropFilter: 'blur(14px)' }}>
            <div className="flex flex-wrap items-center gap-1.5 px-6 py-2">
              <button onClick={() => navigate('/')} className="mr-2 flex items-center gap-2 text-sm font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                <span className="grid h-7 w-7 place-items-center rounded-lg text-white" style={{ background: 'var(--gradient)' }}><Compass size={15} /></span>
                StudyPilot
              </button>
              {sections.flatMap((section, index) => [
                index ? <span key={`sep-${section.label}`} className="mx-1 h-5 w-px" style={{ background: 'var(--border)' }} aria-hidden="true" /> : null,
                ...section.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} className="flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.75rem] font-medium transition-colors" style={({ isActive }) => ({ background: isActive ? 'var(--primary)' : 'transparent', color: isActive ? 'var(--primary-contrast)' : 'var(--text-muted)' })}>
                  <item.icon size={13} /> {item.label}
                  {item.badge ? <span className="grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.55rem] font-bold" style={{ background: 'var(--accent)', color: '#fff' }}>{item.badge}</span> : null}
                </NavLink>
                )),
              ])}
            </div>
          </div>
        ) : null}

        <main id="main-content" className="mx-auto w-full max-w-[1440px] px-4 pt-5 pb-24 md:px-6 md:pt-7 lg:pb-10">
          <div key={location.pathname} className="page-enter">{children}</div>
        </main>
      </div>

      {/* Mobile bottom dock */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t px-2 pb-[env(safe-area-inset-bottom)] lg:hidden" style={{ background: 'color-mix(in srgb, var(--surface) 92%, transparent)', borderColor: 'var(--border)', backdropFilter: 'blur(16px)' }} aria-label="Mobile navigation">
        <div className="flex items-center justify-around py-1.5">
          {nav.primary.slice(0, 5).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 min-w-[56px]" style={({ isActive }) => ({ color: isActive ? 'var(--primary)' : 'var(--text-faint)', background: isActive ? 'var(--primary-soft)' : 'transparent' })}>
              <item.icon size={19} />
              <span className="text-[0.58rem] font-semibold text-center leading-tight" aria-hidden="true">{DOCK_LABELS[item.to] ?? item.label}</span>
              <span className="sr-only">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <AccountModal open={profileOpen} onClose={closeAccountModal} initialTarget={switchTarget} onSwitched={() => { closeAccountModal(); navigate('/') }} />
      <Modal open={commandOpen} onClose={() => setCommandOpen(false)} title="Jump to" description="Search the pages available for this profile." size="sm">
        <input autoFocus className="input" placeholder="Type a page name…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mt-3 space-y-1">
          {commandItems.map((item) => (
            <button key={item.to} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[color:var(--primary-soft)]" onClick={() => { setCommandOpen(false); setQuery(''); navigate(item.to) }}>
              <item.icon size={16} style={{ color: 'var(--primary)' }} />
              {item.label}
            </button>
          ))}
          {!commandItems.length ? <p className="px-3 py-6 text-center text-xs faint">No page matches that search.</p> : null}
        </div>
        <div className="mt-4 flex items-center justify-between border-t pt-3 text-[0.68rem] faint" style={{ borderColor: 'var(--border)' }}>
          <span>Use <kbd>Esc</kbd> to close</span>
          <span>{initials(activeProfile.displayName)} · {activeProfile.title ?? roleLabel(activeProfile.role)}</span>
        </div>
      </Modal>
    </div>
  )
}

function SidebarLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className="nav-item"
      data-active={undefined}
      style={({ isActive }) => (isActive ? { opacity: 1, background: 'var(--primary)', color: 'var(--primary-contrast)' } : undefined)}
      title={collapsed ? item.label : undefined}
    >
      {({ isActive }) => {
        return (
          <>
            <item.icon size={17} className="nav-icon" style={{ opacity: isActive ? 1 : 0.8 }} />
            <span className="nav-label flex-1">{item.label}</span>
            {item.badge ? <span className="grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.55rem] font-bold" style={{ background: isActive ? 'var(--primary-contrast)' : 'var(--accent)', color: isActive ? 'var(--primary)' : '#fff' }}>{item.badge}</span> : null}
          </>
        )
      }}
    </NavLink>
  )
}

function AccountModal({ open, onClose, onSwitched, initialTarget }: { open: boolean; onClose: () => void; onSwitched: () => void; initialTarget: string | null }) {
  const { state, restartOnboarding } = useApp()
  const { session, accounts, signIn, signOut } = useAuth()
  const navigate = useNavigate()
  const [target, setTarget] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setTarget(initialTarget && initialTarget !== session?.profileId ? initialTarget : null)
      setPin('')
      setError(null)
    }
  }, [open, initialTarget, session?.profileId])

  const current = state.profiles.find((p) => p.id === session?.profileId)
  const others = state.profiles.filter((p) => p.id !== session?.profileId)

  const submitSwitch = (e: React.FormEvent, profileId: string) => {
    e.preventDefault()
    const account = accounts.find((a) => a.profileId === profileId)
    if (!account) {
      setError('This profile has no sign-in yet. Sign out and set it up from the sign-in screen.')
      return
    }
    const result = signIn(account.username, pin)
    if (result.ok) onSwitched()
    else {
      setError(result.message)
      setPin('')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Account" description="Each account keeps its own study data, theme, widgets and settings on this device." size="md">
      {current ? (
        <div className="flex items-center gap-3 rounded-[calc(var(--radius)*0.65)] border p-3" style={{ borderColor: 'var(--primary)', background: 'var(--primary-faint)' }}>
          <Avatar avatar={current.avatar} size={42} name={current.displayName} ring />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{current.displayName} <span className="badge ml-1" style={{ fontSize: '0.6rem' }}>{roleLabel(current.role)}</span></p>
            <p className="mt-0.5 text-[0.7rem] faint">Signed in as @{session?.username}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => { onClose(); signOut() }}><LogOut size={14} /> Sign out</Button>
        </div>
      ) : null}

      {others.length ? (
        <>
          <p className="mt-5 mb-2 text-[0.62rem] font-bold uppercase tracking-[0.14em] faint">Switch account</p>
          <div className="space-y-2">
            {others.map((profile) => {
              const account = accounts.find((a) => a.profileId === profile.id)
              const selected = target === profile.id
              return (
                <div key={profile.id} className="rounded-[calc(var(--radius)*0.65)] border" style={{ borderColor: selected ? 'var(--primary)' : 'var(--border)', background: 'var(--surface)' }}>
                  <button
                    onClick={() => { setTarget(selected ? null : profile.id); setPin(''); setError(null) }}
                    className="flex w-full items-center gap-3 p-3 text-left"
                    aria-expanded={selected}
                  >
                    <Avatar avatar={profile.avatar} size={36} name={profile.displayName} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold flex items-center gap-2">{profile.displayName}<span className="badge" style={{ fontSize: '0.6rem' }}>{roleLabel(profile.role)}</span></p>
                      <p className="text-[0.7rem] faint mt-0.5">{account ? `@${account.username}` : 'No sign-in yet'}{profile.gradeLevel ? ` · Grade ${profile.gradeLevel} · ${gradeToStage(profile.gradeLevel)} design` : ''}</p>
                    </div>
                    <ChevronRight size={16} className="faint" style={{ transform: selected ? 'rotate(90deg)' : undefined }} />
                  </button>
                  {selected ? (
                    <form className="flex flex-wrap items-center gap-2 border-t px-3 pb-3 pt-2" style={{ borderColor: 'var(--border)' }} onSubmit={(e) => submitSwitch(e, profile.id)}>
                      <KeyRound size={14} className="faint" />
                      <input autoFocus className="input flex-1 min-w-[120px]" type="password" value={pin} onChange={(e) => setPin(e.target.value.slice(0, PIN_MAX_LENGTH))} placeholder={`PIN for @${account?.username ?? profile.displayName}`} maxLength={PIN_MAX_LENGTH} aria-label={`PIN for ${profile.displayName}`} />
                      <Button type="submit" size="sm" disabled={!pin}>Switch</Button>
                    </form>
                  ) : null}
                </div>
              )
            })}
          </div>
        </>
      ) : null}
      {error ? <Alert tone="danger" className="mt-3">{error}</Alert> : null}

      <div className="mt-4 rounded-[calc(var(--radius)*0.6)] border p-3 text-[0.7rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
        <p className="flex items-center gap-1.5 font-semibold mb-1" style={{ color: 'var(--text-muted)' }}><ShieldCheck size={13} /> Device-local sign-in</p>
        Accounts live only in this browser and PINs are stored as scrambled hashes. Demo people are fictional (demo PIN 1234). Connected accounts share academic data — for example, Jordan sees Maya and Leo.
      </div>
      <div className="mt-4 flex flex-wrap gap-2 justify-between">
        <Button variant="ghost" size="sm" onClick={() => { onClose(); restartOnboarding() }}>Create another account</Button>
        <Button variant="ghost" size="sm" onClick={() => { onClose(); navigate('/settings') }}><Settings size={14} /> Appearance & settings</Button>
      </div>
    </Modal>
  )
}
