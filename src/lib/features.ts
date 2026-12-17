// Optional reward features that can pull attention away from studying: the Reward Shop,
// the monthly Leaderboard, and XP & levels. Pure rules, no framework.
//
// - Each student has their own switches (Settings → Gamification). Grade 8 and above start
//   with all three off, younger students with them on; students can switch them on themselves.
// - A linked parent can block any of them for their child (Children page). A block wins over the
//   child's own switch, and the child sees that the parent turned it off.
// - A feature that is off is removed from the sidebar, its page redirects home, and its counters
//   are hidden. Nothing is deleted: coins, XP and quiz results are kept and come back when it is on.
import type { AppState, Profile } from '../types'

export type FeatureKey = 'shop' | 'leaderboard' | 'xp'

export const FEATURE_KEYS: FeatureKey[] = ['shop', 'leaderboard', 'xp']

export const FEATURE_INFO: Record<FeatureKey, { label: string; description: string; route?: string }> = {
  shop: { label: 'Reward Shop', description: 'Spend coins on themes and profile pictures. Also hides the coin counter.', route: '/shop' },
  leaderboard: { label: 'Leaderboard', description: 'The monthly quiz ranking against other students.', route: '/leaderboard' },
  xp: { label: 'XP and levels', description: 'XP points, levels and level progress across the app.' },
}

/** Grade 8 and above start with these off, so the focus stays on studying. */
export const FOCUS_DEFAULT_GRADE = 8

export function defaultFeatureAccess(grade: number | undefined, role: Profile['role'] = 'student'): Record<FeatureKey, boolean> {
  const on = role !== 'student' || (grade ?? 0) < FOCUS_DEFAULT_GRADE
  return { shop: on, leaderboard: on, xp: on }
}

/** A parent's blocks for one child: `false` means blocked, anything else means allowed. */
export type ParentControls = Partial<Record<FeatureKey, boolean>>

export interface FeatureStatus {
  /** Whether the feature is shown to this student right now. */
  on: boolean
  /** The student's own choice in Settings. */
  chosen: boolean
  /** True when a parent has blocked it. */
  blockedByParent: boolean
}

export function featureStatus(profile: Profile, controls?: ParentControls): Record<FeatureKey, FeatureStatus> {
  const defaults = defaultFeatureAccess(profile.gradeLevel, profile.role)
  const prefs = profile.preferences.gamification as Partial<Record<FeatureKey, boolean>>
  const result = {} as Record<FeatureKey, FeatureStatus>
  for (const key of FEATURE_KEYS) {
    const chosen = typeof prefs?.[key] === 'boolean' ? (prefs[key] as boolean) : defaults[key]
    const blockedByParent = profile.role === 'student' && controls?.[key] === false
    result[key] = { on: chosen && !blockedByParent, chosen, blockedByParent }
  }
  return result
}

export function featuresFor(state: Pick<AppState, 'profiles' | 'parentControls'>, profileId: string): Record<FeatureKey, FeatureStatus> {
  const profile = state.profiles.find((p) => p.id === profileId)
  if (!profile) return { shop: off(), leaderboard: off(), xp: off() }
  return featureStatus(profile, state.parentControls?.[profileId])
}

function off(): FeatureStatus {
  return { on: false, chosen: false, blockedByParent: false }
}

/** Which feature a page belongs to, if any. */
export function featureForRoute(path: string): FeatureKey | null {
  for (const key of FEATURE_KEYS) if (FEATURE_INFO[key].route && path.startsWith(FEATURE_INFO[key].route!)) return key
  return null
}

/** Only a parent linked to the child may change that child's controls. */
export function canControlChild(parent: Profile | undefined, childId: string): boolean {
  return Boolean(parent && parent.role === 'parent' && parent.linkedChildren?.includes(childId))
}

/** Returns new controls with one feature allowed or blocked (pure). */
export function setControl(all: Record<string, ParentControls> | undefined, childId: string, key: FeatureKey, allowed: boolean): Record<string, ParentControls> {
  const current = all?.[childId] ?? {}
  return { ...(all ?? {}), [childId]: { ...current, [key]: allowed } }
}
