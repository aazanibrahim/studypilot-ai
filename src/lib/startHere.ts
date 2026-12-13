import type { StudentData } from '../types'

export interface StartStep {
  id: 'subjects' | 'work' | 'quiz'
  title: string
  detail: string
  done: boolean
}

/**
 * The three things a new student does first, worked out from their real data:
 * add subjects, add a piece of work, and answer a quiz so the AI has evidence.
 */
export function startHereSteps(student: StudentData): StartStep[] {
  return [
    { id: 'subjects', title: 'Add your subjects', detail: 'Each subject gets its own card, topics and progress.', done: student.subjects.length > 0 },
    { id: 'work', title: 'Add homework or a test', detail: 'Deadlines go straight into today’s study plan.', done: student.tasks.length > 0 },
    { id: 'quiz', title: 'Take a short quiz', detail: 'Your answers show the AI which topics need practice.', done: student.attempts.length > 0 },
  ]
}

/** Show the card until every step is done, unless the student hid it. */
export function showStartHere(student: StudentData, dismissed: boolean | undefined): boolean {
  return !dismissed && startHereSteps(student).some((step) => !step.done)
}
