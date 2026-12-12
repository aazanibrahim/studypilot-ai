import type { MasteryEntry, Profile, StudentData } from '../types'
import { averageAccuracy } from './ai'
import { overallAverage } from './grades'
import { weakTopics, strongTopics, subjectMastery } from './mastery'
import { studyStreak } from './priority'
import { addDays, minutesLabel, relativeDay } from './utils'

export interface ParentSummary {
  headline: string
  wins: string[]
  attention: string[]
  suggestions: string[]
  metrics: {
    weekMinutes: number
    taskCompletion: number
    accuracy: number | null
    avgGrade: number | null
    streak: number
    openTasks: number
    overdue: number
    dueCards: number
  }
  strength: MasteryEntry | null
  focus: MasteryEntry | null
  nextExam: StudentData['tasks'][number] | null
  generatedNote: string
}

export function buildParentSummary(child: Profile, data: StudentData, now = new Date()): ParentSummary {
  const weekStart = addDays(now, -6)
  const weekMinutes = data.sessions.filter((s) => new Date(s.date) >= weekStart).reduce((sum, s) => sum + s.minutes, 0)
  const completedThisWeek = data.tasks.filter((t) => t.completed && t.completedAt && new Date(t.completedAt) >= weekStart).length
  const open = data.tasks.filter((t) => !t.completed)
  const overdue = open.filter((t) => new Date(t.due).getTime() < now.getTime())
  const completion = data.tasks.length ? Math.round((data.tasks.filter((t) => t.completed).length / data.tasks.length) * 100) : 0
  const accuracy = averageAccuracy(data)
  const avgGrade = overallAverage(data.grades)
  const streak = studyStreak(data.sessions, now)
  const weak = weakTopics(data.mastery, 3)
  const strong = strongTopics(data.mastery, 2)
  const nextExam = open.filter((t) => t.type === 'test' || t.type === 'exam').sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())[0] ?? null
  const dueCards = data.flashcards.filter((c) => new Date(c.due).getTime() <= now.getTime()).length
  const strongestSubject = data.subjects.map((s) => ({ name: s.name, m: subjectMastery(s, data.mastery).value })).filter((s) => s.m !== null).sort((a, b) => (b.m ?? 0) - (a.m ?? 0))[0]
  const weakestSubject = data.subjects.map((s) => ({ name: s.name, m: subjectMastery(s, data.mastery).value })).filter((s) => s.m !== null).sort((a, b) => (a.m ?? 0) - (b.m ?? 0))[0]

  const wins: string[] = []
  if (completedThisWeek) wins.push(`${completedThisWeek} task${completedThisWeek > 1 ? 's' : ''} completed this week.`)
  if (weekMinutes) wins.push(`${minutesLabel(weekMinutes)} of study logged.`)
  if (streak >= 3) wins.push(`A ${streak}-day study streak is building real consistency.`)
  if (strong[0]) wins.push(`Strongest evidence: ${strong[0].topicName} (${strong[0].mastery}%).`)
  if (strongestSubject) wins.push(`${strongestSubject.name} is currently the strongest subject (${strongestSubject.m}% mastery).`)
  if (!wins.length) wins.push('There is limited activity this week — a small, calm start is still a start.')

  const attention: string[] = []
  if (overdue.length) attention.push(`${overdue.length} task${overdue.length > 1 ? 's are' : ' is'} overdue: ${overdue.slice(0, 2).map((t) => t.title).join(', ')}.`)
  if (weak[0]) attention.push(`${weak[0].topicName} has ${weak[0].mastery}% evidence-backed mastery and is due for practice.`)
  if (weakestSubject && (weakestSubject.m ?? 100) < 65) attention.push(`${weakestSubject.name} is the area where a little support would help most.`)
  if (nextExam) attention.push(`${nextExam.title} is due ${relativeDay(nextExam.due, now)}.`)
  if (accuracy !== null && accuracy < 70) attention.push(`Recent quiz accuracy is ${accuracy}%; reviewing mistakes would help more than rereading.`)
  if (!attention.length) attention.push('No urgent academic flags in the current evidence. Keep the routine steady.')

  const suggestions: string[] = []
  if (weak[0]) suggestions.push(`Ask ${child.displayName.split(' ')[0]} to explain ${weak[0].topicName} aloud for two minutes, then check the notes together.`)
  if (dueCards) suggestions.push(`There are ${dueCards} flashcards due. A five-minute review is enough — short and regular beats long and rare.`)
  if (overdue.length) suggestions.push('Help break the first overdue task into one 15-minute step rather than discussing the whole backlog.')
  suggestions.push('Ask what felt hardest, not only what score they got. Process questions protect confidence.')
  suggestions.push('Protect a consistent study window and a screen-free break. Sleep matters more than last-minute cramming.')

  const headline = overdue.length ? 'A nudge, not a push' : (accuracy !== null && accuracy >= 80 ? 'Steady progress with strong retrieval' : 'A calm, capable week in progress')
  return {
    headline,
    wins,
    attention,
    suggestions,
    metrics: { weekMinutes, taskCompletion: completion, accuracy, avgGrade, streak, openTasks: open.length, overdue: overdue.length, dueCards },
    strength: strong[0] ?? null,
    focus: weak[0] ?? null,
    nextExam,
    generatedNote: 'This summary is generated offline from the child’s shared demonstration study data using fixed rules. It is not a live AI prediction and not a clinical or diagnostic judgement.',
  }
}

export function parentReportRows(data: StudentData) {
  return data.subjects.map((s) => {
    const m = subjectMastery(s, data.mastery)
    const grades = data.grades.filter((g) => g.subjectId === s.id)
    const avg = grades.length ? Math.round(grades.reduce((sum, g) => sum + (g.score / g.max) * 100, 0) / grades.length) : null
    const attempts = data.attempts.filter((a) => a.subjectId === s.id)
    const acc = attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length) : null
    const sessions = data.sessions.filter((x) => x.subjectId === s.id).reduce((sum, x) => sum + x.minutes, 0)
    return { id: s.id, name: s.name, color: s.color, mastery: m.value, grade: avg, accuracy: acc, minutes: sessions }
  })
}
