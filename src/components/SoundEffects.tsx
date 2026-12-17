import { useEffect, useRef } from 'react'
import { useApp } from '../store/AppStore'
import { clickSoundsOn, playEffect, playEffectFor, PRESSABLE_SELECTOR, SOUND_EVENT, type SoundEffect } from '../lib/sfx'

/**
 * App-wide sound effects, mounted once at the root so they also work on the sign-in screen.
 * - Click tick + tap bounce for every pressable control (buttons, links, tabs, checkboxes).
 * - Plays effects that components request with emitSound() (pop-ups, switches, messages, deletes…).
 * Both read the latest preferences of the active profile through a ref.
 */
export function SoundEffects() {
  const { activeProfile } = useApp()
  const prefsRef = useRef(activeProfile.preferences.notifications)
  prefsRef.current = activeProfile.preferences.notifications

  useEffect(() => {
    const onPress = (e: PointerEvent) => {
      if (e.button !== 0) return
      const el = (e.target as Element | null)?.closest?.(PRESSABLE_SELECTOR) as HTMLElement | null
      if (!el || el.matches(':disabled, [aria-disabled="true"]')) return
      if (clickSoundsOn(prefsRef.current)) playEffect('click', prefsRef.current.volume)
      el.classList.remove('tap')
      void el.offsetWidth // restart the animation if pressed again quickly
      el.classList.add('tap')
      el.addEventListener('animationend', () => el.classList.remove('tap'), { once: true })
    }
    const onSound = (event: Event) => {
      const effect = (event as CustomEvent<SoundEffect>).detail
      if (effect === 'click') {
        if (clickSoundsOn(prefsRef.current)) playEffect('click', prefsRef.current.volume)
      } else {
        playEffectFor(prefsRef.current, effect)
      }
    }
    document.addEventListener('pointerdown', onPress, true)
    window.addEventListener(SOUND_EVENT, onSound)
    return () => {
      document.removeEventListener('pointerdown', onPress, true)
      window.removeEventListener(SOUND_EVENT, onSound)
    }
  }, [])

  return null
}
