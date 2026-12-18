import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  KeyRound,
  Accessibility, ArrowDown, ArrowUp, Bell, BookOpen, BrainCircuit, Check, ChevronRight, Clock3, Database,
  Download, Eye, EyeOff, FileJson, Focus, Gauge, GraduationCap, Grid3x3, Image, Info, LayoutDashboard, Mail, Moon, Palette,
  Plus, RotateCcw, Save, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Sun, Timer, Trash2,
  Target, Type, Upload, UserRound, Users, Volume2, Wand2, Zap, Monitor, TriangleAlert, Copy, Pencil
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { GOOGLE_CLIENT_ID, useAuth } from '../store/AuthStore'
import { PIN_MAX_LENGTH } from '../lib/auth'
import { cloudStatusText } from '../components/CloudStatus'
import { CLOUD_SPACE } from '../lib/cloud'
import { GoogleSignInButton } from '../components/GoogleSignIn'
import { EmailCodeForm } from '../components/EmailCodeForm'
import { navFor } from '../components/AppShell'
import type { AppState, CategoryRule, DesignPack, NotificationCategory, Profile, StudyPrefs, ThemeTokens, WidgetPref } from '../types'
import { AVATARS, defaultWidgets } from '../data/seed'
import { FREE_AVATARS, isAvatarOwned } from '../data/shop'
import { defaultAppearance, LIGHT_BASE, DARK_BASE, THEME_PRESETS, DARK_BASE as DARK, LIGHT_BASE as LIGHT } from '../data/themes'
import { notificationSound, REMINDER_OFFSETS } from '../lib/reminders'
import { playEffect } from '../lib/sfx'
import { FEATURE_INFO, FEATURE_KEYS, FOCUS_DEFAULT_GRADE } from '../lib/features'
import { contrastRatio, downloadFile, minutesLabel, roleLabel, themeWarnings } from '../lib/utils'
import { Avatar, Button, Card, ConfirmDialog, Field, Input, Modal, Progress, SectionHeader, Select, Slider, Tabs, Textarea, Toggle } from '../components/ui'

type Section = 'account' | 'appearance' | 'dashboard' | 'parent' | 'teacher' | 'study' | 'ai' | 'notifications' | 'popquiz' | 'privacy' | 'focus' | 'gamification' | 'data'

const CATEGORIES: { id: Section; label: string; icon: typeof Palette; keywords: string; roles?: Profile['role'][] }[] = [
  { id: 'account', label: 'Account & profile', icon: UserRound, keywords: 'name avatar role grade profile demo' },
  { id: 'appearance', label: 'Appearance & themes', icon: Palette, keywords: 'theme colour color dark light system font radius animation contrast accessibility background gradient preset custom export import' },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, keywords: 'widgets layout navigation sidebar top default homepage reset dense confetti start here setup steps' },
  { id: 'parent', label: 'Parent controls', icon: Users, keywords: 'children reports weekly monthly grades quizzes study time suggestions', roles: ['parent'] },
  { id: 'teacher', label: 'Teacher settings', icon: GraduationCap, keywords: 'classroom assignment homework test exam due date time notify students publish defaults', roles: ['teacher'] },
  { id: 'study', label: 'Study preferences', icon: BookOpen, keywords: 'grade goal hours days subjects learning difficulty quiz questions time grading boundaries date week language focus break' },
  { id: 'ai', label: 'AI preferences', icon: BrainCircuit, keywords: 'explanation tone detail recommendation adaptive weak question types planning', roles: ['student'] },
  { id: 'notifications', label: 'Notifications', icon: Bell, keywords: 'reminders quiet hours dnd sound effects sfx click sounds volume desktop homework exam revision browser push' },
  { id: 'popquiz', label: 'Pop quizzes', icon: Zap, keywords: 'pop quiz frequency weak topics schedule random sound animation preview', roles: ['student'] },
  { id: 'privacy', label: 'Community & privacy', icon: ShieldCheck, keywords: 'leaderboard community anonymous visibility stats xp streak achievements', roles: ['student'] },
  { id: 'focus', label: 'Focus mode', icon: Timer, keywords: 'pomodoro timer break ambient rain ocean forest background immersive', roles: ['student'] },
  { id: 'gamification', label: 'Gamification', icon: Sparkles, keywords: 'xp levels achievements challenges animations celebrate shop coins leaderboard focus parent', roles: ['student'] },
  { id: 'data', label: 'Data management', icon: Database, keywords: 'export import backup reset clear history demo data themes settings' },
]

const FONT_OPTIONS = ['Fraunces', 'DM Sans', 'Outfit', 'Georgia', 'system-ui']
const GRADIENT_PRESETS = [
  'linear-gradient(135deg, #1e6f63, #2fa38d 55%, #e9a23b)',
  'linear-gradient(135deg, #6d4fc4, #ff7ab5 60%, #ffc46b)',
  'linear-gradient(135deg, #141e30, #243b55)',
  'linear-gradient(135deg, #0f2027, #203a43 55%, #2c5364)',
  'linear-gradient(135deg, #ff6b57, #ffc93c)',
]

const PATTERN_OPTIONS: { id: 'preset' | 'none' | 'dots' | 'grid' | 'orbit' | 'waves'; label: string }[] = [
  { id: 'preset', label: 'Theme default' },
  { id: 'none', label: 'None' },
  { id: 'dots', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'waves', label: 'Waves' },
]

function patternPreview(pattern: string) {
  switch (pattern) {
    case 'dots': return { backgroundImage: 'radial-gradient(var(--border) 1.2px, transparent 1.2px)', backgroundSize: '9px 9px' }
    case 'grid': return { backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '14px 14px' }
    case 'orbit': return { backgroundImage: 'repeating-radial-gradient(circle at 65% 40%, transparent 0 9px, var(--border) 10px 11px, transparent 12px 20px)' }
    case 'waves': return { backgroundImage: 'repeating-linear-gradient(120deg, transparent 0 9px, var(--border) 10px 11px, transparent 12px 20px)' }
    default: return {}
  }
}

const CATEGORY_LABELS: Record<NotificationCategory, { label: string; hint: string }> = {
  homework: { label: 'Homework & assignments', hint: 'Deadline reminders for homework and assignments.' },
  test: { label: 'Tests', hint: 'Shorter high-stakes assessments.' },
  exam: { label: 'Exams', hint: 'Major assessments; multiple offsets are useful.' },
  study: { label: 'Study & focus', hint: 'Scheduled sessions and focus completion.' },
  revision: { label: 'Revision', hint: 'Spaced revision prompts you schedule.' },
  goal: { label: 'Daily goals', hint: 'Gentle nudges about your daily target.' },
  achievement: { label: 'Achievements', hint: 'Badge and milestone unlocks.' },
  teacher: { label: 'Teacher work', hint: 'New assignments or teacher announcements.' },
  community: { label: 'Community', hint: 'Optional leaderboard or community updates.' },
}

const WIDGET_LABELS: Record<string, string> = {
  hero: 'Greeting & hero', stars: 'Stars & rewards', stats: 'Key statistics', today: 'Today’s plan', ai: 'AI recommendations',
  work: 'Upcoming work', mastery: 'Topic mastery', weak: 'Focus topics', subjects: 'Subjects', calendar: 'Calendar',
  leaderboard: 'Leaderboard', achievements: 'Achievements', quick: 'Quick actions',
}

export function SettingsPage() {
  const {
    state, activeProfile, activeStudent, updateProfile, updatePrefs, setGradeLevel, applyThemePreset, saveCustomTheme,
    applyCustomTheme, deleteCustomTheme, resetCategory, resetAllSettings, resetDemoData, clearStudyHistory,
    importState, exportState, restartOnboarding, equipAvatar, features, cloudStatus,
  } = useApp()
  const [query, setQuery] = useState('')
  const [section, setSection] = useState<Section>('appearance')
  const [themeEditor, setThemeEditor] = useState<'light' | 'dark'>('light')
  const originalTheme = useRef<'light' | 'dark'>('light')
  const [systemDark, setSystemDark] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false))
  const [saveThemeOpen, setSaveThemeOpen] = useState(false)
  const [themeName, setThemeName] = useState('My theme')
  const [renameTheme, setRenameTheme] = useState<{ id: string; name: string } | null>(null)
  const [desktopPermission, setDesktopPermission] = useState(() => typeof Notification !== 'undefined' ? Notification.permission : 'default')
  const [confirm, setConfirm] = useState<{ title: string; description: string; action: () => void } | null>(null)
  const [importError, setImportError] = useState('')
  const dataFileRef = useRef<HTMLInputElement>(null)
  const settingsFileRef = useRef<HTMLInputElement>(null)
  const themeFileRef = useRef<HTMLInputElement>(null)
  const bgFileRef = useRef<HTMLInputElement>(null)
  const prefs = activeProfile.preferences
  const appearance = prefs.appearance
  const study = prefs.study
  const reportPrefs = activeProfile.reportPrefs ?? { weekly: true, monthly: true, includeGrades: true, includeQuizzes: true, includeStudyTime: true, includeRecommendations: true }
  const teacherPrefs = activeProfile.teacherPrefs ?? { defaultClassroomId: activeProfile.classroomIds?.[0] ?? 'class_8b', defaultAssignmentType: 'homework' as const, defaultDueDays: 3, defaultDueTime: '18:00', notifyStudents: true }
  const teacherClassrooms = state.classrooms.filter((c) => !activeProfile.classroomIds?.length || activeProfile.classroomIds.includes(c.id))
  const linkedChildren = (activeProfile.linkedChildren ?? []).map((id) => state.profiles.find((p) => p.id === id && p.role === 'student')).filter(Boolean)
  const setReportPref = (patch: Partial<typeof reportPrefs>) => updateProfile({ reportPrefs: { ...reportPrefs, ...patch } })
  const setTeacherPref = (patch: Partial<typeof teacherPrefs>) => updateProfile({ teacherPrefs: { ...teacherPrefs, ...patch } })
  const resolved = appearance.mode === 'system' ? (systemDark ? 'dark' : 'light') : appearance.mode
  const tokens = appearance[themeEditor]
  const warnings = themeWarnings(tokens)
  const isStudent = activeProfile.role === 'student'
  const roleCategories = CATEGORIES
    .filter((c) => !c.roles || c.roles.includes(activeProfile.role))
    .map((c) => (c.id === 'study' && !isStudent ? { ...c, label: 'Language & formats', keywords: 'grading date time format week language' } : c))
  const filteredCategories = roleCategories.filter((c) => !query || c.label.toLowerCase().includes(query.toLowerCase()) || c.keywords.includes(query.toLowerCase()))
  const defaultWidgetPrefs = defaultWidgets(activeProfile.role, activeProfile.gradeLevel)
  const navItems = [...navFor(activeProfile.role, activeProfile.gradeLevel, 0).primary, ...navFor(activeProfile.role, activeProfile.gradeLevel, 0).secondary]
  const navOrder = prefs.dashboard.navOrder?.length ? prefs.dashboard.navOrder : navItems.map((item) => item.to)
  const moveNav = (path: string, dir: -1 | 1) => {
    const order = [...navOrder]
    const index = order.indexOf(path)
    const target = index + dir
    if (index < 0 || target < 0 || target >= order.length) return
    ;[order[index], order[target]] = [order[target], order[index]]
    updatePrefs('dashboard', { navOrder: order })
  }

  useEffect(() => {
    if (appearance.mode === 'system') setThemeEditor(resolved)
    else setThemeEditor(appearance.mode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appearance.mode, resolved])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (!query) return
    const first = filteredCategories[0]
    if (first && !filteredCategories.some((c) => c.id === section)) setSection(first.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const updateTokens = (key: keyof ThemeTokens, value: string) => {
    const nextTokens = { ...appearance[themeEditor], [key]: value } as ThemeTokens
    updatePrefs('appearance', { [themeEditor]: nextTokens, presetId: 'custom' } as never)
  }

  const requestDesktop = async () => {
    if (!('Notification' in window)) return
    const permission = await Notification.requestPermission()
    setDesktopPermission(permission)
    updatePrefs('notifications', { desktop: permission === 'granted' })
    if (permission === 'granted') new Notification('StudyPilot reminders enabled', { body: 'Desktop reminders work while StudyPilot stays open in a tab.' })
  }

  const downloadData = () => downloadFile(`studypilot-data-${new Date().toISOString().slice(0, 10)}.json`, exportState())
  const downloadSettings = () => downloadFile(`studypilot-settings-${activeProfile.displayName.replace(/\s+/g, '-').toLowerCase()}.json`, JSON.stringify({ app: 'StudyPilot AI settings', profile: activeProfile.displayName, preferences: prefs }, null, 2))
  const downloadThemes = () => downloadFile('studypilot-themes.json', JSON.stringify({ app: 'StudyPilot AI themes', themes: appearance.customThemes, current: { presetId: appearance.presetId, light: appearance.light, dark: appearance.dark } }, null, 2))

  const readFile = async (file: File | undefined) => {
    if (!file) return ''
    return file.text()
  }

  const handleImportData = async (file?: File) => {
    try {
      setImportError('')
      const text = await readFile(file)
      if (!text) return
      importState(text)
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'The import file could not be read.')
    }
  }

  const handleImportSettings = async (file?: File) => {
    try {
      setImportError('')
      const text = await readFile(file)
      if (!text) return
      const parsed = JSON.parse(text) as { preferences?: Profile['preferences'] }
      const candidate = parsed.preferences
      if (!candidate || typeof candidate !== 'object' || !candidate.appearance || !candidate.dashboard || !candidate.study || !candidate.ai || !candidate.notifications || !candidate.popQuiz || !candidate.privacy || !candidate.gamification) {
        throw new Error('This file is missing one or more StudyPilot settings categories.')
      }
      updateProfile({ preferences: candidate })
      setImportError('')
      window.dispatchEvent(new CustomEvent('sp:toast', { detail: { id: `t${Date.now()}`, message: 'Settings imported for this profile.', kind: 'success' } }))
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Settings import failed.')
    }
  }

  const handleImportThemes = async (file?: File) => {
    try {
      setImportError('')
      const text = await readFile(file)
      if (!text) return
      const parsed = JSON.parse(text) as { themes?: unknown[] }
      if (!Array.isArray(parsed.themes)) throw new Error('No valid theme list found.')
      const valid = parsed.themes.filter((t): t is { id: string; name: string; light: ThemeTokens; dark: ThemeTokens; createdAt?: string } => Boolean(t && typeof t === 'object' && 'light' in (t as object) && 'dark' in (t as object)))
      if (!valid.length) throw new Error('No valid themes found.')
      updatePrefs('appearance', { customThemes: [...appearance.customThemes, ...valid.map((t) => ({ id: t.id || `imported_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, name: t.name || 'Imported theme', light: t.light, dark: t.dark, createdAt: t.createdAt ?? new Date().toISOString() }))] })
      window.dispatchEvent(new CustomEvent('sp:toast', { detail: { id: `t${Date.now()}`, message: `${valid.length} theme${valid.length > 1 ? 's' : ''} imported.`, kind: 'success' } }))
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Theme import failed.')
    }
  }

  const uploadBackground = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setImportError('Please choose an image file.'); return }
    if (file.size > 1.4 * 1024 * 1024) { setImportError('Background images must be under 1.4 MB so browser storage stays healthy.'); return }
    const reader = new FileReader()
    reader.onload = () => updatePrefs('appearance', { backgroundImage: String(reader.result) })
    reader.readAsDataURL(file)
  }

  const updateWidget = (index: number, patch: Partial<WidgetPref>) => {
    const widgets = prefs.dashboard.widgets.map((w, i) => i === index ? { ...w, ...patch } : w)
    updatePrefs('dashboard', { widgets })
  }
  const moveWidget = (index: number, dir: -1 | 1) => {
    const widgets = [...prefs.dashboard.widgets]
    const target = index + dir
    if (target < 0 || target >= widgets.length) return
    ;[widgets[index], widgets[target]] = [widgets[target], widgets[index]]
    updatePrefs('dashboard', { widgets })
  }
  const toggleWidget = (id: string) => {
    const exists = prefs.dashboard.widgets.find((w) => w.id === id)
    if (exists) updatePrefs('dashboard', { widgets: prefs.dashboard.widgets.map((w) => w.id === id ? { ...w, hidden: !w.hidden } : w) })
    else updatePrefs('dashboard', { widgets: [...prefs.dashboard.widgets, { id, size: 'md', hidden: false }] })
  }

  const categoryRule = (category: NotificationCategory): CategoryRule => prefs.notifications.categories[category] ?? { enabled: true, offsets: [60] }
  const toggleCategoryOffset = (category: NotificationCategory, offset: number) => {
    const rule = categoryRule(category)
    updatePrefs('notifications', { categories: { ...prefs.notifications.categories, [category]: { ...rule, offsets: rule.offsets.includes(offset) ? rule.offsets.filter((o) => o !== offset) : [...rule.offsets, offset].sort((a, b) => b - a) } } })
  }

  const resetAppearanceKeepThemes = () => {
    const fresh = defaultAppearance(activeProfile.role, activeProfile.gradeLevel)
    updatePrefs('appearance', { ...fresh, customThemes: appearance.customThemes })
  }

  const resetFocusPrefs = () => {
    updatePrefs('study', {
      focusMinutes: activeProfile.gradeLevel && activeProfile.gradeLevel <= 3 ? 10 : 25,
      breakMinutes: 5,
      focusTheme: 'calm',
      focusAccent: '#2fa38d',
      ambientSound: 'none',
      ambientVolume: 0.4,
    })
  }

  const sectionTitle = CATEGORIES.find((c) => c.id === section)?.label ?? 'Settings'
  const dateOptions = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const
  const themeOptions = themeEditor === 'light' ? appearance.light : appearance.dark

  return (
    <div className="animate-fade-up">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Everything is editable, everything saves</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Settings</h1>
          <p className="mt-1.5 max-w-2xl text-sm faint">Independent for {activeProfile.displayName}. Appearance, dashboard, study, AI, reminders and privacy are stored per profile and restored after refresh.</p>
        </div>
        <div className="flex items-center gap-2 text-[0.68rem] faint"><ShieldCheck size={13} /> Local browser storage</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search settings…" className="!pl-9" aria-label="Search settings categories" />
          </div>
          <Card className="p-1.5">
            <nav className="space-y-0.5" aria-label="Settings categories">
              {filteredCategories.map((cat) => (
                <button key={cat.id} onClick={() => setSection(cat.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[0.76rem] font-medium transition-colors" style={{ background: section === cat.id ? 'var(--primary)' : 'transparent', color: section === cat.id ? 'var(--primary-contrast)' : 'var(--text-muted)' }}>
                  <cat.icon size={14} /> <span className="flex-1">{cat.label}</span><ChevronRight size={11} className="opacity-40" />
                </button>
              ))}
              {!filteredCategories.length ? <p className="px-3 py-6 text-center text-[0.7rem] faint">No setting category matches “{query}”. Try “theme”, “quiz”, “reminder” or “privacy”.</p> : null}
            </nav>
          </Card>
          <div className="rounded-xl border p-3 text-[0.62rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
            <p className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-muted)' }}><Info size={11} /> Edits apply immediately</p>
            <p className="mt-1">There is no Save button for most settings. Changes persist to this browser and this profile only.</p>
          </div>
        </aside>

        <div className="min-w-0 space-y-4">
          {section === 'account' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Account & profile" description="Demo identity, not secure authentication" icon={<UserRound size={16} />} />
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <Avatar avatar={activeProfile.avatar} size={58} ring />
                  <div className="flex-1 min-w-[200px]">
                    <Field label="Display name"><Input value={activeProfile.displayName} onChange={(e) => updateProfile({ displayName: e.target.value.slice(0, 28) })} /></Field>
                    <p className="mt-1 text-[0.65rem] faint">Use fictional data only. This name appears on your public demonstration profile when community visibility is on.</p>
                  </div>
                  <div className="badge">{roleLabel(activeProfile.role)}</div>
                </div>
                <Field label="Avatar" className="mt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {AVATARS.filter((a) => activeProfile.role !== 'student' || isAvatarOwned(a.id, activeStudent.shop)).map((a) => (
                      <button key={a.id} onClick={() => activeProfile.role === 'student' ? equipAvatar(a.id) : updateProfile({ avatar: a.id })} className="grid h-9 w-9 place-items-center rounded-lg border text-base" style={{ borderColor: activeProfile.avatar === a.id ? a.color : 'var(--border)', background: activeProfile.avatar === a.id ? `color-mix(in srgb, ${a.color} 15%, var(--surface))` : 'var(--surface)' }} aria-label={a.name}>{a.emoji}</button>
                    ))}
                    {activeProfile.role === 'student' && activeStudent.shop?.customAvatarDataUrl ? (
                      <button onClick={() => equipAvatar(activeStudent.shop.customAvatarDataUrl!)} className="grid h-9 w-9 place-items-center overflow-hidden rounded-lg border" style={{ borderColor: activeProfile.avatar === activeStudent.shop.customAvatarDataUrl ? 'var(--primary)' : 'var(--border)' }} aria-label="Use custom portrait">
                        <img src={activeStudent.shop.customAvatarDataUrl} alt="" className="h-full w-full object-cover" />
                      </button>
                    ) : null}
                  </div>
                  {activeProfile.role === 'student' ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {features.shop.on ? <Link to="/shop" className="text-[0.68rem] font-semibold" style={{ color: 'var(--primary)' }}>Buy more profile pictures →</Link> : null}
                      <span className="text-[0.62rem] faint">Free pictures and anything you own appear here.</span>
                    </div>
                  ) : null}
                </Field>
                {activeProfile.role === 'student' ? (
                  <Field label="Grade level" className="mt-4" hint="Grade changes immediately update design stage, layout and learning difficulty. Academic data is preserved.">
                    <Select value={activeProfile.gradeLevel ?? 8} onChange={(e) => setGradeLevel(Number(e.target.value))}>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => <option key={g} value={g}>Grade {g}</option>)}
                    </Select>
                  </Field>
                ) : activeProfile.role === 'teacher' ? (
                  <Field label="Classrooms" className="mt-4"><p className="text-xs muted">{activeProfile.classroomIds?.length ?? 0} demonstration classrooms linked. Manage them in Classrooms.</p></Field>
                ) : (
                  <Field label="Linked children" className="mt-4"><p className="text-xs muted">{activeProfile.linkedChildren?.map((id) => state.profiles.find((p) => p.id === id)?.displayName).filter(Boolean).join(', ') || 'No linked demonstration children.'}</p></Field>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to="/settings" className="btn btn-ghost btn-sm" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('sp:open-profile-switch')) }}><UserRound size={12} /> Switch account</Link>
                  <Button variant="ghost" size="sm" onClick={() => setConfirm({ title: 'Restart onboarding?', description: 'Your existing accounts and data remain saved. The onboarding screen creates another account with its own username and PIN.', action: restartOnboarding })}><Sparkles size={12} /> Create another account</Button>
                </div>
              </Card>
              <ChangePinCard />
              <EmailLinkCard />
              <DeleteAccountCard />
              <Card className="card-pad">
                <SectionHeader title="Role experiences" description="Each profile has genuinely separate navigation, widgets and settings" icon={<Gauge size={16} />} />
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {state.profiles.map((p) => (
                    <button key={p.id} onClick={() => window.dispatchEvent(new CustomEvent('sp:switch-profile', { detail: p.id }))} className="rounded-xl border p-3 text-left transition-transform hover:-translate-y-0.5" style={{ borderColor: p.id === activeProfile.id ? 'var(--primary)' : 'var(--border)' }}>
                      <div className="flex items-center gap-2"><Avatar avatar={p.avatar} size={28} /><div><p className="text-xs font-semibold">{p.displayName}</p><p className="text-[0.6rem] faint">{roleLabel(p.role)} · own settings</p></div></div>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[0.65rem] faint">Switching asks for that account’s PIN. Sign-in is device-local, not an online account. Academic data stays consistent between connected demo profiles.</p>
              </Card>
            </>
          ) : null}

          {section === 'parent' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Linked children" description="Open a child’s reports and shared learning view" icon={<Users size={16} />} />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {linkedChildren.map((child) => child ? (
                    <div key={child.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                      <Avatar avatar={child.avatar} size={36} name={child.displayName} />
                      <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{child.displayName}</p><p className="text-[0.62rem] faint">Grade {child.gradeLevel ?? '—'}</p></div>
                      <Link to={`/children?child=${child.id}`} className="btn btn-secondary btn-sm">Open</Link>
                    </div>
                  ) : null)}
                  {!linkedChildren.length ? <p className="text-xs faint">No linked demonstration children.</p> : null}
                </div>
                <p className="mt-2 text-[0.65rem] faint">Parents can see their children’s work and progress but never change it.</p>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Report delivery" description="Choose what appears in the weekly and monthly family reports" icon={<GraduationCap size={16} />} />
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <Toggle checked={reportPrefs.weekly} onChange={(v) => setReportPref({ weekly: v })} label="Weekly report" description="A short seven-day summary." />
                  <Toggle checked={reportPrefs.monthly} onChange={(v) => setReportPref({ monthly: v })} label="Monthly report" description="A wider trend view." />
                  <Toggle checked={reportPrefs.includeGrades} onChange={(v) => setReportPref({ includeGrades: v })} label="Include grades" />
                  <Toggle checked={reportPrefs.includeQuizzes} onChange={(v) => setReportPref({ includeQuizzes: v })} label="Include quizzes" />
                  <Toggle checked={reportPrefs.includeStudyTime} onChange={(v) => setReportPref({ includeStudyTime: v })} label="Include study time" />
                  <Toggle checked={reportPrefs.includeRecommendations} onChange={(v) => setReportPref({ includeRecommendations: v })} label="Include suggestions" />
                </div>
                <div className="mt-3"><Link to="/reports" className="btn btn-primary btn-sm">Open reports</Link></div>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Parent controls" description="Read-only access to your linked children" icon={<ShieldCheck size={16} />} />
                <p className="mt-2 text-[0.7rem] muted leading-relaxed">Parents decide which academic evidence appears in reports. Everything else is read-only: notes, quiz answers and the child’s appearance settings remain private.</p>
              </Card>
            </>
          ) : null}

          {section === 'teacher' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Assignment defaults" description="New assignments start with these values" icon={<GraduationCap size={16} />} />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Default classroom">
                    <Select value={teacherPrefs.defaultClassroomId} onChange={(e) => setTeacherPref({ defaultClassroomId: e.target.value })}>
                      {teacherClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · {classroom.subjectName}</option>)}
                    </Select>
                  </Field>
                  <Field label="Default task type">
                    <Select value={teacherPrefs.defaultAssignmentType} onChange={(e) => setTeacherPref({ defaultAssignmentType: e.target.value as typeof teacherPrefs.defaultAssignmentType })}>
                      <option value="homework">Homework</option>
                      <option value="assignment">Assignment</option>
                      <option value="test">Test</option>
                      <option value="exam">Exam</option>
                      <option value="revision">Revision</option>
                    </Select>
                  </Field>
                  <Field label="Default due in" hint="Days from today">
                    <Input type="number" min={0} max={30} value={teacherPrefs.defaultDueDays} onChange={(e) => setTeacherPref({ defaultDueDays: Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))) })} />
                  </Field>
                  <Field label="Default due time">
                    <Input type="time" value={teacherPrefs.defaultDueTime} onChange={(e) => setTeacherPref({ defaultDueTime: e.target.value || '18:00' })} />
                  </Field>
                </div>
                <div className="mt-3"><Toggle checked={teacherPrefs.notifyStudents} onChange={(v) => setTeacherPref({ notifyStudents: v })} label="Notify linked students" description="Publish an in-app notification when an assignment is created." /></div>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Your classrooms" description={`${teacherClassrooms.length} linked demonstration classrooms`} icon={<Users size={16} />} />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {teacherClassrooms.map((classroom) => (
                    <div key={classroom.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                      <p className="text-xs font-semibold">{classroom.name}</p>
                      <p className="mt-0.5 text-[0.62rem] faint">{classroom.subjectName} · Grade {classroom.gradeLevel} · {classroom.studentIds.length} students</p>
                      <div className="mt-2 flex gap-2"><Link to={`/classroom?class=${classroom.id}`} className="btn btn-ghost btn-sm">Open</Link><Link to={`/assignments?class=${classroom.id}`} className="btn btn-ghost btn-sm">Assign</Link></div>
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Teacher privacy" description="Class-level evidence, not private student content" icon={<ShieldCheck size={16} />} />
                <p className="mt-2 text-[0.7rem] muted leading-relaxed">Teachers see class mastery, assignment completion and support signals. Student notes, quiz answers and personal appearance settings are not exposed.</p>
              </Card>
            </>
          ) : null}

          {section === 'appearance' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Preset themes" description="Start with a designed system, then customise everything below" icon={<Palette size={16} />} />
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {THEME_PRESETS.map((p) => (
                    <button key={p.id} onClick={() => applyThemePreset(p.id)} className="rounded-xl border p-2.5 text-left transition-all hover:-translate-y-0.5" style={{ borderColor: appearance.presetId === p.id ? 'var(--primary)' : 'var(--border)', background: 'var(--surface)' }}>
                      <div className="flex -space-x-1.5">{p.swatch.map((c) => <span key={c} className="h-5 w-5 rounded-full border-2" style={{ background: c, borderColor: 'var(--surface)' }} />)}{appearance.presetId === p.id ? <span className="grid h-5 w-5 place-items-center rounded-full border-2" style={{ background: 'var(--bg)', borderColor: 'var(--surface)' }}><Check size={9} /></span> : null}</div>
                      <p className="mt-1.5 text-[0.7rem] font-semibold">{p.name}</p>
                      <p className="text-[0.58rem] faint line-clamp-1">{p.blurb}</p>
                    </button>
                  ))}
                </div>
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Appearance mode" description="System follows your device. Every profile saves its own preference." icon={appearance.mode === 'dark' ? <Moon size={16} /> : <Sun size={16} />} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {[{ id: 'light' as const, label: 'Light', icon: Sun }, { id: 'dark' as const, label: 'Dark', icon: Moon }, { id: 'system' as const, label: 'System', icon: Monitor }].map((m) => (
                    <button key={m.id} onClick={() => updatePrefs('appearance', { mode: m.id })} className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold" style={{ borderColor: appearance.mode === m.id ? 'var(--primary)' : 'var(--border)', background: appearance.mode === m.id ? 'var(--primary-soft)' : 'var(--surface)', color: appearance.mode === m.id ? 'var(--primary)' : 'var(--text-muted)' }}><m.icon size={14} /> {m.label}{appearance.mode === m.id ? <Check size={12} /> : null}</button>
                  ))}
                  <span className="badge self-center">Top-bar sun/moon toggle uses this profile</span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Design pack" hint="Overrides the grade default without losing your colours.">
                    <Select value={appearance.pack} onChange={(e) => updatePrefs('appearance', { pack: e.target.value as DesignPack })}>
                      <option value="auto">Auto · follows grade/role</option>
                      <option value="playful">Playful · big, rounded, warm</option>
                      <option value="minimal">Minimal · quiet and spacious</option>
                      <option value="professional">Professional · dense and formal</option>
                      <option value="focus">Focus · stripped back</option>
                    </Select>
                  </Field>
                  <Field label="Layout spacing">
                    <Select value={appearance.spacing} onChange={(e) => updatePrefs('appearance', { spacing: e.target.value as typeof appearance.spacing })}>
                      <option value="compact">Compact</option>
                      <option value="comfortable">Comfortable</option>
                      <option value="airy">Airy</option>
                    </Select>
                  </Field>
                </div>
              </Card>

              <div className="grid gap-4 xl:grid-cols-2">
                <Card className="card-pad">
                  <SectionHeader title="Colour system" description={`Editing the ${themeEditor} palette. Selecting a palette also previews it on the page.`} action={<div className="flex gap-1"><button className="chip" data-active={themeEditor === 'light'} onClick={() => { setThemeEditor('light'); updatePrefs('appearance', { mode: 'light' }) }}><Sun size={10} /> Light palette</button><button className="chip" data-active={themeEditor === 'dark'} onClick={() => { setThemeEditor('dark'); updatePrefs('appearance', { mode: 'dark' }) }}><Moon size={10} /> Dark palette</button></div>} icon={<SlidersHorizontal size={16} />} />
                  <div className="mt-3">
                    <ColorField label="Primary" value={themeOptions.primary} onChange={(v) => updateTokens('primary', v)} />
                    <ColorField label="Primary button text" value={themeOptions.primaryContrast} onChange={(v) => updateTokens('primaryContrast', v)} />
                    <ColorField label="Secondary" value={themeOptions.secondary} onChange={(v) => updateTokens('secondary', v)} />
                    <ColorField label="Accent" value={themeOptions.accent} onChange={(v) => updateTokens('accent', v)} />
                    <ColorField label="Page background" value={themeOptions.bg} onChange={(v) => updateTokens('bg', v)} />
                    <ColorField label="Card surface" value={themeOptions.surface} onChange={(v) => updateTokens('surface', v)} />
                    <ColorField label="Raised surface" value={themeOptions.raised} onChange={(v) => updateTokens('raised', v)} />
                    <ColorField label="Body text" value={themeOptions.text} onChange={(v) => updateTokens('text', v)} />
                    <ColorField label="Muted text" value={themeOptions.muted} onChange={(v) => updateTokens('muted', v)} />
                    <ColorField label="Borders" value={themeOptions.border} onChange={(v) => updateTokens('border', v)} />
                    <ColorField label="Sidebar" value={themeOptions.sidebar} onChange={(v) => updateTokens('sidebar', v)} />
                    <ColorField label="Sidebar text" value={themeOptions.sidebarText} onChange={(v) => updateTokens('sidebarText', v)} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5" style={{ background: 'var(--primary-faint)' }}>
                    <span className="text-[0.66rem] faint">Button text against the primary colour</span>
                    <button
                      type="button"
                      className="text-[0.66rem] font-semibold"
                      style={{ color: 'var(--primary)' }}
                      onClick={() => updateTokens('primaryContrast', contrastRatio(themeOptions.primary, '#ffffff') >= contrastRatio(themeOptions.primary, '#000000') ? '#ffffff' : '#000000')}
                    >
                      Auto-fix readability
                    </button>
                  </div>
                  <Field label="Gradient accent" className="mt-3" hint="Used by the logo, hero areas and featured panels. Choosing one enables gradients automatically.">
                    <div className="flex flex-wrap gap-1.5">
                      {GRADIENT_PRESETS.map((g) => <button key={g} type="button" onClick={() => { updateTokens('gradient', g); updatePrefs('appearance', { gradientEnabled: true }) }} className="h-8 w-14 rounded-md border-2 transition-transform hover:scale-105" style={{ background: g, borderColor: themeOptions.gradient === g && appearance.gradientEnabled ? 'var(--text)' : 'var(--border)' }} aria-label="Gradient preset" />)}
                    </div>
                    <GradientField value={themeOptions.gradient} onChange={(gradient) => { updateTokens('gradient', gradient); updatePrefs('appearance', { gradientEnabled: true }) }} />
                    <div className="mt-2">
                      <Toggle checked={appearance.gradientEnabled} onChange={(v) => updatePrefs('appearance', { gradientEnabled: v })} label="Enable gradients" description="Turn off to use a solid primary colour instead." />
                    </div>
                  </Field>
                  <Field label="Background pattern" className="mt-3" hint="A subtle CSS pattern behind the whole app. Theme default uses the pattern from the selected preset; an uploaded background image sits above it.">
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {PATTERN_OPTIONS.map((pattern) => {
                        const selected = appearance.backgroundPattern === pattern.id
                        const previewPattern = pattern.id === 'preset' ? themeOptions.pattern : pattern.id
                        const optionLabel = pattern.id === 'preset' ? `Theme (${themeOptions.pattern})` : pattern.label
                        return (
                          <button key={pattern.id} type="button" onClick={() => updatePrefs('appearance', { backgroundPattern: pattern.id })} className="rounded-lg border p-1.5 text-left transition-transform hover:-translate-y-0.5" style={{ borderColor: selected ? 'var(--primary)' : 'var(--border)', background: 'var(--surface)' }} aria-pressed={selected}>
                            <span className="block h-10 w-full rounded-md" style={{ backgroundColor: themeOptions.bg, ...patternPreview(previewPattern) }} />
                            <span className="mt-1 block text-[0.6rem] font-semibold capitalize" style={{ color: selected ? 'var(--primary)' : 'var(--text-muted)' }}>{optionLabel}</span>
                          </button>
                        )
                      })}
                    </div>
                    <p className="mt-1.5 text-[0.62rem] faint">Theme default is the pattern bundled with the selected theme — Ocean currently uses Orbit. Choosing a tile overrides it.</p>
                    {appearance.backgroundImage ? <p className="mt-2 rounded-lg p-2 text-[0.63rem]" style={{ background: 'var(--primary-faint)', color: 'var(--text-muted)' }}>A background image is set, so it is covering the pattern. Remove the image below if you want to see the pattern.</p> : null}
                  </Field>
                  <Field label="Background image" className="mt-3" hint="Stored locally as a data URL. Max 1.4 MB. Use an image you have permission to use.">
                    <div className="flex flex-wrap items-center gap-2">
                      <input ref={bgFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadBackground(e.target.files?.[0])} />
                      <Button size="sm" variant="ghost" onClick={() => bgFileRef.current?.click()}><Upload size={12} /> Upload image</Button>
                      {appearance.backgroundImage ? <Button size="sm" variant="ghost" onClick={() => updatePrefs('appearance', { backgroundImage: null })}><Trash2 size={12} /> Remove</Button> : <span className="text-[0.65rem] faint">No image set</span>}
                    </div>
                  </Field>
                  {warnings.length ? (
                    <div className="mt-3 rounded-xl border p-3" style={{ borderColor: 'color-mix(in srgb, var(--secondary) 35%, var(--border))', background: 'color-mix(in srgb, var(--secondary) 8%, var(--surface))' }}>
                      <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold" style={{ color: 'var(--secondary)' }}><TriangleAlert size={12} /> Contrast warnings</p>
                      <ul className="mt-1 space-y-0.5 text-[0.65rem] faint">{warnings.map((w) => <li key={w}>• {w}</li>)}</ul>
                    </div>
                  ) : <p className="mt-3 flex items-center gap-1.5 text-[0.65rem]" style={{ color: '#2f9e6e' }}><Check size={11} /> Key text contrast checks pass.</p>}
                </Card>

                <Card className="card-pad">
                  <SectionHeader title="Type, shape & motion" description="Live preview updates as you change values" icon={<Type size={16} />} />
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Display font"><Select value={appearance.fontDisplay} onChange={(e) => updatePrefs('appearance', { fontDisplay: e.target.value })}>{FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}</Select></Field>
                    <Field label="Body font"><Select value={appearance.fontBody} onChange={(e) => updatePrefs('appearance', { fontBody: e.target.value })}>{FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}</Select></Field>
                    <Slider label="Font size" value={appearance.fontScale} min={0.85} max={1.25} step={0.01} onChange={(v) => updatePrefs('appearance', { fontScale: v })} format={(v) => `${Math.round(v * 100)}%`} />
                    <Slider label="Corner radius" value={appearance.radius} min={0} max={32} step={1} onChange={(v) => updatePrefs('appearance', { radius: v })} format={(v) => `${v}px`} />
                    <Slider label="Animation intensity" value={appearance.animation} min={0} max={2} step={0.1} onChange={(v) => updatePrefs('appearance', { animation: v })} format={(v) => v === 0 ? 'Off' : `${v.toFixed(1)}×`} />
                    <Field label="Icon style"><Select value={appearance.iconStyle} onChange={(e) => updatePrefs('appearance', { iconStyle: e.target.value as typeof appearance.iconStyle })}><option value="rounded">Rounded</option><option value="sharp">Sharp</option><option value="duotone">Duotone badges</option></Select></Field>
                    <Field label="Card shadow"><Select value={appearance.shadow} onChange={(e) => updatePrefs('appearance', { shadow: e.target.value as typeof appearance.shadow })}><option value="none">None</option><option value="soft">Soft</option><option value="lift">Lifted</option></Select></Field>
                    <Slider label="Card transparency" value={appearance.transparency} min={0} max={40} step={1} onChange={(v) => updatePrefs('appearance', { transparency: v })} format={(v) => `${v}%`} />
                    <Slider label="Backdrop blur" value={appearance.blur} min={0} max={24} step={1} onChange={(v) => updatePrefs('appearance', { blur: v })} format={(v) => `${v}px`} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Toggle checked={appearance.highContrast} onChange={(v) => updatePrefs('appearance', { highContrast: v })} label="High-contrast mode" description="Stronger borders and text." />
                    <Toggle checked={appearance.reducedMotion} onChange={(v) => updatePrefs('appearance', { reducedMotion: v })} label="Reduced motion" description="Stops transitions and celebrations." />
                  </div>

                  <div className="mt-4 rounded-xl border p-4" style={{ borderColor: 'var(--border)', background: `linear-gradient(135deg, color-mix(in srgb, ${themeOptions.primary} 10%, ${themeOptions.surface}), ${themeOptions.surface})` }}>
                    <p className="text-[0.6rem] font-bold uppercase tracking-wider" style={{ color: themeOptions.muted }}>Live preview · {themeEditor} mode</p>
                    <p className="mt-1 text-lg font-semibold" style={{ fontFamily: appearance.fontDisplay, color: themeOptions.text }}>A clearer way to study.</p>
                    <p className="mt-0.5 text-[0.7rem]" style={{ color: themeOptions.muted }}>Cards, type and controls update instantly.</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="rounded-lg px-2.5 py-1 text-[0.65rem] font-semibold" style={{ background: themeOptions.primary, color: themeOptions.primaryContrast }}>Primary</span>
                      <span className="rounded-lg px-2.5 py-1 text-[0.65rem] font-semibold" style={{ background: themeOptions.secondary, color: themeOptions.text }}>Secondary</span>
                      <span className="rounded-full px-2 py-0.5 text-[0.6rem]" style={{ border: `1px solid ${themeOptions.border}`, color: themeOptions.muted }}>bordered chip</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full" style={{ background: `color-mix(in srgb, ${themeOptions.border} 70%, transparent)` }}><div className="h-full w-2/3 rounded-full" style={{ background: themeOptions.primary }} /></div>
                  </div>
                </Card>
              </div>

              <Card className="card-pad">
                <SectionHeader title="Saved custom themes" description="Save the current light/dark pair, duplicate, rename, export or import" icon={<Save size={16} />} action={<div className="flex gap-1.5"><Button size="sm" variant="ghost" onClick={() => setSaveThemeOpen(true)}><Save size={12} /> Save current</Button><Button size="sm" variant="ghost" onClick={downloadThemes}><Download size={12} /> Export</Button><Button size="sm" variant="ghost" onClick={() => themeFileRef.current?.click()}><Upload size={12} /> Import</Button></div>} />
                <input ref={themeFileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { void handleImportThemes(e.target.files?.[0]); e.target.value = '' }} />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {appearance.customThemes.map((theme) => (
                    <div key={theme.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="flex -space-x-1.5">{['light', 'dark'].map((mode) => <span key={mode} className="h-7 w-7 rounded-full border-2" style={{ background: mode === 'light' ? theme.light.primary : theme.dark.primary, borderColor: 'var(--surface)', outline: `1px solid ${mode === 'light' ? theme.light.border : theme.dark.border}` }} />)}</div>
                      <div className="min-w-0 flex-1"><p className="text-xs font-semibold truncate">{theme.name}</p><p className="text-[0.6rem] faint">{new Date(theme.createdAt).toLocaleDateString()}</p></div>
                      <button className="icon-btn !h-7 !w-7" onClick={() => applyCustomTheme(theme.id)} aria-label={`Apply ${theme.name}`}><Check size={12} /></button>
                      <button className="icon-btn !h-7 !w-7" onClick={() => setRenameTheme({ id: theme.id, name: theme.name })} aria-label={`Rename ${theme.name}`}><Pencil size={12} /></button>
                      <button className="icon-btn !h-7 !w-7" onClick={() => updatePrefs('appearance', { customThemes: [...appearance.customThemes, { ...theme, id: `copy_${Date.now()}`, name: `${theme.name} copy`, createdAt: new Date().toISOString() }] })} aria-label={`Duplicate ${theme.name}`}><Copy size={12} /></button>
                      <button className="icon-btn !h-7 !w-7" onClick={() => deleteCustomTheme(theme.id)} aria-label={`Delete ${theme.name}`}><Trash2 size={12} /></button>
                    </div>
                  ))}
                  {!appearance.customThemes.length ? <p className="text-[0.7rem] faint">No custom themes saved yet. Edit any colour above, then choose “Save current”.</p> : null}
                </div>
              </Card>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[0.68rem] faint">Restore only the appearance category for this profile. Academic data is untouched.</p>
                <div className="flex gap-2"><Button size="sm" variant="ghost" onClick={resetAppearanceKeepThemes}><Palette size={12} /> Reset, keep themes</Button><Button size="sm" variant="danger" onClick={() => setConfirm({ title: 'Reset appearance?', description: 'Colours, fonts, effects, background and accessibility appearance settings return to this profile’s defaults. Saved custom themes are kept.', action: resetAppearanceKeepThemes })}><RotateCcw size={12} /> Reset appearance</Button></div>
              </div>
            </>
          ) : null}

          {section === 'dashboard' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Navigation & home" description="Choose how this profile moves around" icon={<LayoutDashboard size={16} />} />
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Navigation style" hint="Top navigation places primary links under the header on desktop.">
                    <Select value={prefs.dashboard.navStyle} onChange={(e) => updatePrefs('dashboard', { navStyle: e.target.value as 'sidebar' | 'topbar' })}><option value="sidebar">Sidebar</option><option value="topbar">Top navigation</option></Select>
                  </Field>
                  <Field label="Default homepage">
                    <Select value={prefs.dashboard.defaultPage} onChange={(e) => updatePrefs('dashboard', { defaultPage: e.target.value })}>
                      <option value="/">Home / dashboard</option>
                      {activeProfile.role === 'student' ? <>
                        <option value="/subjects">Subjects</option><option value="/work">My Work</option><option value="/learn">My Learning</option><option value="/assistant">AI assistant</option><option value="/progress">Progress</option><option value="/focus">Focus Mode</option>{features.leaderboard.on ? <option value="/leaderboard">Leaderboard</option> : null}
                      </> : activeProfile.role === 'teacher' ? <>
                        <option value="/classroom">Classrooms</option><option value="/assignments">Assignments</option><option value="/analytics">Class analytics</option><option value="/announcements">Announcements</option>
                      </> : <>
                        <option value="/children">Children</option><option value="/reports">Progress reports</option>
                      </>}
                    </Select>
                  </Field>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Toggle checked={prefs.dashboard.dense} onChange={(v) => updatePrefs('dashboard', { dense: v })} label="Compact dashboard density" description="Tighter gutters and more information on screen." />
                  <Toggle checked={prefs.dashboard.showConfetti} onChange={(v) => updatePrefs('dashboard', { showConfetti: v })} label="Celebration bursts" description="Confetti on achievement unlocks when animations are enabled." />
                  {isStudent ? <Toggle checked={!prefs.dashboard.startHereDismissed} onChange={(v) => updatePrefs('dashboard', { startHereDismissed: !v })} label="“Start here” card" description="Show the three setup steps at the top of your dashboard. Demo accounts only see it while a step is missing." /> : null}
                </div>
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Dashboard widgets" description="Also available via Customise on the dashboard. Reorder, resize, hide or restore." icon={<Grid3x3 size={16} />} action={<Button size="sm" variant="ghost" onClick={() => setConfirm({ title: 'Reset dashboard layout?', description: 'Widget order, sizes and visibility return to this role/grade default. Your data is not affected.', action: () => resetCategory('dashboard') })}><RotateCcw size={12} /> Reset layout</Button>} />
                <div className="mt-3 space-y-2">
                  {prefs.dashboard.widgets.map((widget, i) => (
                    <div key={widget.id} className="flex items-center gap-2 rounded-lg border p-2.5" style={{ borderColor: 'var(--border)', opacity: widget.hidden ? 0.55 : 1 }}>
                      <GripIcon />
                      <div className="min-w-0 flex-1"><p className="text-xs font-medium">{WIDGET_LABELS[widget.id] ?? widget.id}</p><p className="text-[0.58rem] faint capitalize">{widget.size === 'wide' ? 'Full width' : widget.size === 'md' ? 'Half width' : 'Third width'} · {widget.hidden ? 'hidden' : 'visible'}</p></div>
                      <div className="flex gap-0.5">
                        <button className="icon-btn !h-6 !w-6" onClick={() => moveWidget(i, -1)} aria-label={`Move ${WIDGET_LABELS[widget.id] ?? widget.id} up`}><ArrowUp size={11} /></button>
                        <button className="icon-btn !h-6 !w-6" onClick={() => moveWidget(i, 1)} aria-label={`Move ${WIDGET_LABELS[widget.id] ?? widget.id} down`}><ArrowDown size={11} /></button>
                      </div>
                      <Select value={widget.size} onChange={(e) => updateWidget(i, { size: e.target.value as WidgetPref['size'] })} className="!w-auto !py-1 !text-[0.68rem]"><option value="sm">Small</option><option value="md">Medium</option><option value="wide">Wide</option></Select>
                      <button className="icon-btn !h-6 !w-6" onClick={() => updateWidget(i, { hidden: !widget.hidden })} aria-label={widget.hidden ? 'Show widget' : 'Hide widget'}>{widget.hidden ? <Eye size={11} /> : <EyeOff size={11} />}</button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {defaultWidgetPrefs.filter((w) => !prefs.dashboard.widgets.some((x) => x.id === w.id)).map((w) => <button key={w.id} className="chip" onClick={() => toggleWidget(w.id)}><Plus size={10} /> {WIDGET_LABELS[w.id] ?? w.id}</button>)}
                </div>
                <p className="mt-2 text-[0.64rem] faint">Drag-and-drop on the dashboard and these controls change the same saved layout.</p>
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Navigation order" description="Reorder the links for this profile. Sidebar and top navigation share the order." icon={<LayoutDashboard size={16} />} />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[...navOrder].map((path) => ({ path })).map(({ path }, i) => {
                    const item = navItems.find((entry) => entry.to === path)
                    if (!item) return null
                    return (
                      <div key={path} className="flex items-center gap-2 rounded-lg border p-2" style={{ borderColor: 'var(--border)' }}>
                        <item.icon size={13} style={{ color: 'var(--primary)' }} />
                        <span className="text-xs flex-1">{item.label}</span>
                        <button className="icon-btn !h-6 !w-6" onClick={() => moveNav(path, -1)} disabled={i === 0} aria-label={`Move ${item.label} up`}><ArrowUp size={10} /></button>
                        <button className="icon-btn !h-6 !w-6" onClick={() => moveNav(path, 1)} disabled={i === navOrder.length - 1} aria-label={`Move ${item.label} down`}><ArrowDown size={10} /></button>
                      </div>
                    )
                  })}
                </div>
                <p className="mt-2 text-[0.64rem] faint">Routes that do not apply to this role are omitted automatically. Resetting the dashboard also resets navigation order.</p>
              </Card>
            </>
          ) : null}

          {section === 'study' ? (
            <>
              {isStudent ? <>
              <Card className="card-pad">
                <SectionHeader title="Daily rhythm" description="The plan fits inside the time you actually have" icon={<Clock3 size={16} />} />
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Daily goal measured in" hint="What counts toward today’s goal on your dashboard." className="sm:col-span-2">
                    <Select value={study.dailyGoalMetric} onChange={(e) => updatePrefs('study', { dailyGoalMetric: e.target.value as typeof study.dailyGoalMetric })}>
                      <option value="minutes">Study time</option>
                      <option value="coins">Coins earned</option>
                      <option value="quizzes">Quizzes completed</option>
                    </Select>
                  </Field>
                  {study.dailyGoalMetric === 'minutes' ? (
                    <Slider label="Daily study goal" value={study.dailyGoalMinutes} min={10} max={240} step={5} onChange={(v) => updatePrefs('study', { dailyGoalMinutes: v })} format={(v) => minutesLabel(v)} />
                  ) : (
                    <>
                      {study.dailyGoalMetric === 'coins' ? (
                        <Slider label="Daily coin goal" value={study.dailyGoalCoins} min={10} max={500} step={10} onChange={(v) => updatePrefs('study', { dailyGoalCoins: v })} format={(v) => `${v} coins`} />
                      ) : (
                        <Slider label="Daily quiz goal" value={study.dailyGoalQuizzes} min={1} max={10} step={1} onChange={(v) => updatePrefs('study', { dailyGoalQuizzes: v })} format={(v) => `${v} ${v === 1 ? 'quiz' : 'quizzes'}`} />
                      )}
                      <Slider label="Study plan window" value={study.dailyGoalMinutes} min={10} max={240} step={5} onChange={(v) => updatePrefs('study', { dailyGoalMinutes: v })} format={(v) => minutesLabel(v)} />
                    </>
                  )}
                  <Slider label="Focus session length" value={study.focusMinutes} min={5} max={90} step={5} onChange={(v) => updatePrefs('study', { focusMinutes: v })} format={(v) => `${v} min`} />
                  <Slider label="Break length" value={study.breakMinutes} min={3} max={30} step={1} onChange={(v) => updatePrefs('study', { breakMinutes: v })} format={(v) => `${v} min`} />
                  <Field label="Pacing" hint="Adjusts how aggressively the priority engine schedules revision and stretch blocks."><Select value={study.subjectDifficulty} onChange={(e) => updatePrefs('study', { subjectDifficulty: e.target.value as typeof study.subjectDifficulty })}><option value="gentle">Gentle · fewer, shorter blocks</option><option value="balanced">Balanced</option><option value="challenging">Challenging · more stretch</option></Select></Field>
                </div>
                <div className="mt-4">
                  <p className="field-label">Available minutes by day</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {Object.entries(study.availableMinutes).map(([day, mins]) => (
                      <label key={day} className="flex items-center gap-2 rounded-lg border p-2 text-xs capitalize" style={{ borderColor: 'var(--border)' }}>
                        <span className="w-7 font-semibold">{day}</span>
                        <input type="number" min={0} max={600} step={5} value={mins} onChange={(e) => updatePrefs('study', { availableMinutes: { ...study.availableMinutes, [day]: Math.max(0, Number(e.target.value)) } })} className="input !w-full !px-1.5 !py-1 text-center" aria-label={`${day} available minutes`} />
                      </label>
                    ))}
                  </div>
                </div>
                <Field label="Preferred study days" className="mt-4">
                  <div className="flex gap-1.5">{['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => <button key={d} className="chip" data-active={study.preferredDays.includes(d)} onClick={() => updatePrefs('study', { preferredDays: study.preferredDays.includes(d) ? study.preferredDays.filter((x) => x !== d) : [...study.preferredDays, d] })}>{d}</button>)}</div>
                </Field>
                <Field label="Preferred subjects" className="mt-4" hint="Preferred subjects get a small priority boost, never enough to hide urgent deadlines.">
                  <div className="flex flex-wrap gap-1.5">{activeStudent.subjects.map((s) => <button key={s.id} className="chip" data-active={study.preferredSubjects.includes(s.id)} onClick={() => updatePrefs('study', { preferredSubjects: study.preferredSubjects.includes(s.id) ? study.preferredSubjects.filter((x) => x !== s.id) : [...study.preferredSubjects, s.id] })}>{s.name}</button>)}</div>
                </Field>
                <Field label="Learning preferences" className="mt-4" hint="Used to frame revision blocks and study suggestions.">
                  <div className="flex flex-wrap gap-1.5">{['practice', 'visual', 'reading', 'audio', 'play', 'group'].map((s) => <button key={s} className="chip capitalize" data-active={study.learningStyles.includes(s)} onClick={() => updatePrefs('study', { learningStyles: study.learningStyles.includes(s) ? study.learningStyles.filter((x) => x !== s) : [...study.learningStyles, s] })}>{s}</button>)}</div>
                </Field>
                <Field label="Topics I find tricky right now" className="mt-4" hint="A manual starting point. Actual quiz evidence always takes precedence for mastery.">
                  <div className="max-h-44 overflow-y-auto rounded-xl border p-2.5" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex flex-wrap gap-1.5">
                      {activeStudent.subjects.flatMap((s) => s.chapters.flatMap((c) => c.topics.map((t) => ({ ...t, subject: s.name })))).map((t) => <button key={t.key} className="chip" data-active={study.weakTopicKeys.includes(t.key)} onClick={() => updatePrefs('study', { weakTopicKeys: study.weakTopicKeys.includes(t.key) ? study.weakTopicKeys.filter((x) => x !== t.key) : [...study.weakTopicKeys, t.key] })}>{t.subject} · {t.name}</button>)}
                    </div>
                  </div>
                </Field>
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Quiz preferences" description="Used as defaults when you build personal practice" icon={<BrainCircuit size={16} />} />
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Default quiz difficulty"><Select value={study.quizDifficulty} onChange={(e) => updatePrefs('study', { quizDifficulty: e.target.value as typeof study.quizDifficulty })}><option value="easy">Easy</option><option value="standard">Standard</option><option value="hard">Hard</option></Select></Field>
                  <Field label="Questions per quiz"><Select value={study.quizQuestions} onChange={(e) => updatePrefs('study', { quizQuestions: Number(e.target.value) })}>{[5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n} questions</option>)}</Select></Field>
                  <Field label="Time limit (seconds)"><Input type="number" min={60} max={1800} value={study.quizTimeLimitSeconds} onChange={(e) => updatePrefs('study', { quizTimeLimitSeconds: Math.max(30, Number(e.target.value)) })} /></Field>
                  <Toggle checked={study.quizTimed} onChange={(v) => updatePrefs('study', { quizTimed: v })} label="Timer on by default" description="You can turn it off per quiz." />
                </div>
              </Card>
              </> : null}

              <Card className="card-pad">
                <SectionHeader title="Grading & formats" description="Affects grade tracker labels and calendar layouts" icon={<Gauge size={16} />} />
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Grading system"><Select value={study.gradingSystem} onChange={(e) => updatePrefs('study', { gradingSystem: e.target.value as StudyPrefs['gradingSystem'] })}><option value="percentage">Percentages</option><option value="letter">Letter grades (A–E)</option></Select></Field>
                  <Field label="Date format"><Select value={study.dateFormat} onChange={(e) => updatePrefs('study', { dateFormat: e.target.value as StudyPrefs['dateFormat'] })}>{dateOptions.map((d) => <option key={d} value={d}>{d}</option>)}</Select></Field>
                  <Field label="Time format"><Select value={study.timeFormat} onChange={(e) => updatePrefs('study', { timeFormat: e.target.value as StudyPrefs['timeFormat'] })}><option value="24h">24-hour (18:00)</option><option value="12h">12-hour (6:00 pm)</option></Select></Field>
                  <Field label="First day of week"><Select value={study.weekStart} onChange={(e) => updatePrefs('study', { weekStart: e.target.value as StudyPrefs['weekStart'] })}><option value="monday">Monday</option><option value="sunday">Sunday</option></Select></Field>
                  <Field label="Language" hint="This build ships with the English interface only. No unsupported translations are claimed."><Select value={study.language} onChange={(e) => updatePrefs('study', { language: e.target.value as StudyPrefs['language'] })}><option value="English">English</option></Select></Field>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(['A', 'B', 'C', 'D'] as const).map((letter) => <Field key={letter} label={`${letter} boundary (%)`}><Input type="number" min={0} max={100} value={study.boundaries[letter]} onChange={(e) => updatePrefs('study', { boundaries: { ...study.boundaries, [letter]: Math.max(0, Math.min(100, Number(e.target.value))) } })} /></Field>)}
                </div>
                {activeProfile.role === 'student' ? <div className="mt-4"><Field label="Grade level"><Select value={activeProfile.gradeLevel ?? 8} onChange={(e) => setGradeLevel(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => i + 1).map((g) => <option key={g} value={g}>Grade {g}</option>)}</Select></Field></div> : null}
              </Card>

              {isStudent
                ? <ResetRow label="Reset all study preferences?" description="Goals, hours, quiz defaults, grading and learning preferences for this profile return to defaults." onReset={() => resetCategory('study')} />
                : <ResetRow label="Reset language & formats?" description="Grading system, date and time formats, week start and language return to defaults." onReset={() => resetCategory('study')} />}
            </>
          ) : null}

          {section === 'ai' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Explanation style" description="Applied by the offline study engine and passed to live AI" icon={<BrainCircuit size={16} />} />
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <Field label="Explanation level"><Select value={prefs.ai.explanationLevel} onChange={(e) => updatePrefs('ai', { explanationLevel: e.target.value as typeof prefs.ai.explanationLevel })}><option value="simpler">Simpler than my grade</option><option value="grade">At my grade</option><option value="advanced">Advanced</option></Select></Field>
                  <Field label="Detail"><Select value={prefs.ai.detail} onChange={(e) => updatePrefs('ai', { detail: e.target.value as typeof prefs.ai.detail })}><option value="short">Short</option><option value="medium">Medium</option><option value="detailed">Detailed</option></Select></Field>
                  <Field label="Tone"><Select value={prefs.ai.tone} onChange={(e) => updatePrefs('ai', { tone: e.target.value as typeof prefs.ai.tone })}><option value="friendly">Friendly</option><option value="professional">Professional</option><option value="encouraging">Encouraging</option></Select></Field>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Toggle checked={prefs.ai.autoPlan} onChange={(v) => updatePrefs('ai', { autoPlan: v })} label="Automatic study planning" description="Builds a daily plan from deadlines and available time." />
                  <Toggle checked={prefs.ai.adaptive} onChange={(v) => updatePrefs('ai', { adaptive: v })} label="Adaptive learning" description="Uses weak-topic evidence to choose revision and quiz content." />
                  <Toggle checked={prefs.ai.weakFirst} onChange={(v) => updatePrefs('ai', { weakFirst: v })} label="Prioritise weak topics" description="Weight low-mastery topics more heavily in recommendations." />
                  <Field label="Recommendation frequency"><Select value={prefs.ai.recommendationFrequency} onChange={(e) => updatePrefs('ai', { recommendationFrequency: e.target.value as typeof prefs.ai.recommendationFrequency })}><option value="low">Low · two suggestions</option><option value="balanced">Balanced</option><option value="high">High · more suggestions</option></Select></Field>
                </div>
                <Field label="Preferred question types" className="mt-4" hint="Applied when generating quizzes from the assistant and learning studio.">
                  <div className="flex flex-wrap gap-1.5">{([['mcq', 'Multiple choice'], ['truefalse', 'True/false'], ['multi', 'Multiple answer'], ['short', 'Short answer'], ['math', 'Maths']] as const).map(([id, label]) => <button key={id} className="chip" data-active={prefs.ai.questionTypes.includes(id)} onClick={() => updatePrefs('ai', { questionTypes: prefs.ai.questionTypes.includes(id) ? (prefs.ai.questionTypes.length > 1 ? prefs.ai.questionTypes.filter((x) => x !== id) : prefs.ai.questionTypes) : [...prefs.ai.questionTypes, id] })}>{label}</button>)}</div>
                </Field>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Honest AI disclosure" description="This setting page cannot make an AI more capable than it is" icon={<Info size={16} />} />
                <p className="mt-2 text-[0.72rem] muted leading-relaxed">The offline engine is deterministic and rule-based. It uses verified question templates, your stored quiz evidence and spaced repetition. When a secure server AI is configured, the assistant labels replies as live. It always displays that AI can make mistakes. Generated study content is reviewed by you before entering practice.</p>
                <div className="mt-3 flex gap-1.5"><span className="badge">No API keys in frontend</span><span className="badge">No fake AI responses</span><span className="badge">Human review</span></div>
              </Card>
              <ResetRow label="Reset AI preferences?" description="Explanation style, planning and adaptive settings return to defaults." onReset={() => resetCategory('ai')} />
            </>
          ) : null}

          {section === 'notifications' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Master controls" description="In-app reminders; desktop pop-ups only while the page is open" icon={<Bell size={16} />} />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Toggle checked={prefs.notifications.enabled} onChange={(v) => updatePrefs('notifications', { enabled: v })} label="Enable notifications" description="All reminder generation uses this master switch." />
                  <Toggle checked={prefs.notifications.dnd} onChange={(v) => updatePrefs('notifications', { dnd: v })} label="Do Not Disturb" description="No sound or desktop pop-ups; notifications still collect in-app." />
                  <Toggle checked={prefs.notifications.sound} onChange={(v) => updatePrefs('notifications', { sound: v })} label="Sound" description="Soft locally generated chime." />
                  <Toggle checked={prefs.notifications.effects !== false} onChange={(v) => { updatePrefs('notifications', { effects: v }); if (v) playEffect('correct', prefs.notifications.volume) }} label="Sound effects" description="Short sounds for right and wrong answers, finished tasks and quizzes, focus sessions, badges and purchases." />
                  <Toggle checked={prefs.notifications.effects !== false && prefs.notifications.clicks !== false} disabled={prefs.notifications.effects === false} onChange={(v) => updatePrefs('notifications', { clicks: v })} label="Click sounds" description="A soft tick when you press any button. Needs Sound effects on." />
                  <div><div className="flex items-center justify-between text-xs mb-1"><span className="font-medium flex items-center gap-1"><Volume2 size={12} /> Volume</span><span className="faint">{Math.round(prefs.notifications.volume * 100)}%</span></div><Slider value={prefs.notifications.volume} min={0} max={1} step={0.05} onChange={(v) => { updatePrefs('notifications', { volume: v }); notificationSound(v) }} /></div>
                </div>
                <div className="mt-4 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="text-xs font-medium">Quiet hours</p><p className="text-[0.65rem] faint">Reminders are held during this window.</p></div>
                    <Toggle checked={prefs.notifications.quietHours.enabled} onChange={(v) => updatePrefs('notifications', { quietHours: { ...prefs.notifications.quietHours, enabled: v } })} label="" />
                  </div>
                  {prefs.notifications.quietHours.enabled ? (
                    <div className="mt-2 flex items-center gap-2 text-xs"><input type="time" className="input !w-auto" value={prefs.notifications.quietHours.start} onChange={(e) => updatePrefs('notifications', { quietHours: { ...prefs.notifications.quietHours, start: e.target.value } })} aria-label="Quiet hours start" /><span className="faint">to</span><input type="time" className="input !w-auto" value={prefs.notifications.quietHours.end} onChange={(e) => updatePrefs('notifications', { quietHours: { ...prefs.notifications.quietHours, end: e.target.value } })} aria-label="Quiet hours end" /></div>
                  ) : null}
                </div>
                <div className="mt-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="text-xs font-medium">Browser desktop notifications</p><p className="text-[0.65rem] faint">Permission status: {desktopPermission}. Only works while the page is open.</p></div>
                    <Toggle checked={prefs.notifications.desktop} onChange={(v) => { if (v) void requestDesktop(); else updatePrefs('notifications', { desktop: false }) }} label="" />
                  </div>
                </div>
              </Card>

              {isStudent ? <Card className="card-pad">
                <SectionHeader title="Reminder categories" description="Choose multiple default offsets. New tasks inherit these; existing tasks keep their own reminders." icon={<Bell size={16} />} />
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {(Object.keys(CATEGORY_LABELS) as NotificationCategory[]).map((category) => {
                    const rule = categoryRule(category)
                    const meta = CATEGORY_LABELS[category]
                    return (
                      <div key={category} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                        <Toggle checked={rule.enabled} onChange={(v) => updatePrefs('notifications', { categories: { ...prefs.notifications.categories, [category]: { ...rule, enabled: v } } })} label={meta.label} description={meta.hint} />
                        {rule.enabled ? (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {REMINDER_OFFSETS.map((o) => <button key={o.minutes} className="chip" data-active={rule.offsets.includes(o.minutes)} onClick={() => toggleCategoryOffset(category, o.minutes)} style={{ fontSize: '0.62rem', padding: '0.2rem 0.45rem' }}>{o.label.replace(' before', '')}</button>)}
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </Card> : (
                <p className="text-[0.68rem] faint">Homework, test and revision reminders belong to student accounts. {activeProfile.role === 'teacher' ? 'Choose whether new assignments notify students in Teacher settings.' : 'Choose what family reports include in Parent controls.'}</p>
              )}

              <div className="rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
                <strong style={{ color: 'var(--text-muted)' }}>Background reminders require extra infrastructure.</strong> StudyPilot schedules reminders in the browser and fires them while the page is open. Notifications after the browser is completely closed need a service worker plus a push service (or native app). This hackathon build does not claim that capability.
              </div>
              <ResetRow label="Reset notification preferences?" description="All categories, quiet hours, sounds and desktop permission preferences return to defaults. Browser permission itself is controlled by the browser." onReset={() => resetCategory('notifications')} />
            </>
          ) : null}

          {section === 'popquiz' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Pop quiz quick settings" description="Full scheduling controls live on the dedicated page" icon={<Zap size={16} />} action={<Link to="/pop-quiz-settings" className="btn btn-secondary btn-sm">Open full settings</Link>} />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Toggle checked={prefs.popQuiz.enabled} onChange={(v) => updatePrefs('popQuiz', { enabled: v })} label="Enable pop quizzes" description="Short retrieval prompts only when appropriate." />
                  <Toggle checked={prefs.popQuiz.weakPriority} onChange={(v) => updatePrefs('popQuiz', { weakPriority: v })} label="Weak-topic prioritisation" />
                  <Field label="Frequency"><Select value={prefs.popQuiz.mode === 'scheduled' ? prefs.popQuiz.frequencyMinutes : -1} onChange={(e) => { if (e.target.value === '-1') { updatePrefs('popQuiz', { mode: 'random' }) } else { updatePrefs('popQuiz', { mode: 'scheduled', frequencyMinutes: Number(e.target.value) }) } }}><option value={-1}>Random intervals</option><option value={30}>Every 30 minutes</option><option value={60}>Every hour</option><option value={120}>Every 2 hours</option><option value={1440}>Once a day</option></Select></Field>
                  <Field label="Questions"><Select value={prefs.popQuiz.questionCount} onChange={(e) => updatePrefs('popQuiz', { questionCount: Number(e.target.value) })}>{[3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => window.dispatchEvent(new CustomEvent('sp:popquiz-preview'))}><Sparkles size={12} /> Preview a pop quiz</Button><span className="badge self-center">Today: {activeStudent.popQuiz.shownToday}/{prefs.popQuiz.maxPerDay}</span></div>
              </Card>
              <ResetRow label="Reset pop quiz preferences?" description="Scheduling, limits, allowed hours, question types and preview settings return to grade-appropriate defaults." onReset={() => resetCategory('popQuiz')} />
            </>
          ) : null}

          {section === 'privacy' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Public demonstration profile" description="Only public-safe data can be shared. Private grades, notes, mistakes and history never are." icon={<ShieldCheck size={16} />} />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Toggle checked={prefs.privacy.communityOptIn} onChange={(v) => updatePrefs('privacy', { communityOptIn: v })} label="Community participation" description="Show a demo profile card to other fictional profiles." />
                  <Toggle checked={prefs.privacy.leaderboardOptIn} onChange={(v) => updatePrefs('privacy', { leaderboardOptIn: v })} label="Leaderboard participation" description="Include this profile in monthly rankings." />
                  <Toggle checked={prefs.privacy.profileVisible} onChange={(v) => updatePrefs('privacy', { profileVisible: v })} label="Profile visible" description="Hide your card without leaving the community." />
                  <Toggle checked={prefs.privacy.anonymous} onChange={(v) => updatePrefs('privacy', { anonymous: v })} label="Anonymous display name" description="Public surfaces show “Anonymous Learner”." />
                  <Toggle checked={prefs.privacy.hideStats} onChange={(v) => updatePrefs('privacy', { hideStats: v })} label="Hide quiz statistics" description="Hides quiz counts and accuracy from public views." />
                  <Toggle checked={prefs.privacy.hideXp} onChange={(v) => updatePrefs('privacy', { hideXp: v })} label="Hide XP" />
                  <Toggle checked={prefs.privacy.hideStreak} onChange={(v) => updatePrefs('privacy', { hideStreak: v })} label="Hide study streak" />
                  <Toggle checked={prefs.privacy.hideAchievements} onChange={(v) => updatePrefs('privacy', { hideAchievements: v })} label="Hide achievements" />
                </div>
                <div className="mt-4 rounded-lg p-2.5 text-[0.65rem] faint" style={{ background: 'var(--primary-faint)' }}>Community is optional. Leaderboards exclude opt-outs entirely. All demonstration profiles are fictional; there is no messaging or contact sharing.</div>
              </Card>
              <ResetRow label="Reset privacy preferences?" description="Community, leaderboard, anonymity and visibility return to defaults for this profile." onReset={() => resetCategory('privacy')} />
            </>
          ) : null}

          {section === 'focus' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Focus defaults" description="Also editable from the Focus Mode studio" icon={<Timer size={16} />} />
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Slider label="Focus duration" value={study.focusMinutes} min={5} max={90} step={5} onChange={(v) => updatePrefs('study', { focusMinutes: v })} format={(v) => `${v} min`} />
                  <Slider label="Break duration" value={study.breakMinutes} min={3} max={30} step={1} onChange={(v) => updatePrefs('study', { breakMinutes: v })} format={(v) => `${v} min`} />
                  <Field label="Timer background"><Select value={study.focusTheme} onChange={(e) => updatePrefs('study', { focusTheme: e.target.value as StudyPrefs['focusTheme'] })}><option value="calm">Calm dusk</option><option value="paper">Warm paper</option><option value="midnight">Midnight</option><option value="forest">Forest air</option></Select></Field>
                  <Field label="Ambient sound"><Select value={study.ambientSound} onChange={(e) => updatePrefs('study', { ambientSound: e.target.value as StudyPrefs['ambientSound'] })}><option value="none">None</option><option value="rain">Rain (generated)</option><option value="ocean">Ocean (generated)</option><option value="forest">Forest (generated)</option><option value="white">White noise</option></Select></Field>
                  <Field label="Timer accent"><div className="flex items-center gap-2"><input type="color" value={study.focusAccent} onChange={(e) => updatePrefs('study', { focusAccent: e.target.value })} className="h-8 w-12 rounded border" style={{ borderColor: 'var(--border)' }} /><span className="text-[0.7rem] faint">{study.focusAccent}</span></div></Field>
                  <Slider label="Ambient volume" value={study.ambientVolume} min={0} max={1} step={0.05} onChange={(v) => updatePrefs('study', { ambientVolume: v })} format={(v) => `${Math.round(v * 100)}%`} />
                </div>
                <Link to="/focus" className="btn btn-secondary btn-sm mt-4"><Timer size={12} /> Open Focus Mode</Link>
              </Card>
              <ResetRow label="Reset focus preferences?" description="Durations, atmosphere and ambient defaults return to grade-appropriate values. Other study preferences are not changed." onReset={resetFocusPrefs} />
            </>
          ) : null}

          {section === 'gamification' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Rewards and focus" description={`Switch off the parts that pull attention away from studying. They leave the sidebar when off. Nothing is deleted.${(activeProfile.gradeLevel ?? 0) >= FOCUS_DEFAULT_GRADE ? ' Grade 8 and above start with these off.' : ''}`} icon={<Target size={16} />} />
                <div className="mt-4 space-y-3">
                  {FEATURE_KEYS.map((key) => (
                    <Toggle
                      key={key}
                      checked={features[key].on}
                      disabled={features[key].blockedByParent}
                      onChange={(v) => updatePrefs('gamification', { [key]: v })}
                      label={FEATURE_INFO[key].label}
                      description={features[key].blockedByParent ? 'Turned off by your parent. Ask them if you want it back.' : FEATURE_INFO[key].description}
                    />
                  ))}
                </div>
              </Card>
              <Card className="card-pad">
                <SectionHeader title="Gamification" description="Optional. Turning it off hides XP, badges and celebrations without touching learning data." icon={<Sparkles size={16} />} />
                <div className="mt-4 space-y-3">
                  <Toggle checked={prefs.gamification.enabled} onChange={(v) => updatePrefs('gamification', { enabled: v })} label="Enable gamification" description="Achievements, XP levels and challenge widgets." />
                  <Toggle checked={prefs.gamification.animations} onChange={(v) => updatePrefs('gamification', { animations: v })} label="Celebration animations" description="Confetti and achievement bursts." />
                  <Toggle checked={prefs.gamification.challenges} onChange={(v) => updatePrefs('gamification', { challenges: v })} label="Show challenges" description="Daily, weekly and monthly progress goals." />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold numeric">{activeStudent.xp.toLocaleString()}</p><p className="text-[0.6rem] faint">total XP</p></div>
                  <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold numeric">{activeStudent.achievements.length}</p><p className="text-[0.6rem] faint">achievements</p></div>
                  <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold numeric">{activeStudent.sessions.filter((s) => s.mode === 'focus').length}</p><p className="text-[0.6rem] faint">focus sessions</p></div>
                </div>
              </Card>
              <ResetRow label="Reset gamification preferences?" description="Gamification, celebration and challenge visibility return to defaults." onReset={() => resetCategory('gamification')} />
            </>
          ) : null}

          {section === 'data' ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Export & backup" description="Your data lives in this browser. Export regularly." icon={<Download size={16} />} />
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Button variant="secondary" onClick={downloadData}><Database size={14} /> Export all data</Button>
                  <Button variant="ghost" onClick={downloadSettings}><Settings2 size={14} /> Export settings</Button>
                  <Button variant="ghost" onClick={downloadThemes}><Palette size={14} /> Export themes</Button>
                </div>
                <p className="mt-2 text-[0.65rem] faint">Full data export includes every demonstration profile, subject, task, note, quiz, grade, reminder, theme and setting. It is a JSON file you control.</p>
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Import" description="Restore a backup or settings file. Invalid files are rejected with a clear message." icon={<Upload size={16} />} />
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <input ref={dataFileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { void handleImportData(e.target.files?.[0]); e.target.value = '' }} />
                  <input ref={settingsFileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { void handleImportSettings(e.target.files?.[0]); e.target.value = '' }} />
                  <Button variant="ghost" onClick={() => dataFileRef.current?.click()}><FileJson size={14} /> Import all data</Button>
                  <Button variant="ghost" onClick={() => settingsFileRef.current?.click()}><Settings2 size={14} /> Import settings</Button>
                  <Button variant="ghost" onClick={() => themeFileRef.current?.click()}><Palette size={14} /> Import themes</Button>
                </div>
                {importError ? <p className="mt-2 rounded-lg border p-2 text-[0.7rem]" style={{ borderColor: 'color-mix(in srgb, var(--accent) 30%, var(--border))', color: 'var(--accent)' }}>{importError}</p> : null}
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Reset controls" description="Each action is explicit about what it changes" icon={<RotateCcw size={16} />} />
                <div className="mt-3 space-y-2">
                  {(['appearance', 'dashboard', 'study', 'ai', 'notifications', 'popQuiz', 'privacy', 'gamification'] as const).map((cat) => (
                    <div key={cat} className="flex items-center justify-between gap-2 rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                      <span className="text-xs capitalize">{cat === 'popQuiz' ? 'Pop quizzes' : cat}</span>
                      <Button size="sm" variant="ghost" onClick={() => setConfirm({ title: `Reset ${cat}?`, description: `Only the ${cat} preferences for this profile return to defaults. No academic data is removed.`, action: () => resetCategory(cat) })}>Reset</Button>
                    </div>
                  ))}
                  <hr className="divider my-3" />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button variant="ghost" onClick={() => setConfirm({ title: 'Restore all default settings?', description: 'All preferences for this profile return to defaults: appearance, dashboard, study, AI, notifications, pop quizzes, privacy and gamification. Academic data and exports are untouched.', action: resetAllSettings })}><RotateCcw size={13} /> Restore default settings</Button>
                    <Button variant="ghost" onClick={() => setConfirm({ title: 'Clear this profile’s study history?', description: 'Quiz attempts, study sessions, mastery evidence, seen-question history and XP for this profile are deleted. Tasks, notes, flashcards and grades are kept.', action: clearStudyHistory })}><Trash2 size={13} /> Clear study history</Button>
                    <Button variant="ghost" onClick={() => setConfirm({ title: 'Reset all demonstration data?', description: 'Every profile, task, quiz, grade, theme, reminder and community profile returns to the original fictional sample data. Export first if you want a copy.', action: resetDemoData })}><Database size={13} /> Reset demonstration data</Button>
                    <Button variant="ghost" onClick={() => setConfirm({ title: 'Restart onboarding?', description: 'The onboarding flow reopens. Existing profiles and saved data remain available afterwards.', action: restartOnboarding })}><Sparkles size={13} /> Restart onboarding</Button>
                  </div>
                </div>
              </Card>

              <div className="rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
                <strong style={{ color: 'var(--text-muted)' }}>Storage honesty:</strong>{' '}
                {cloudStatus.mode === 'off'
                  ? 'data is saved in this browser’s localStorage. It is not synced across devices and can be cleared by browser controls. Import/export is the supported way to move data.'
                  : <>a copy is always saved in this browser, and live shared data goes through Supabase (space “{CLOUD_SPACE}”). {cloudStatusText(cloudStatus).long} Everyone signed in to this space can see its fictional demo data.</>}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <Modal open={saveThemeOpen} onClose={() => setSaveThemeOpen(false)} title="Save custom theme" description="Saves the current light and dark colour pair for this profile." footer={<><Button variant="ghost" onClick={() => setSaveThemeOpen(false)}>Cancel</Button><Button onClick={() => { saveCustomTheme(themeName.trim() || 'My theme'); setSaveThemeOpen(false) }}>Save theme</Button></>}>
        <Field label="Theme name"><Input value={themeName} onChange={(e) => setThemeName(e.target.value)} autoFocus /></Field>
      </Modal>

      <Modal open={Boolean(renameTheme)} onClose={() => setRenameTheme(null)} title="Rename theme" footer={<><Button variant="ghost" onClick={() => setRenameTheme(null)}>Cancel</Button><Button onClick={() => { if (renameTheme) updatePrefs('appearance', { customThemes: appearance.customThemes.map((t) => t.id === renameTheme.id ? { ...t, name: renameTheme.name } : t) }); setRenameTheme(null) }}>Rename</Button></>}>
        {renameTheme ? <Field label="Theme name"><Input value={renameTheme.name} onChange={(e) => setRenameTheme({ ...renameTheme, name: e.target.value })} /></Field> : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => { confirm?.action() }}
        title={confirm?.title ?? ''}
        description={confirm?.description ?? ''}
        confirmLabel="Confirm"
        danger
      />
    </div>
  )
}

function GradientField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    setDraft(value)
    setInvalid(false)
  }, [value])

  const commit = (candidate: string, force = false) => {
    const next = candidate.trim()
    const valid = /gradient\(/i.test(next) && typeof CSS !== 'undefined' && CSS.supports('background-image', next)
    if (!valid) {
      setInvalid(true)
      if (force) { setDraft(value); setInvalid(false) }
      return false
    }
    setDraft(next)
    setInvalid(false)
    onChange(next)
    return true
  }

  return (
    <div className="mt-2">
      <input
        className="input font-mono !text-[0.68rem]"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          setInvalid(false)
          const next = e.target.value.trim()
          if (/gradient\(/i.test(next) && typeof CSS !== 'undefined' && CSS.supports('background-image', next)) commit(next)
        }}
        onBlur={() => commit(draft, true)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(draft, true) } }}
        aria-label="Custom CSS gradient"
        aria-invalid={invalid}
        spellCheck={false}
        style={invalid ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 2px var(--accent-soft)' } : undefined}
        placeholder="linear-gradient(135deg, #1e6f63, #e9a23b)"
      />
      {invalid ? <p className="mt-1 text-[0.62rem]" style={{ color: 'var(--accent)' }}>Use a valid CSS gradient, for example linear-gradient(135deg, #primary, #secondary).</p> : <p className="mt-1 text-[0.62rem] faint">Custom CSS gradients are accepted. Valid changes apply immediately.</p>}
    </div>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    setDraft(value)
    setInvalid(false)
  }, [value])

  const commit = (candidate: string, force = false) => {
    const raw = candidate.trim()
    let normalized = raw
    if (/^#?[0-9a-fA-F]{3}$/.test(raw)) {
      const body = raw.replace('#', '')
      normalized = `#${body.split('').map((c) => c + c).join('')}`
    } else if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
      normalized = raw.startsWith('#') ? raw : `#${raw}`
    } else {
      setInvalid(true)
      if (force) { setDraft(value); setInvalid(false) }
      return false
    }
    setDraft(normalized)
    setInvalid(false)
    onChange(normalized.toLowerCase())
    return true
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b py-1.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
      <span className="text-xs">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setInvalid(false)
            // Apply only once the user has a complete valid hex colour.
            if (/^#?[0-9a-fA-F]{6}$/.test(e.target.value.trim())) commit(e.target.value)
          }}
          onBlur={() => commit(draft, true)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(draft, true) } }}
          className="input !w-[98px] !px-2 !py-1 text-[0.68rem] font-mono"
          style={invalid ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 2px var(--accent-soft)' } : undefined}
          aria-label={`${label} hex value`}
          aria-invalid={invalid}
          spellCheck={false}
        />
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
          onChange={(e) => { setDraft(e.target.value); setInvalid(false); onChange(e.target.value.toLowerCase()) }}
          className="h-7 w-9 rounded border"
          style={{ borderColor: invalid ? 'var(--accent)' : 'var(--border)' }}
          aria-label={`${label} colour picker`}
        />
      </div>
      {invalid ? <span className="sr-only">Enter a valid 3 or 6 digit hex colour, for example #1e6f63.</span> : null}
    </div>
  )
}

function ResetRow({ label, description, onReset }: { label: string; description: string; onReset: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
        <p className="text-[0.68rem] faint">{description}</p>
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)}><RotateCcw size={12} /> {label.replace(/\?$/, '')}</Button>
      </div>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={onReset} title={label} description={description} confirmLabel="Reset category" danger />
    </>
  )
}

function GripIcon() {
  return <span className="grid grid-cols-2 gap-0.5 px-1" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className="h-0.5 w-0.5 rounded-full" style={{ background: 'var(--text-faint)' }} />)}</span>
}

function DeleteAccountCard() {
  const { session, accounts, deleteAccount } = useAuth()
  const { state } = useApp()
  const [open, setOpen] = useState(false)
  const [pin, setPin] = useState('')
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  if (!session) return null
  const onlyOne = state.profiles.length <= 1
  const account = accounts.find((a) => a.profileId === session.profileId)
  const close = () => { setOpen(false); setPin(''); setTyped(''); setError(null) }
  const confirm = (e: React.FormEvent) => {
    e.preventDefault()
    const message = deleteAccount(pin)
    if (message) { setError(message); setPin('') }
  }
  return (
    <Card className="card-pad">
      <SectionHeader title="Delete account" description="Removes this account and its study data from this device" icon={<Trash2 size={16} />} />
      <p className="mt-2 text-[0.7rem] muted leading-relaxed">Deletes @{session.username}, its PIN, any linked Google account, and all of this profile’s subjects, work, notes, quizzes, grades and settings. Other accounts on this device are not touched. This cannot be undone — export a backup in Data management first if you might want it back.</p>
      {account?.demo ? <p className="mt-1 text-[0.65rem] faint">This is a demo account. Settings → Data management → Reset demonstration data brings demo accounts back.</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="danger" size="sm" disabled={onlyOne} onClick={() => setOpen(true)}><Trash2 size={12} /> Delete this account</Button>
        {onlyOne ? <span className="text-[0.65rem] faint">This is the only account on this device. Create another account first.</span> : null}
      </div>
      <Modal open={open} onClose={close} title={`Delete @${session.username}?`} description="This permanently removes the account and its study data from this browser. It cannot be undone." size="sm">
        <form className="space-y-3" onSubmit={confirm}>
          <Field label={`Type ${session.username} to confirm`}><Input value={typed} onChange={(e) => setTyped(e.target.value.trim().toLowerCase())} autoComplete="off" autoFocus /></Field>
          <Field label="Your PIN"><Input type="password" value={pin} onChange={(e) => setPin(e.target.value.slice(0, PIN_MAX_LENGTH))} maxLength={PIN_MAX_LENGTH} autoComplete="current-password" /></Field>
          {error ? <p className="text-xs" style={{ color: 'var(--accent)' }}>{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={typed !== session.username || pin.length < 4}><Trash2 size={13} /> Delete forever</Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}

function EmailLinkCard() {
  const { session, accounts, linkEmail, unlinkEmail } = useAuth()
  const account = accounts.find((a) => a.profileId === session?.profileId)
  const linked = account?.email
  return (
    <Card className="card-pad">
      <SectionHeader title="Email sign-in" description={linked ? `Verified ${linked}` : 'Optional second way to sign in'} icon={<Mail size={16} />} />
      {linked ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="badge badge-primary">Verified email</span>
          <span className="text-[0.7rem] faint">You can use “Email code” on the sign-in screen.</span>
          <Button variant="ghost" size="sm" onClick={unlinkEmail}>Unlink email</Button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="mb-2 text-[0.7rem] faint">Verify an email to sign in with a 6-digit code instead of your username and PIN.</p>
          <EmailCodeForm purpose="link" onVerified={(email) => linkEmail(email)} verifyLabel="Link email" description="We send a 6-digit code to prove you own this inbox. The code expires in 10 minutes." />
        </div>
      )}
      <p className="mt-3 text-[0.62rem] faint">The verified email is stored in this browser&apos;s account list. It is never sent to the AI proxy or included in study-data exports.</p>
    </Card>
  )
}

function ChangePinCard() {
  const { session, changePin, accounts, linkGoogle, unlinkGoogle } = useAuth()
  const googleLinked = accounts.find((a) => a.profileId === session?.profileId)?.googleLinked ?? false
  const [googleError, setGoogleError] = useState<string | null>(null)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const pinValue = (v: string) => v.slice(0, PIN_MAX_LENGTH)
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (next !== confirmPin) return setError('New PINs do not match.')
    const message = changePin(current, next)
    setError(message)
    if (!message) { setCurrent(''); setNext(''); setConfirmPin('') }
  }
  return (
    <Card className="card-pad">
      <SectionHeader title="Sign-in & PIN" description={session ? `Signed in as @${session.username} on this device` : 'Not signed in'} icon={<KeyRound size={16} />} />
      <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={submit}>
        <Field label="Current PIN"><Input type="password" value={current} onChange={(e) => setCurrent(pinValue(e.target.value))} maxLength={PIN_MAX_LENGTH} autoComplete="current-password" /></Field>
        <Field label="New PIN" hint="4–32 characters"><Input type="password" value={next} onChange={(e) => setNext(pinValue(e.target.value))} maxLength={PIN_MAX_LENGTH} autoComplete="new-password" /></Field>
        <Field label="Repeat new PIN"><Input type="password" value={confirmPin} onChange={(e) => setConfirmPin(pinValue(e.target.value))} maxLength={PIN_MAX_LENGTH} autoComplete="new-password" /></Field>
        <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" disabled={!current || !next || !confirmPin}>Change PIN</Button>
          {error ? <span className="text-xs" style={{ color: 'var(--accent)' }}>{error}</span> : null}
        </div>
      </form>
      <p className="mt-3 text-[0.65rem] faint">Use a made-up practice PIN. It is stored only as a scrambled hash in this browser and never leaves the device.</p>

      <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
        <p className="text-sm font-semibold">Google account</p>
        {!GOOGLE_CLIENT_ID ? (
          <p className="mt-1 text-[0.7rem] faint">Google sign-in is not set up on this copy of StudyPilot. Add <code>VITE_GOOGLE_CLIENT_ID</code> to <code>.env.local</code> (see README) to turn it on.</p>
        ) : googleLinked ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="badge badge-primary">Linked</span>
            <span className="text-[0.7rem] faint">You can use “Sign in with Google” on the sign-in screen.</span>
            <Button variant="ghost" size="sm" onClick={unlinkGoogle}>Unlink</Button>
          </div>
        ) : (
          <div className="mt-2 max-w-sm">
            <p className="mb-2 text-[0.7rem] faint">Link a Google account to sign in without typing your PIN.</p>
            <GoogleSignInButton text="continue_with" onCredential={(credential) => setGoogleError(linkGoogle(credential))} />
          </div>
        )}
        {googleError ? <p className="mt-2 text-xs" style={{ color: 'var(--accent)' }}>{googleError}</p> : null}
        <p className="mt-2 text-[0.62rem] faint">Privacy: Google tells StudyPilot an account id. StudyPilot scrambles it, saves only that, and discards the name, email and photo. Nothing is sent to a StudyPilot server.</p>
      </div>

    </Card>
  )
}
