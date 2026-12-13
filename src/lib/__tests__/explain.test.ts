import { describe, expect, it } from 'vitest'
import type { Task } from '../../types'
import { seedAppState, emptyStudentData } from '../../data/seed'
import { computeMastery } from '../mastery'
import { computePriorities, explainBudget, studyBudget } from '../priority'
import { minutesLabel } from '../utils'
import { showStartHere, startHereSteps } from '../startHere'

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
})
