import type { AppNotification, NotificationCategory, NotificationPrefs, Profile, Task } from '../types'
import { dateKey } from './utils'
import { uid } from './utils'

export const REMINDER_OFFSETS = [
  { minutes: 5, label: '5 minutes before' },
  { minutes: 15, label: '15 minutes before' },
  { minutes: 30, label: '30 minutes before' },
  { minutes: 60, label: '1 hour before' },
  { minutes: 180, label: '3 hours before' },
  { minutes: 720, label: '12 hours before' },
  { minutes: 1440, label: '1 day before' },
  { minutes: 2880, label: '2 days before' },
  { minutes: 4320, label: '3 days before' },
  { minutes: 10080, label: '1 week before' },
  { minutes: 20160, label: '2 weeks before' },
]

export function offsetLabel(minutes: number) {
  return REMINDER_OFFSETS.find((o) => o.minutes === minutes)?.label ?? `${minutes} minutes before`
}

export function categoryForTask(task: Task): NotificationCategory {
  if (task.type === 'test') return 'test'
  if (task.type === 'exam') return 'exam'
  if (task.type === 'revision') return 'revision'
  if (task.type === 'assignment' || task.type === 'homework') return 'homework'
  return 'study'
}

export interface ScheduledReminder {
  id: string
  taskId: string
  taskTitle: string
  category: NotificationCategory
  at: string
  due: string
  offset: number
  minutesUntil: number
}

export function reminderSchedule(tasks: Task[], now = new Date()): ScheduledReminder[] {
  const out: ScheduledReminder[] = []
  for (const task of tasks) {
    if (task.completed) continue
    const due = new Date(task.due).getTime()
    for (const offset of task.reminders) {
      const fireAt = due - offset * 60000
      if (fireAt > now.getTime()) {
        out.push({
          id: `${task.id}:${offset}:${task.due}`,
          taskId: task.id,
          taskTitle: task.title,
          category: categoryForTask(task),
          at: new Date(fireAt).toISOString(),
          due: task.due,
          offset,
          minutesUntil: Math.round((fireAt - now.getTime()) / 60000),
        })
      }
    }
  }
  return out.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
}

export function withinQuietHours(prefs: NotificationPrefs, now = new Date()) {
  if (!prefs.quietHours.enabled) return false
  const cur = now.getHours() * 60 + now.getMinutes()
  const [sh, sm] = prefs.quietHours.start.split(':').map(Number)
  const [eh, em] = prefs.quietHours.end.split(':').map(Number)
  const start = sh * 60 + (sm || 0)
  const end = eh * 60 + (em || 0)
  if (start === end) return false
  if (start < end) return cur >= start && cur < end
  return cur >= start || cur < end
}

export interface DueReminder {
  task: Task
  offset: number
  fireAt: Date
  dedupeKey: string
  category: NotificationCategory
}

/** Reminders whose scheduled moment has arrived since the last check. */
export function dueReminders(tasks: Task[], firedKeys: string[], now = new Date(), lookbackHours = 24): DueReminder[] {
  const fired = new Set(firedKeys)
  const out: DueReminder[] = []
  for (const task of tasks) {
    if (task.completed) continue
    const due = new Date(task.due).getTime()
    for (const offset of task.reminders) {
      const fireAt = due - offset * 60000
      const key = `${task.id}:${offset}:${task.due}`
      if (fired.has(key)) continue
      const elapsed = now.getTime() - fireAt
      if (elapsed >= 0 && elapsed <= lookbackHours * 3600000 && now.getTime() <= due + 3600000) {
        out.push({ task, offset, fireAt: new Date(fireAt), dedupeKey: key, category: categoryForTask(task) })
      }
    }
    // A single overdue nudge, generated only once per task due date.
    if (now.getTime() > due + 3600000 && now.getTime() < due + 2 * 86400000) {
      const key = `overdue:${task.id}:${task.due}`
      if (!fired.has(key)) {
        out.push({ task, offset: -1, fireAt: new Date(due + 3600000), dedupeKey: key, category: categoryForTask(task) })
      }
    }
  }
  return out
}

export function reminderNotification(due: DueReminder): AppNotification {
  const dueText = new Date(due.task.due).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })
  const isOverdue = due.offset === -1
  return {
    id: uid('notif'),
    kind: 'reminder',
    category: due.category,
    title: isOverdue ? `Overdue: ${due.task.title}` : due.offset === 5 ? `Starting in 5 minutes: ${due.task.title}` : `${due.task.title}`,
    body: isOverdue
      ? `This ${due.task.type} was due ${dueText}. Open My Work to reschedule it or mark it complete.`
      : `${offsetLabel(due.offset)} · due ${dueText}. Estimated ${due.task.estMinutes} minutes.`,
    at: new Date().toISOString(),
    read: false,
    dedupeKey: due.dedupeKey,
    actionPath: '/work',
    taskId: due.task.id,
  }
}

export function nextReminderForTask(task: Task, now = new Date()): string | null {
  const future = task.reminders
    .map((offset) => new Date(new Date(task.due).getTime() - offset * 60000))
    .filter((d) => d.getTime() > now.getTime())
    .sort((a, b) => a.getTime() - b.getTime())
  return future[0]?.toISOString() ?? null
}

export function notificationSound(volume = 0.5) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(880, ctx.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12)
    gain.gain.setValueAtTime(Math.min(0.3, volume * 0.3), ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25)
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + 0.26)
    setTimeout(() => void ctx.close(), 400)
  } catch {
    // Audio is best-effort; blocked autoplay is not an application failure.
  }
}

export function todayKey(profile: Profile) {
  return `${profile.id}:${dateKey()}`
}
