/**
 * Splits the shared parts of AppState into small cloud documents and merges them back.
 * Pure and framework-free so it can be tested without Supabase.
 *
 * Documents (one row each in `studypilot_docs`):
 *   profile:<id>     { profile, student }  one person's profile and study data
 *   classrooms, assignments, announcements, community, parentControls
 *   leaderboard      { history, lastLeaderboardMonth }
 * Device-only fields (activeProfileId, firedReminders, version, settingsVersion) never leave the device.
 */
import type { AppState, Profile, StudentData } from '../types'

export type CloudDocs = Record<string, unknown>

export const PROFILE_PREFIX = 'profile:'

export interface ProfileDoc {
  profile: Profile
  student: StudentData | null
}

export function profileKey(profileId: string): string {
  return `${PROFILE_PREFIX}${profileId}`
}

/** Every cloud document this state holds, by key. */
export function splitState(state: AppState): CloudDocs {
  const docs: CloudDocs = {
    classrooms: state.classrooms,
    assignments: state.assignments,
    announcements: state.announcements,
    community: state.community,
    parentControls: state.parentControls,
    leaderboard: { history: state.history, lastLeaderboardMonth: state.lastLeaderboardMonth },
  }
  for (const profile of state.profiles) {
    const doc: ProfileDoc = { profile, student: state.students[profile.id] ?? null }
    docs[profileKey(profile.id)] = doc
  }
  return docs
}

/** JSON text per document, used to tell which documents changed since the last sync. */
export function fingerprint(docs: CloudDocs): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(docs)) out[key] = JSON.stringify(value)
  return out
}

/** Keys whose text differs from `synced` (new or changed), and keys that disappeared. */
export function diffDocs(current: Record<string, string>, synced: Record<string, string>): { changed: string[]; removed: string[] } {
  const changed = Object.keys(current).filter((key) => current[key] !== synced[key])
  const removed = Object.keys(synced).filter((key) => !(key in current))
  return { changed, removed }
}

function isProfileDoc(value: unknown): value is ProfileDoc {
  const doc = value as ProfileDoc | null
  return Boolean(doc && typeof doc === 'object' && doc.profile && typeof doc.profile.id === 'string')
}

/**
 * Applies cloud documents (and removals) on top of `state`. Unknown keys are ignored.
 * Profiles keep their local order; new ones are added at the end.
 */
export function applyDocs(state: AppState, docs: CloudDocs, removed: string[] = []): AppState {
  const next: AppState = { ...state, students: { ...state.students } }
  let profiles = [...state.profiles]

  for (const key of removed) {
    if (!key.startsWith(PROFILE_PREFIX)) continue
    const id = key.slice(PROFILE_PREFIX.length)
    profiles = profiles.filter((p) => p.id !== id)
    delete next.students[id]
  }

  for (const [key, value] of Object.entries(docs)) {
    if (key.startsWith(PROFILE_PREFIX)) {
      if (!isProfileDoc(value)) continue
      const { profile, student } = value
      const index = profiles.findIndex((p) => p.id === profile.id)
      if (index >= 0) profiles[index] = profile
      else profiles.push(profile)
      if (student) next.students[profile.id] = student
      else delete next.students[profile.id]
      continue
    }
    switch (key) {
      case 'classrooms': if (Array.isArray(value)) next.classrooms = value as AppState['classrooms']; break
      case 'assignments': if (Array.isArray(value)) next.assignments = value as AppState['assignments']; break
      case 'announcements': if (Array.isArray(value)) next.announcements = value as AppState['announcements']; break
      case 'community': if (Array.isArray(value)) next.community = value as AppState['community']; break
      case 'parentControls':
        if (value && typeof value === 'object' && !Array.isArray(value)) next.parentControls = value as AppState['parentControls']
        break
      case 'leaderboard': {
        const board = value as { history?: unknown; lastLeaderboardMonth?: unknown } | null
        if (board && Array.isArray(board.history)) next.history = board.history as AppState['history']
        if (board && typeof board.lastLeaderboardMonth === 'string') next.lastLeaderboardMonth = board.lastLeaderboardMonth
        break
      }
      default: break
    }
  }

  next.profiles = profiles
  if (profiles.length && !profiles.some((p) => p.id === next.activeProfileId)) next.activeProfileId = profiles[0].id
  return next
}
