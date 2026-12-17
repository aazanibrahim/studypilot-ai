import { describe, expect, it } from 'vitest'
import { canControlChild, defaultFeatureAccess, featureForRoute, featuresFor, featureStatus, setControl } from '../features'
import { normaliseState } from '../storage'
import { seedAppState } from '../../data/seed'
import type { Profile } from '../../types'

function student(grade: number, gamification: Partial<Profile['preferences']['gamification']> = {}): Profile {
  const base = seedAppState().profiles.find((p) => p.role === 'student')!
  return { ...base, gradeLevel: grade, preferences: { ...base.preferences, gamification: { ...base.preferences.gamification, ...gamification } } }
}

describe('reward feature access (shop, leaderboard, XP)', () => {
  it('starts off for grade 8 and above, on for younger students and other roles', () => {
    expect(defaultFeatureAccess(7)).toEqual({ shop: true, leaderboard: true, xp: true })
    expect(defaultFeatureAccess(8)).toEqual({ shop: false, leaderboard: false, xp: false })
    expect(defaultFeatureAccess(11)).toEqual({ shop: false, leaderboard: false, xp: false })
    expect(defaultFeatureAccess(undefined, 'parent').shop).toBe(true)
  })

  it('lets a grade 8+ student switch a feature on themselves', () => {
    const status = featureStatus(student(9, { shop: true, leaderboard: false, xp: false }))
    expect(status.shop).toEqual({ on: true, chosen: true, blockedByParent: false })
    expect(status.leaderboard.on).toBe(false)
  })

  it('a parent block wins over the child’s own switch', () => {
    const status = featureStatus(student(5, { shop: true, leaderboard: true, xp: true }), { shop: false })
    expect(status.shop).toEqual({ on: false, chosen: true, blockedByParent: true })
    expect(status.xp.on).toBe(true)
  })

  it('only a linked parent can change a child’s controls', () => {
    const state = seedAppState()
    const parent = state.profiles.find((p) => p.role === 'parent')!
    const child = parent.linkedChildren![0]
    expect(canControlChild(parent, child)).toBe(true)
    expect(canControlChild(parent, 'someone_else')).toBe(false)
    expect(canControlChild(state.profiles.find((p) => p.role === 'student'), child)).toBe(false)
  })

  it('setControl updates one feature for one child without touching others', () => {
    const next = setControl({ a: { xp: false } }, 'a', 'shop', false)
    expect(next).toEqual({ a: { xp: false, shop: false } })
    expect(setControl(next, 'a', 'shop', true).a).toEqual({ xp: false, shop: true })
  })

  it('maps pages to features', () => {
    expect(featureForRoute('/shop')).toBe('shop')
    expect(featureForRoute('/leaderboard')).toBe('leaderboard')
    expect(featureForRoute('/learn')).toBeNull()
  })

  it('old saved data gets grade-based defaults and an empty parent-control map', () => {
    const seeded = seedAppState()
    for (const p of seeded.profiles) {
      const g = p.preferences.gamification as Partial<Profile['preferences']['gamification']>
      delete g.shop
      delete g.leaderboard
      delete g.xp
    }
    const raw = JSON.parse(JSON.stringify({ ...seeded, parentControls: undefined }))
    const state = normaliseState(raw)
    expect(state.parentControls).toEqual({})
    for (const p of state.profiles.filter((x) => x.role === 'student')) {
      const expected = (p.gradeLevel ?? 0) < 8
      expect(featuresFor(state, p.id).shop.on).toBe(expected)
    }
  })
})
