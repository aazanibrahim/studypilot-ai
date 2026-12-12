import { useEffect, useSyncExternalStore } from 'react'
import { useApp } from '../store/AppStore'
import { useAuth } from '../store/AuthStore'
import { buildFocusStatus, EXTENSION_PING_MESSAGE, EXTENSION_READY_MESSAGE } from '../lib/focusBridge'

// ── Extension presence (shared by any component that wants to show "connected") ──
let connected = false
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.type !== EXTENSION_READY_MESSAGE) return
    if (!connected) {
      connected = true
      listeners.forEach((fn) => fn())
    }
  })
  // The extension may load before or after the app; ask it to announce itself.
  window.postMessage({ type: EXTENSION_PING_MESSAGE }, window.location.origin)
}

export function useFocusGuardConnected(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => connected,
    () => false,
  )
}

/**
 * Sends the signed-in child's focus goal to the Focus Guard extension whenever it changes,
 * and re-sends every minute so a goal reached in another tab, or a new day, is picked up.
 * Teacher and parent sessions send nothing, so the child's last rule stays in force.
 */
export function FocusBridge() {
  const { activeProfile, activeStudent } = useApp()
  const { session } = useAuth()
  const extensionConnected = useFocusGuardConnected()
  const isChild = Boolean(session) && activeProfile.role === 'student'
  const lock = activeStudent.focusLock
  const sessionsKey = `${activeStudent.sessions.length}:${activeStudent.attempts.length}:${activeStudent.shop?.ledger.length ?? 0}`

  useEffect(() => {
    if (!isChild) return
    const send = () => {
      const status = buildFocusStatus(activeStudent, activeProfile.displayName, `${window.location.origin}${window.location.pathname}`)
      window.postMessage(status, window.location.origin)
    }
    send()
    const timer = window.setInterval(send, 60_000)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isChild, activeProfile.id, lock?.updatedAt, lock?.enabled, sessionsKey, extensionConnected])

  return null
}
