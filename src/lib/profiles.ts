import type { AppState } from '../types'

/**
 * Removes a profile and everything that belongs to it from the app state:
 * its study data, its place in classrooms, parents' linked-children lists and
 * past leaderboard entries. Refuses to remove the last profile, because an empty
 * state is replaced by the demo data on the next load.
 */
export function removeProfile(state: AppState, profileId: string): { state: AppState; error: string | null } {
  if (!state.profiles.some((p) => p.id === profileId)) return { state, error: 'That profile no longer exists.' }
  const profiles = state.profiles
    .filter((p) => p.id !== profileId)
    .map((p) => (p.linkedChildren?.includes(profileId) ? { ...p, linkedChildren: p.linkedChildren.filter((id) => id !== profileId) } : p))
  if (!profiles.length) return { state, error: 'This is the only account on this device. Create another account first, or use Reset demonstration data.' }

  const { [profileId]: _removed, ...students } = state.students
  return {
    state: {
      ...state,
      profiles,
      students,
      activeProfileId: state.activeProfileId === profileId ? profiles[0].id : state.activeProfileId,
      classrooms: state.classrooms.map((c) => (c.studentIds.includes(profileId) ? { ...c, studentIds: c.studentIds.filter((id) => id !== profileId) } : c)),
      history: state.history.map((h) => ({ ...h, entries: h.entries.filter((e) => e.studentId !== profileId) })),
    },
    error: null,
  }
}
