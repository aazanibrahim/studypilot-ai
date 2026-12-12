import type { Role, Stage, ThemeTokens } from '../types'

export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

let counter = 0
export function uid(prefix = 'id'): string {
  counter = (counter + 1) % 100000
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${counter.toString(36)}`
}

export function gradeToStage(grade?: number): Stage {
  if (!grade) return 'adult'
  if (grade <= 3) return 'junior'
  if (grade <= 6) return 'explorer'
  if (grade <= 9) return 'scholar'
  return 'senior'
}

export const STAGE_META: Record<Stage, { label: string; tagline: string; emoji: string }> = {
  junior: { label: 'Little Explorer', tagline: 'Small steps, big stars.', emoji: '🌱' },
  explorer: { label: 'Trailblazer', tagline: 'Curious minds, daily wins.', emoji: '🚀' },
  scholar: { label: 'Scholar', tagline: 'Build momentum that sticks.', emoji: '🧭' },
  senior: { label: 'Strategist', tagline: 'Precision prep for what is next.', emoji: '🎯' },
  adult: { label: 'Guide', tagline: 'See the whole learning picture.', emoji: '🧑‍🏫' },
}

export function stageCopy(stage: Stage): { home: string; study: string; learn: string; progress: string; focus: string } {
  switch (stage) {
    case 'junior':
      return { home: 'My Den', study: 'My Jobs', learn: 'Play & Learn', progress: 'My Stars', focus: 'Quiet Time' }
    case 'explorer':
      return { home: 'Home Base', study: 'My Work', learn: 'Learn Lab', progress: 'My Growth', focus: 'Focus Quest' }
    case 'scholar':
      return { home: 'Dashboard', study: 'My Work', learn: 'My Learning', progress: 'My Progress', focus: 'Focus Mode' }
    default:
      return { home: 'Overview', study: 'Workload', learn: 'Learning', progress: 'Analytics', focus: 'Deep Focus' }
  }
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function average(nums: number[]) {
  if (!nums.length) return 0
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

export function round(n: number, digits = 0) {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function isSameDay(a: Date, b: Date) {
  return dateKey(a) === dateKey(b)
}

export function startOfDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function addDays(d: Date, days: number) {
  const next = new Date(d)
  next.setDate(next.getDate() + days)
  return next
}

export function startOfWeek(d = new Date(), weekStart: 'monday' | 'sunday' = 'monday') {
  const start = startOfDay(d)
  const day = start.getDay()
  const diff = weekStart === 'monday' ? (day === 0 ? -6 : 1 - day) : -day
  return addDays(start, diff)
}

export function daysUntil(iso: string, now = new Date()) {
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86400000)
}

export function hoursUntil(iso: string, now = new Date()) {
  return (new Date(iso).getTime() - now.getTime()) / 3600000
}

export function formatDate(iso: string, format: string = 'DD/MM/YYYY', withTime = false, timeFormat = '24h') {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  let out = format === 'MM/DD/YYYY' ? `${mm}/${dd}/${yyyy}` : format === 'YYYY-MM-DD' ? `${yyyy}-${mm}-${dd}` : `${dd}/${mm}/${yyyy}`
  if (withTime) out += ` · ${formatTime(d, timeFormat)}`
  return out
}

export function formatTime(d: Date, timeFormat = '24h') {
  if (timeFormat === '12h') {
    const h = d.getHours() % 12 || 12
    return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() >= 12 ? 'pm' : 'am'}`
  }
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function relativeDay(iso: string, now = new Date()) {
  const target = new Date(iso)
  const diff = Math.round((startOfDay(target).getTime() - startOfDay(now).getTime()) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff < 0) return `${Math.abs(diff)} days ago`
  if (diff < 7) return `In ${diff} days`
  return target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function relativeTime(iso: string, now = new Date()) {
  const diff = now.getTime() - new Date(iso).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function minutesLabel(minutes: number) {
  if (minutes < 60) return `${Math.round(minutes)} min`
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return m ? `${h}h ${m}m` : `${h}h`
}

export function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function endOfMonthUTC(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0))
}

export function daysLeftInMonth(d = new Date()) {
  return Math.max(0, Math.ceil((endOfMonthUTC(d).getTime() - d.getTime()) / 86400000))
}

export function timeToMinutes(time: string) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + (m || 0)
}

export function withinHours(now: Date, start: string, end: string) {
  const cur = now.getHours() * 60 + now.getMinutes()
  const s = timeToMinutes(start)
  const e = timeToMinutes(end)
  if (s === e) return true
  if (s < e) return cur >= s && cur <= e
  return cur >= s || cur <= e
}

/** Parens-free seeded random, useful for deterministic quiz variants. */
export function mulberry32(seed: number) {
  return function random() {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(input: string) {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function normalizeAnswer(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[’']/g, "'")
    .replace(/[.,!?;]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^£|\$/g, '')
}

export function answersMatch(given: string | string[], answer: string | string[]) {
  if (Array.isArray(answer)) {
    if (!Array.isArray(given)) return false
    const a = [...answer].map(normalizeAnswer).sort()
    const g = [...given].map(normalizeAnswer).sort()
    return a.length === g.length && a.every((v, i) => v === g[i])
  }
  if (Array.isArray(given)) return false
  // Compare written text without punctuation first.
  const g = normalizeAnswer(given)
  const a = normalizeAnswer(answer)
  if (g === a) return true
  // Accept equivalent number formats and simple fractions: 0.50 = 0.5, 3/4 = 0.75.
  const numeric = (value: string): number | null => {
    const clean = value.trim().replace(/[£$,\s]/g, '').replace(',', '.')
    const fraction = clean.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/)
    if (fraction) {
      const denom = Number(fraction[2])
      return denom === 0 ? null : Number(fraction[1]) / denom
    }
    if (/^-?\d+(?:\.\d+)?$/.test(clean)) {
      const n = Number(clean)
      return Number.isFinite(n) ? n : null
    }
    return null
  }
  const gn = numeric(given)
  const an = numeric(answer)
  if (gn !== null && an !== null && Math.abs(gn - an) < 1e-9) return true
  return false
}

export function hexToRgb(hex: string) {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = parseInt(full || '000000', 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export function withAlpha(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  const vals = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]
}

export function contrastRatio(a: string, b: string) {
  const l1 = luminance(a)
  const l2 = luminance(b)
  const light = Math.max(l1, l2)
  const dark = Math.min(l1, l2)
  return (light + 0.05) / (dark + 0.05)
}

export function themeWarnings(tokens: ThemeTokens): string[] {
  const warnings: string[] = []
  if (contrastRatio(tokens.text, tokens.bg) < 4.5) warnings.push('Body text against the background is below 4.5:1 contrast.')
  if (contrastRatio(tokens.primaryContrast, tokens.primary) < 3) warnings.push('Button text on the primary colour is low contrast.')
  if (contrastRatio(tokens.text, tokens.surface) < 4.5) warnings.push('Card text is hard to read on the card surface.')
  if (contrastRatio(tokens.muted, tokens.surface) < 3) warnings.push('Muted text may be too faint on cards.')
  return warnings
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

export function roleLabel(role: Role) {
  return role === 'student' ? 'Student' : role === 'teacher' ? 'Teacher' : 'Parent'
}

export function greeting(d = new Date()) {
  const h = d.getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function downloadFile(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
