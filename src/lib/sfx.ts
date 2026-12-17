/**
 * Sound effects for every kind of action: clicks, switches, pop-ups opening and
 * closing, saves, warnings, errors, deletes, flashcard flips, right/wrong answers,
 * finished tasks, quizzes, focus sessions, badges, level-ups, sign-in and shop purchases.
 *
 * Every sound is generated with the Web Audio API from the note lists below:
 * there are no audio files, so nothing needs crediting. Sounds are short
 * (under a second), quiet, and only play after a user action or a timer the
 * user started. They are switched on/off with Settings → Notifications →
 * Sound effects and share the notification volume.
 */
import type { NotificationPrefs } from '../types'

export type SoundEffect =
  | 'click' | 'correct' | 'wrong' | 'quizDone' | 'task' | 'achievement' | 'focusDone' | 'coins'
  | 'open' | 'close' | 'toggleOn' | 'toggleOff' | 'success' | 'info' | 'warning' | 'error' | 'delete' | 'flip' | 'levelUp' | 'signIn'

export interface EffectNote {
  /** Frequency in Hz. */
  freq: number
  /** Start time in seconds from the start of the effect. */
  at: number
  /** Length in seconds. */
  dur: number
  wave: OscillatorType
  /** Peak loudness before the volume setting is applied (0–1). */
  gain: number
}

// Note frequencies (equal temperament).
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, D6 = 1174.66, E6 = 1318.5, G6 = 1567.98, G4 = 392, E4 = 329.63, A4 = 440, B5 = 987.77, Eb4 = 311.13, Bb3 = 233.08

export const SOUND_EFFECTS: Record<SoundEffect, EffectNote[]> = {
  // A very short, quiet tick for any button or link.
  click: [
    { freq: 1200, at: 0, dur: 0.035, wave: 'triangle', gain: 0.05 },
  ],
  // Two quick rising notes: "ding-ding".
  correct: [
    { freq: E5, at: 0, dur: 0.12, wave: 'sine', gain: 0.22 },
    { freq: A5, at: 0.09, dur: 0.2, wave: 'sine', gain: 0.22 },
  ],
  // A soft, low falling pair, gentle rather than a harsh buzzer.
  wrong: [
    { freq: G4, at: 0, dur: 0.16, wave: 'triangle', gain: 0.18 },
    { freq: E4, at: 0.13, dur: 0.26, wave: 'triangle', gain: 0.16 },
  ],
  // Three-note fanfare when a quiz is submitted.
  quizDone: [
    { freq: C5, at: 0, dur: 0.14, wave: 'triangle', gain: 0.2 },
    { freq: E5, at: 0.12, dur: 0.14, wave: 'triangle', gain: 0.2 },
    { freq: G5, at: 0.24, dur: 0.34, wave: 'triangle', gain: 0.22 },
  ],
  // A bright "pop" for ticking off a task.
  task: [
    { freq: G5, at: 0, dur: 0.08, wave: 'sine', gain: 0.2 },
    { freq: C6, at: 0.06, dur: 0.16, wave: 'sine', gain: 0.18 },
  ],
  // Arpeggio for a new badge.
  achievement: [
    { freq: C5, at: 0, dur: 0.12, wave: 'triangle', gain: 0.18 },
    { freq: E5, at: 0.1, dur: 0.12, wave: 'triangle', gain: 0.18 },
    { freq: G5, at: 0.2, dur: 0.12, wave: 'triangle', gain: 0.18 },
    { freq: C6, at: 0.3, dur: 0.4, wave: 'sine', gain: 0.22 },
  ],
  // A calm bell when a focus session ends.
  focusDone: [
    { freq: A5, at: 0, dur: 0.7, wave: 'sine', gain: 0.2 },
    { freq: E6, at: 0, dur: 0.5, wave: 'sine', gain: 0.06 },
  ],
  // Coin "ka-ching" for a shop purchase.
  coins: [
    { freq: B5, at: 0, dur: 0.07, wave: 'square', gain: 0.08 },
    { freq: E6, at: 0.07, dur: 0.22, wave: 'square', gain: 0.08 },
  ],
  // A soft upward 'whoop' when a pop-up opens, and the reverse when it closes.
  open: [
    { freq: D5, at: 0, dur: 0.06, wave: 'sine', gain: 0.08 },
    { freq: A5, at: 0.045, dur: 0.09, wave: 'sine', gain: 0.08 },
  ],
  close: [
    { freq: A5, at: 0, dur: 0.05, wave: 'sine', gain: 0.07 },
    { freq: D5, at: 0.04, dur: 0.08, wave: 'sine', gain: 0.06 },
  ],
  // Switches: up for on, down for off.
  toggleOn: [
    { freq: A5, at: 0, dur: 0.04, wave: 'triangle', gain: 0.09 },
    { freq: D6, at: 0.035, dur: 0.06, wave: 'triangle', gain: 0.09 },
  ],
  toggleOff: [
    { freq: D6, at: 0, dur: 0.04, wave: 'triangle', gain: 0.08 },
    { freq: A5, at: 0.035, dur: 0.06, wave: 'triangle', gain: 0.08 },
  ],
  // Saved / done.
  success: [
    { freq: C6, at: 0, dur: 0.07, wave: 'sine', gain: 0.12 },
    { freq: E6, at: 0.06, dur: 0.14, wave: 'sine', gain: 0.12 },
  ],
  // A neutral blip for information messages.
  info: [
    { freq: G5, at: 0, dur: 0.1, wave: 'sine', gain: 0.1 },
  ],
  // Two even, mid notes: 'check this'.
  warning: [
    { freq: A4, at: 0, dur: 0.09, wave: 'triangle', gain: 0.14 },
    { freq: A4, at: 0.13, dur: 0.12, wave: 'triangle', gain: 0.14 },
  ],
  // A low falling pair for something that failed.
  error: [
    { freq: Eb4, at: 0, dur: 0.12, wave: 'triangle', gain: 0.17 },
    { freq: Bb3, at: 0.1, dur: 0.24, wave: 'triangle', gain: 0.17 },
  ],
  // A quick downward sweep for deleting something.
  delete: [
    { freq: E5, at: 0, dur: 0.06, wave: 'sine', gain: 0.12 },
    { freq: C5, at: 0.05, dur: 0.06, wave: 'sine', gain: 0.11 },
    { freq: G4, at: 0.1, dur: 0.12, wave: 'sine', gain: 0.1 },
  ],
  // A paper-like flick for turning a flashcard.
  flip: [
    { freq: 1500, at: 0, dur: 0.025, wave: 'triangle', gain: 0.06 },
    { freq: 1100, at: 0.03, dur: 0.03, wave: 'triangle', gain: 0.05 },
  ],
  // A rising run to the top when the level goes up.
  levelUp: [
    { freq: G5, at: 0, dur: 0.1, wave: 'triangle', gain: 0.18 },
    { freq: C6, at: 0.09, dur: 0.1, wave: 'triangle', gain: 0.18 },
    { freq: E6, at: 0.18, dur: 0.1, wave: 'triangle', gain: 0.18 },
    { freq: G6, at: 0.27, dur: 0.45, wave: 'sine', gain: 0.2 },
  ],
  // A friendly welcome chord after signing in.
  signIn: [
    { freq: C5, at: 0, dur: 0.3, wave: 'sine', gain: 0.12 },
    { freq: E5, at: 0.05, dur: 0.3, wave: 'sine', gain: 0.12 },
    { freq: G5, at: 0.1, dur: 0.35, wave: 'sine', gain: 0.12 },
  ],
}

/** Total length of an effect in seconds. */
export function effectLength(effect: SoundEffect): number {
  return Math.max(...SOUND_EFFECTS[effect].map((n) => n.at + n.dur))
}

/** Whether effects should play for these notification preferences. Old saved data without the field counts as on. */
export function effectsOn(prefs: Pick<NotificationPrefs, 'effects' | 'volume'> | undefined): boolean {
  if (!prefs) return false
  return prefs.effects !== false && prefs.volume > 0
}

/** Click sounds need both Sound effects and Click sounds switched on. */
export function clickSoundsOn(prefs: Pick<NotificationPrefs, 'effects' | 'clicks' | 'volume'> | undefined): boolean {
  return effectsOn(prefs) && prefs!.clicks !== false
}

/** What counts as a pressable control for click sounds and the tap animation. */
export const PRESSABLE_SELECTOR = 'button, a[href], [role="button"], [role="tab"], [role="switch"], [role="menuitem"], summary, input[type="checkbox"], input[type="radio"]'

let ctx: AudioContext | null = null

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!ctx || ctx.state === 'closed') ctx = new AudioCtx()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

// One sound at a time: when an action triggers several effects at once (a purchase plays 'coins'
// and then shows a 'success' message), only the first plays. Clicks never block other sounds.
const OVERLAP_MS = 250
let lastEffectAt = -Infinity

/** True when a non-click effect should be skipped because another just started. Exported for tests. */
export function shouldSkip(effect: SoundEffect, now: number, last: number): boolean {
  return effect !== 'click' && now - last < OVERLAP_MS
}

/** Play one effect. Best-effort: a blocked or missing audio device never breaks the app. */
export function playEffect(effect: SoundEffect, volume = 0.6) {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  if (shouldSkip(effect, now, lastEffectAt)) return
  if (effect !== 'click') lastEffectAt = now
  try {
    const audio = audioContext()
    if (!audio) return
    const level = Math.max(0, Math.min(1, volume))
    const t0 = audio.currentTime + 0.01
    for (const note of SOUND_EFFECTS[effect]) {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = note.wave
      osc.frequency.setValueAtTime(note.freq, t0 + note.at)
      const peak = Math.max(0.0002, note.gain * level)
      gain.gain.setValueAtTime(0.0001, t0 + note.at)
      gain.gain.exponentialRampToValueAtTime(peak, t0 + note.at + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.at + note.dur)
      osc.connect(gain)
      gain.connect(audio.destination)
      osc.start(t0 + note.at)
      osc.stop(t0 + note.at + note.dur + 0.02)
    }
  } catch {
    // Audio is optional.
  }
}

/** Play an effect if this profile has effects switched on. */
export function playEffectFor(prefs: NotificationPrefs | undefined, effect: SoundEffect, delayMs = 0) {
  if (!effectsOn(prefs)) return
  const run = () => playEffect(effect, prefs!.volume)
  if (delayMs > 0 && typeof window !== 'undefined') window.setTimeout(run, delayMs)
  else run()
}

/** Event name used by components that have no access to the store (pop-ups, switches, messages). */
export const SOUND_EVENT = 'sp:sfx'

/** Ask the app to play an effect. The listener in SoundEffects checks the active profile's settings. */
export function emitSound(effect: SoundEffect) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<SoundEffect>(SOUND_EVENT, { detail: effect }))
}
