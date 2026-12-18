import { describe, expect, it } from 'vitest'
import { seedAppState } from '../../data/seed'
import { applyDocs, diffDocs, fingerprint, profileKey, splitState, type ProfileDoc } from '../cloudDocs'

describe('cloud documents', () => {
  it('splits shared data and one document per profile, keeping device-only fields out', () => {
    const state = seedAppState()
    const docs = splitState(state)
    for (const profile of state.profiles) expect(docs[profileKey(profile.id)]).toBeTruthy()
    expect(Object.keys(docs)).toEqual(expect.arrayContaining(['classrooms', 'assignments', 'announcements', 'community', 'parentControls', 'leaderboard']))
    const text = JSON.stringify(Object.keys(docs))
    expect(text).not.toContain('activeProfileId')
    expect(text).not.toContain('firedReminders')
  })

  it('round-trips: applying a state’s own documents changes nothing shared', () => {
    const state = seedAppState()
    const back = applyDocs(state, splitState(state))
    expect(fingerprint(splitState(back))).toEqual(fingerprint(splitState(state)))
    expect(back.activeProfileId).toBe(state.activeProfileId)
  })

  it('finds only changed and removed documents', () => {
    const state = seedAppState()
    const before = fingerprint(splitState(state))
    const edited = { ...state, parentControls: { maya: { shop: false } } }
    const after = fingerprint(splitState(edited))
    expect(diffDocs(after, before)).toEqual({ changed: ['parentControls'], removed: [] })
    const fewer = { ...after }
    delete fewer[profileKey('leo')]
    expect(diffDocs(fewer, before).removed).toEqual([profileKey('leo')])
  })

  it('applies another device’s profile change, new profile and removal', () => {
    const state = seedAppState()
    const maya = state.profiles.find((p) => p.id === 'maya')!
    const renamed: ProfileDoc = { profile: { ...maya, displayName: 'Maya C.' }, student: state.students.maya }
    const newcomer: ProfileDoc = { profile: { ...maya, id: 'sam', displayName: 'Sam' }, student: null }
    const next = applyDocs(state, { [profileKey('maya')]: renamed, [profileKey('sam')]: newcomer }, [profileKey('leo')])
    expect(next.profiles.find((p) => p.id === 'maya')?.displayName).toBe('Maya C.')
    expect(next.profiles.at(-1)?.id).toBe('sam')
    expect(next.profiles.some((p) => p.id === 'leo')).toBe(false)
    expect(next.students.leo).toBeUndefined()
    // Profiles keep their local order.
    expect(next.profiles.map((p) => p.id).indexOf('maya')).toBe(state.profiles.map((p) => p.id).indexOf('maya'))
  })

  it('ignores malformed documents and unknown keys', () => {
    const state = seedAppState()
    const next = applyDocs(state, { classrooms: 'oops', [profileKey('x')]: { nope: true }, mystery: [1, 2] })
    expect(next.classrooms).toBe(state.classrooms)
    expect(next.profiles.length).toBe(state.profiles.length)
  })

  it('moves the active profile if it was removed elsewhere', () => {
    const state = { ...seedAppState(), activeProfileId: 'leo' }
    const next = applyDocs(state, {}, [profileKey('leo')])
    expect(next.activeProfileId).not.toBe('leo')
  })
})
