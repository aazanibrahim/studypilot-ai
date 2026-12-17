import type { Task } from '../types'

export interface ToggleResult {
  tasks: Task[]
  completed: boolean
  /** The next occurrence of a repeating task, when completing it created one. */
  nextCopy: Task | null
}

/**
 * Tick a task done or not done.
 *
 * A repeating task gets exactly one next occurrence, linked by `repeatOf`, the first time it is
 * completed. Ticking it again does not add more copies, and un-ticking removes the next
 * occurrence again as long as it has not been completed itself.
 */
export function toggleTaskInList(tasks: Task[], id: string, makeId: () => string, now = new Date()): ToggleResult | null {
  const task = tasks.find((t) => t.id === id)
  if (!task) return null
  const completed = !task.completed
  let next = tasks.map((t) => (t.id === id ? { ...t, completed, completedAt: completed ? now.toISOString() : undefined } : t))
  let nextCopy: Task | null = null

  if (task.recurrence !== 'none') {
    const existing = next.find((t) => t.repeatOf === id)
    if (completed && !existing) {
      const due = new Date(task.due)
      due.setDate(due.getDate() + (task.recurrence === 'daily' ? 1 : 7))
      nextCopy = {
        ...task,
        id: makeId(),
        due: due.toISOString(),
        start: undefined,
        completed: false,
        completedAt: undefined,
        createdAt: now.toISOString(),
        repeatOf: id,
      }
      next = [nextCopy, ...next]
    } else if (!completed && existing && !existing.completed) {
      next = next.filter((t) => t.id !== existing.id)
    }
  }
  return { tasks: next, completed, nextCopy }
}
