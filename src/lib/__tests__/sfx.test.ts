import { describe, expect, it } from 'vitest'
import { clickSoundsOn, effectLength, effectsOn, PRESSABLE_SELECTOR, playEffect, playEffectFor, shouldSkip, SOUND_EFFECTS, type SoundEffect } from '../sfx'
import { normaliseState } from '../storage'
import { seedAppState } from '../../data/seed'

describe('sound effects', () => {
  const effects = Object.keys(SOUND_EFFECTS) as SoundEffect[]

  it('defines short, quiet, audible sounds for every effect', () => {
    expect(effects.sort()).toEqual(['achievement', 'click', 'close', 'coins', 'correct', 'delete', 'error', 'flip', 'focusDone', 'info', 'levelUp', 'open', 'quizDone', 'signIn', 'success', 'task', 'toggleOff', 'toggleOn', 'warning', 'wrong'])
    for (const effect of effects) {
      const notes = SOUND_EFFECTS[effect]
      expect(notes.length).toBeGreaterThan(0)
      expect(effectLength(effect)).toBeLessThanOrEqual(1)
      for (const note of notes) {
        expect(note.freq).toBeGreaterThanOrEqual(200)
        expect(note.freq).toBeLessThanOrEqual(2000)
        expect(note.gain).toBeGreaterThan(0)
        expect(note.gain).toBeLessThanOrEqual(0.25)
      }
    }
  })

  it('sounds different for right and wrong answers', () => {
    const top = (e: SoundEffect) => Math.max(...SOUND_EFFECTS[e].map((n) => n.freq))
    expect(top('correct')).toBeGreaterThan(top('wrong'))
  })

  it('plays only when switched on and the volume is above zero', () => {
    expect(effectsOn({ effects: true, volume: 0.6 })).toBe(true)
    expect(effectsOn({ effects: false, volume: 0.6 })).toBe(false)
    expect(effectsOn({ effects: true, volume: 0 })).toBe(false)
    expect(effectsOn(undefined)).toBe(false)
    // Saved data from before this setting existed counts as on.
    expect(effectsOn({ volume: 0.5 } as never)).toBe(true)
  })

  it('keeps the click tick the shortest and quietest sound', () => {
    const loudest = (e: SoundEffect) => Math.max(...SOUND_EFFECTS[e].map((n) => n.gain))
    for (const effect of effects.filter((e) => e !== 'click')) {
      expect(effectLength('click')).toBeLessThan(effectLength(effect))
      expect(loudest('click')).toBeLessThan(loudest(effect))
    }
  })

  it('plays one effect at a time, but never lets a click block another sound', () => {
    expect(shouldSkip('success', 1100, 1000)).toBe(true)
    expect(shouldSkip('success', 1300, 1000)).toBe(false)
    expect(shouldSkip('click', 1001, 1000)).toBe(false)
  })

  it('gives errors a lower, different sound than successes', () => {
    const top = (e: SoundEffect) => Math.max(...SOUND_EFFECTS[e].map((n) => n.freq))
    expect(top('error')).toBeLessThan(top('success'))
  })

  it('plays click sounds only when both switches are on', () => {
    expect(clickSoundsOn({ effects: true, clicks: true, volume: 0.6 })).toBe(true)
    expect(clickSoundsOn({ effects: true, clicks: false, volume: 0.6 })).toBe(false)
    expect(clickSoundsOn({ effects: false, clicks: true, volume: 0.6 })).toBe(false)
    expect(clickSoundsOn({ effects: true, volume: 0.6 } as never)).toBe(true)
    expect(PRESSABLE_SELECTOR).toContain('button')
  })

  it('never throws when there is no audio device', () => {
    expect(() => playEffect('correct')).not.toThrow()
    expect(() => playEffectFor({ effects: true, volume: 0.5 } as never, 'achievement')).not.toThrow()
  })

  it('turns effects on for old saved profiles that lack the field', () => {
    const seed = seedAppState()
    const old = JSON.parse(JSON.stringify(seed))
    for (const p of old.profiles) { delete p.preferences.notifications.effects; delete p.preferences.notifications.clicks }
    const loaded = normaliseState(old)
    expect(loaded.profiles.every((p) => p.preferences.notifications.effects === true && p.preferences.notifications.clicks === true)).toBe(true)
  })
})
