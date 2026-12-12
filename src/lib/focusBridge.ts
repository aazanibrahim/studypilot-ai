/**
 * Message protocol between StudyPilot and the StudyPilot Focus Guard Chrome extension (/extension).
 *
 * The page posts a focus status with window.postMessage; the extension's content script on the
 * StudyPilot tab forwards it to the extension, which blocks or unblocks websites in Chrome.
 * The extension announces itself with a "ready" message so the app can show it is connected.
 */
import type { FocusLockRule, StudentData } from '../types'
import { focusLockProgress } from './economy'
import { focusTargetDomains } from '../data/focusTargets'
import { dateKey } from './utils'

export const FOCUS_STATUS_MESSAGE = 'studypilot:focus-status'
export const EXTENSION_READY_MESSAGE = 'studypilot:focus-guard-ready'
export const EXTENSION_PING_MESSAGE = 'studypilot:focus-guard-ping'

export interface FocusStatus {
  type: typeof FOCUS_STATUS_MESSAGE
  version: 1
  /** A parent goal exists for this child. */
  enabled: boolean
  /** Today's goal has been reached, so websites are unblocked until tomorrow. */
  completedToday: boolean
  day: string
  childName: string
  setBy: string
  domains: string[]
  progress: { value: number; target: number; unit: string; label: string }
  appUrl: string
}

export function buildFocusStatus(student: StudentData, childName: string, appUrl: string, now = new Date()): FocusStatus {
  const lock: FocusLockRule | undefined = student.focusLock
  const enabled = Boolean(lock?.enabled)
  const progress = enabled && lock ? focusLockProgress(student, lock, now) : null
  return {
    type: FOCUS_STATUS_MESSAGE,
    version: 1,
    enabled,
    completedToday: progress ? progress.percent >= 100 : false,
    day: dateKey(now),
    childName,
    setBy: lock?.setBy ?? '',
    domains: enabled && lock ? focusTargetDomains(lock.blockedTargets) : [],
    progress: progress
      ? { value: progress.value, target: progress.target, unit: progress.unit, label: progress.label }
      : { value: 0, target: 0, unit: '', label: '' },
    appUrl,
  }
}

/** True when the status means websites should be blocked right now. */
export function shouldBlock(status: Pick<FocusStatus, 'enabled' | 'completedToday' | 'day' | 'domains'>, today: string): boolean {
  if (!status.enabled || !status.domains.length) return false
  // A goal completed on an earlier day locks again on a new day.
  return !(status.completedToday && status.day === today)
}
