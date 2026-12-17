import { describe, expect, it } from 'vitest'
import type { Task } from '../../types'
import { seedAppState, emptyStudentData } from '../../data/seed'
import { computeMastery } from '../mastery'
import { computePriorities, explainBudget, studyBudget } from '../priority'
import { minutesLabel } from '../utils'
import { showStartHere, startHereSteps } from '../startHere'
import { toggleTaskInList } from '../tasks'
import { ACHIEVEMENTS } from '../achievements'

const now = new Date('2026-12-11T10:00:00Z') // a Friday

describe('"Why this?" plan explanations', () => {
  it('lists the factors behind a task block, and they add up to its score', () => {
    const state = seedAppState()
    const profile = structuredClone(state.profiles.find((p) => p.id === 'maya')!)
    profile.preferences.study.preferredSubjects = []
    const student = structuredClone(state.students.maya)
    const exam: Task = { ...student.tasks[0], id: 'why_exam', type: 'exam', priority: 3, completed: false, due: new Date(now.getTime() + 30 * 3600000).toISOString() }
    student.tasks = [exam]
    const plan = computePriorities(profile, student, computeMastery(student, student.subjects, now), now).plan
    const block = plan.find((p) => p.taskId === 'why_exam')!
    expect(block.factors.map((f) => f.label).slice(0, 3)).toEqual(['Deadline', 'Task type', 'Your priority'])
    expect(block.factors.slice(0, 3).map((f) => f.points)).toEqual([58, 70, 24])
    expect(block.factors.reduce((sum, f) => sum + (f.points ?? 0), 0)).toBe(block.score)
  })

  it('gives every plan block at least one factor', () => {
    const state = seedAppState()
    for (const id of ['maya', 'leo', 'aisha']) {
      const profile = state.profiles.find((p) => p.id === id)!
      const student = state.students[id]
      const plan = computePriorities(profile, student, computeMastery(student, student.subjects, now), now).plan
      for (const block of plan) expect(block.factors.length, block.title).toBeGreaterThan(0)
    }
  })

  it('explains the time budget in the same terms studyBudget uses', () => {
    const profile = structuredClone(seedAppState().profiles.find((p) => p.id === 'maya')!)
    profile.preferences.study.availableMinutes.fri = 90
    profile.preferences.study.dailyGoalMinutes = 60
    profile.preferences.study.preferredDays = ['mon']
    const lines = explainBudget(profile, now)
    expect(lines.some((l) => l.includes('lighter'))).toBe(true)
    expect(lines.at(-1)).toContain(minutesLabel(studyBudget(profile, now)))
    profile.preferences.study.preferredDays = ['fri']
    expect(explainBudget(profile, now).some((l) => l.includes('lighter'))).toBe(false)
  })
})

describe('"Start here" card', () => {
  it('ticks steps off from real data and hides when done or dismissed', () => {
    const fresh = emptyStudentData()
    expect(startHereSteps(fresh).map((s) => s.done)).toEqual([false, false, false])
    expect(showStartHere(fresh, false)).toBe(true)
    expect(showStartHere(fresh, true)).toBe(false)

    const maya = seedAppState().students.maya
    expect(startHereSteps(maya).every((s) => s.done)).toBe(true)
    expect(showStartHere(maya, false)).toBe(false)
  })

  it('stays for a signed-up student until they hide it, even when every step is done', () => {
    const maya = seedAppState().students.maya
    expect(showStartHere(maya, false, true)).toBe(true)
    expect(showStartHere(maya, true, true)).toBe(false)
  })
})

describe('completing tasks', () => {
  const base = (): Task => ({
    ...seedAppState().students.maya.tasks[0],
    id: 'weekly', recurrence: 'weekly', completed: false, completedAt: undefined, repeatOf: undefined,
    due: '2026-12-20T09:00:00.000Z',
  })
  let n = 0
  const makeId = () => `copy_${++n}`

  it('adds the next occurrence of a repeating task once, and removes it when un-ticked', () => {
    const done = toggleTaskInList([base()], 'weekly', makeId, now)!
    expect(done.tasks).toHaveLength(2)
    expect(done.nextCopy?.repeatOf).toBe('weekly')
    expect(done.nextCopy?.due).toBe('2026-12-27T09:00:00.000Z')

    const undone = toggleTaskInList(done.tasks, 'weekly', makeId, now)!
    expect(undone.tasks).toHaveLength(1)
    const redone = toggleTaskInList(undone.tasks, 'weekly', makeId, now)!
    expect(redone.tasks).toHaveLength(2)
  })

  it('never copies a one-off task and keeps a copy that was already completed', () => {
    const once = toggleTaskInList([{ ...base(), recurrence: 'none' }], 'weekly', makeId, now)!
    expect(once.tasks).toHaveLength(1)

    const done = toggleTaskInList([base()], 'weekly', makeId, now)!
    const copyDone = toggleTaskInList(done.tasks, done.nextCopy!.id, makeId, now)!
    const undoOriginal = toggleTaskInList(copyDone.tasks.filter((t) => t.id !== copyDone.nextCopy?.id), 'weekly', makeId, now)!
    expect(undoOriginal.tasks.some((t) => t.id === done.nextCopy!.id)).toBe(true)
  })

  it('gives no XP for finishing tasks, even through the on-time badge', () => {
    expect(ACHIEVEMENTS.find((a) => a.id === 'deadline_hero')?.xp).toBe(0)
  })
})
