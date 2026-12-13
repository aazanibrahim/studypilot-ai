import type { MasteryEntry, Profile, StudentData, StudySession, Subject, Task } from '../types'
import { clamp, minutesLabel, round } from './utils'
import { dueRevisionTopics, weakTopics } from './mastery'

/** One reason behind a plan block, shown in "Why this?". Points are the score the factor added. */
export interface PlanFactor {
  label: string
  detail: string
  points?: number
}

export interface PlanItem {
  id: string
  kind: 'task' | 'revision' | 'stretch' | 'baseline'
  title: string
  subjectId: string | null
  subjectName: string
  color: string
  minutes: number
  reason: string
  topicKey?: string
  taskId?: string
  mastery?: number | null
  score: number
  factors: PlanFactor[]
}

export interface SubjectPriority {
  subjectId: string
  subjectName: string
  color: string
  score: number
  reasons: string[]
  weakestTopic?: string
  mastery: number | null
}

export interface PriorityResult {
  plan: PlanItem[]
  subjects: SubjectPriority[]
  budget: number
  allocated: number
  nextTask: Task | null
  topWeak: MasteryEntry[]
}

const TYPE_WEIGHT: Record<Task['type'], number> = {
  exam: 70,
  test: 50,
  assignment: 28,
  homework: 22,
  revision: 12,
}

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function studyBudget(profile: Profile, now = new Date()): number {
  const prefs = profile.preferences.study
  const key = DAY_KEYS[now.getDay()]
  const available = prefs.availableMinutes[key] ?? 0
  // Never plan more than the learner's own daily goal, even if they have a
  // wide open evening. A non-preferred study day receives a lighter plan while
  // still protecting truly urgent deadlines.
  const preferred = prefs.preferredDays.includes(key)
  const planned = Math.min(available, prefs.dailyGoalMinutes)
  return Math.max(10, Math.round(preferred ? planned : planned * 0.6))
}

const DAY_NAMES: Record<string, string> = { sun: 'Sundays', mon: 'Mondays', tue: 'Tuesdays', wed: 'Wednesdays', thu: 'Thursdays', fri: 'Fridays', sat: 'Saturdays' }

/** Plain-language explanation of how today's study budget was chosen (mirrors studyBudget). */
export function explainBudget(profile: Profile, now = new Date()): string[] {
  const prefs = profile.preferences.study
  const key = DAY_KEYS[now.getDay()]
  const available = prefs.availableMinutes[key] ?? 0
  const lines = [
    `You said you have ${minutesLabel(available)} free on ${DAY_NAMES[key]}.`,
    `Your daily goal is ${minutesLabel(prefs.dailyGoalMinutes)}, and the plan never asks for more than that.`,
  ]
  if (!prefs.preferredDays.includes(key)) lines.push('Today is not one of your preferred study days, so the plan is about 40% lighter.')
  lines.push(`That gives a ${minutesLabel(studyBudget(profile, now))} window today.`)
  return lines
}

const TYPE_DETAIL: Record<Task['type'], string> = {
  exam: 'Exams count most: the date cannot move.',
  test: 'Tests count a lot: the date cannot move.',
  assignment: 'Assignments count a medium amount.',
  homework: 'Homework counts a medium amount.',
  revision: 'Self-set revision counts least.',
}

const PRIORITY_DETAIL: Record<Task['priority'], string> = {
  1: 'You marked it low priority.',
  2: 'You marked it normal priority.',
  3: 'You marked it high priority.',
}

export function taskUrgency(task: Task, now = new Date()): { score: number; reason: string } {
  const due = new Date(task.due).getTime()
  const hours = (due - now.getTime()) / 3600000
  if (hours < 0) return { score: 95, reason: 'This is overdue — clearing it reduces stress.' }
  if (hours < 6) return { score: 88, reason: `Due in ${Math.max(1, Math.round(hours))} hours.` }
  if (hours < 24) return { score: 72, reason: 'Due today or overnight.' }
  if (hours < 48) return { score: 58, reason: 'Due tomorrow.' }
  if (hours < 72) return { score: 46, reason: 'Due within three days.' }
  if (hours < 168) return { score: 30, reason: 'Due this week.' }
  return { score: 12, reason: 'Upcoming deadline.' }
}

function subjectColor(subjects: Subject[], id: string | null) {
  return subjects.find((s) => s.id === id)?.color ?? 'var(--primary)'
}

function taskReason(task: Task, subject: Subject | undefined, mastery: number | null): string {
  const urgency = taskUrgency(task)
  const parts = [urgency.reason]
  if (task.type === 'exam' || task.type === 'test') parts.push('Exam-style work is weighted heavily because deadlines cannot move.')
  if (mastery !== null && mastery < 60) parts.push(`${subject?.name ?? 'This subject'} mastery is ${mastery}% — this task doubles as targeted practice.`)
  if (task.priority === 3) parts.push('You marked this as high priority.')
  return parts.join(' ')
}

export function computePriorities(profile: Profile, student: StudentData, mastery: Record<string, MasteryEntry>, now = new Date()): PriorityResult {
  const subjects = student.subjects
  const budget = studyBudget(profile, now)
  const openTasks = student.tasks.filter((t) => !t.completed)
  const aiPrefs = profile.preferences.ai
  const rawWeak = aiPrefs.adaptive ? weakTopics(mastery, 8) : []
  const weak = aiPrefs.weakFirst ? rawWeak : [...rawWeak].sort((a, b) => a.subjectId.localeCompare(b.subjectId))
  const manualWeak = new Set(profile.preferences.study.weakTopicKeys)
  const weakKeys = new Set(weak.map((w) => w.topicKey))
  const revisionDue = aiPrefs.adaptive ? dueRevisionTopics(mastery, now, 8) : []
  const preferredSubjects = new Set(profile.preferences.study.preferredSubjects)
  const pace = profile.preferences.study.subjectDifficulty
  const revisionMinutes = pace === 'gentle' ? 15 : pace === 'challenging' ? 30 : 25
  const revisionVerb = profile.preferences.study.learningStyles.includes('reading') ? 'Read & annotate' : profile.preferences.study.learningStyles.includes('visual') ? 'Diagram & recall' : 'Revise'
  const plan: PlanItem[] = []
  let allocated = 0

  const tasksScored = openTasks
    .map((task) => {
      const urgency = taskUrgency(task, now)
      const factors: PlanFactor[] = [
        { label: 'Deadline', detail: urgency.reason, points: urgency.score },
        { label: 'Task type', detail: TYPE_DETAIL[task.type], points: TYPE_WEIGHT[task.type] },
        { label: 'Your priority', detail: PRIORITY_DETAIL[task.priority], points: task.priority * 8 },
      ]
      if (preferredSubjects.has(task.subjectId)) factors.push({ label: 'Favourite subject', detail: 'You listed this as a preferred subject.', points: 6 })
      return { task, factors, score: factors.reduce((sum, f) => sum + (f.points ?? 0), 0) }
    })
    .sort((a, b) => b.score - a.score)

  const nextTask = tasksScored[0]?.task ?? null

  // 1. Deadline-driven work. Reserve some room for retrieval practice when the
  // learner has evidence-backed weak topics, so an urgent task does not erase
  // every other learning need for the day.
  const hasRevisionNeeds = weak.length > 0 || manualWeak.size > 0 || revisionDue.length > 0
  const reserve = hasRevisionNeeds && budget >= 35 ? Math.min(15, Math.round(budget * 0.25)) : 0
  const taskCap = Math.max(10, budget - reserve)
  for (const { task, score, factors } of tasksScored) {
    if (plan.filter((p) => p.kind === 'task').length >= 3) break
    if (score < 35) continue
    const subject = subjects.find((s) => s.id === task.subjectId)
    const master = subject
      ? round(
          subject.chapters
            .flatMap((c) => c.topics)
            .map((t) => mastery[t.key]?.mastery)
            .filter((v): v is number => typeof v === 'number')
            .reduce((s, v, _, arr) => s + v / arr.length, 0) || 0,
          0,
        )
      : null
    const minutes = clamp(
      task.type === 'exam' ? Math.min(75, Math.max(30, task.estMinutes * 0.5)) : task.type === 'test' ? Math.min(60, task.estMinutes) : Math.min(50, task.estMinutes),
      10,
      Math.max(10, taskCap - allocated),
    )
    if (minutes <= 0) break
    plan.push({
      id: `plan_task_${task.id}`,
      kind: 'task',
      title: task.title,
      subjectId: task.subjectId,
      subjectName: subject?.name ?? 'General',
      color: subjectColor(subjects, task.subjectId),
      minutes,
      reason: taskReason(task, subject, master || null),
      taskId: task.id,
      mastery: master || null,
      score: Math.round(score),
      factors: master && master < 60
        ? [...factors, { label: 'Subject mastery', detail: `${subject?.name ?? 'This subject'} is at ${master}%, so this work doubles as practice.` }]
        : factors,
    })
    allocated += minutes
    if (allocated >= taskCap) break
  }

  // 2. Weak topic revision, strongest signal first.
  for (const topic of [...weak, ...revisionDue]) {
    if (allocated >= budget) break
    if (plan.some((p) => p.topicKey === topic.topicKey)) continue
    const subject = subjects.find((s) => s.id === topic.subjectId)
    if (!subject) continue
    const isManual = manualWeak.has(topic.topicKey)
    const low = topic.mastery !== null && topic.mastery < 65
    if (!low && !isManual && !revisionDue.includes(topic)) continue
    const minutes = clamp(budget - allocated, 0, revisionMinutes)
    if (minutes < 8) break
    plan.push({
      id: `plan_rev_${topic.topicKey}`,
      kind: 'revision',
      title: `${revisionVerb}: ${topic.topicName}`,
      subjectId: topic.subjectId,
      subjectName: subject.name,
      color: subject.color,
      minutes,
      reason:
        topic.mastery === null
          ? 'There is not enough evidence yet. A short baseline quiz lets StudyPilot personalise this topic honestly.'
          : isManual
            ? 'You flagged this topic yourself, so it stays in the plan until your own confidence changes.'
            : `${topic.topicName} mastery is ${topic.mastery}%${topic.trend < 0 ? ' and trending down' : topic.trend > 0 ? ' but not secure yet' : ''}. ${revisionDue.includes(topic) ? 'It is also due for spaced revision.' : 'A short revisit is the highest-value use of this slot.'}`,
      topicKey: topic.topicKey,
      mastery: topic.mastery,
      score: Math.round(100 - (topic.mastery ?? 40)),
      factors: [
        topic.mastery === null
          ? { label: 'Not enough evidence', detail: 'Fewer than 3 answers so far. StudyPilot will not guess a score.', points: 60 }
          : { label: 'Gap to mastery', detail: `${topic.mastery}% from ${topic.evidenceCount} answers. Lower mastery means a higher score.`, points: Math.round(100 - topic.mastery) },
        ...(topic.trend < 0 ? [{ label: 'Trend', detail: 'Your recent answers on this topic were weaker.' }] : []),
        ...(revisionDue.includes(topic) ? [{ label: 'Spaced revision', detail: 'It has been a while since you practised it, and memory fades.' }] : []),
        ...(isManual ? [{ label: 'You flagged it', detail: 'You marked this topic as one you find hard.' }] : []),
      ],
    })
    allocated += minutes
    weakKeys.add(topic.topicKey)
  }

  // 3. Keep a mastered topic warm (spaced repetition, lower priority).
  if (pace !== 'gentle' && allocated < budget - 10) {
    const strongDue = Object.values(mastery)
      .filter((m) => m.mastery !== null && m.mastery >= 70 && m.lastPractised)
      .filter((m) => (now.getTime() - new Date(m.lastPractised!).getTime()) / 86400000 > 14)
      .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))[0]
    if (strongDue) {
      const subject = subjects.find((s) => s.id === strongDue.subjectId)
      if (subject) {
        const minutes = clamp(budget - allocated, 0, 20)
        plan.push({
          id: `plan_stretch_${strongDue.topicKey}`,
          kind: 'stretch',
          title: `Keep ${strongDue.topicName} warm`,
          subjectId: strongDue.subjectId,
          subjectName: subject.name,
          color: subject.color,
          minutes,
          reason: `You have strong evidence here (${strongDue.mastery}%). A brief spiral review keeps it from fading without crowding out weaker topics.`,
          topicKey: strongDue.topicKey,
          mastery: strongDue.mastery,
          score: 30,
          factors: [
            { label: 'Strong topic', detail: `${strongDue.mastery}% mastery: you know this well.` },
            { label: 'Last practised', detail: `${Math.floor((now.getTime() - new Date(strongDue.lastPractised!).getTime()) / 86400000)} days ago. A quick review stops it fading.` },
          ],
        })
        allocated += minutes
      }
    }
  }

  // 4. Baseline check for a subject with no evidence at all.
  if (allocated < budget - 10 && plan.length < 2) {
    const unassessed = Object.values(mastery).find((m) => m.mastery === null)
    if (unassessed) {
      const subject = subjects.find((s) => s.id === unassessed.subjectId)
      if (subject) {
        plan.push({
          id: `plan_baseline_${unassessed.topicKey}`,
          kind: 'baseline',
          title: `Baseline check: ${unassessed.topicName}`,
          subjectId: unassessed.subjectId,
          subjectName: subject.name,
          color: subject.color,
          minutes: clamp(budget - allocated, 0, 15),
          reason: 'StudyPilot will not guess a mastery score. This quick check replaces "unknown" with real evidence.',
          topicKey: unassessed.topicKey,
          mastery: null,
          score: 25,
          factors: [{ label: 'No evidence yet', detail: `You have not answered any questions on ${unassessed.topicName}. A short check gives the plan real data.` }],
        })
        allocated += clamp(budget - allocated, 0, 15)
      }
    }
  }

  const subjectMap = new Map<string, SubjectPriority>()
  for (const subject of subjects) {
    const subjectTopics = subject.chapters.flatMap((c) => c.topics)
    const assessed = subjectTopics.map((t) => mastery[t.key]).filter((m) => m && m.mastery !== null) as MasteryEntry[]
    const avg = assessed.length ? Math.round(assessed.reduce((s, m) => s + (m.mastery ?? 0), 0) / assessed.length) : null
    const subjectTasks = openTasks.filter((t) => t.subjectId === subject.id)
    const urgency = Math.max(0, ...subjectTasks.map((t) => taskUrgency(t, now).score))
    const subjectGrades = student.grades.filter((g) => g.subjectId === subject.id)
    const gradeAvg = subjectGrades.length ? Math.round(subjectGrades.reduce((s, g) => s + (g.score / Math.max(1, g.max)) * 100, 0) / subjectGrades.length) : null
    const reasons: string[] = []
    if (urgency > 40) reasons.push('A deadline in this subject is close.')
    if (avg !== null && avg < 65) reasons.push(`Average topic mastery is ${avg}% — practice should focus here.`)
    if (gradeAvg !== null && gradeAvg < 65) reasons.push(`Recorded grades average ${gradeAvg}%, which reinforces the priority.`)
    if (!assessed.length) reasons.push('Not assessed yet — a baseline quiz is needed.')
    const weakest = assessed.sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))[0]
    if (weakest) reasons.push(`Weakest topic: ${weakest.topicName} (${weakest.mastery}%).`)
    const score = Math.round(urgency * 0.7 + (avg === null ? 30 : 100 - avg) * 0.5 + (gradeAvg === null ? 0 : (100 - gradeAvg) * 0.12) + subject.difficulty * 5 + (preferredSubjects.has(subject.id) ? 8 : 0))
    if (reasons.length) {
      subjectMap.set(subject.id, {
        subjectId: subject.id,
        subjectName: subject.name,
        color: subject.color,
        score,
        reasons,
        weakestTopic: weakest?.topicName,
        mastery: avg,
      })
    }
  }
  const subjectRanking = [...subjectMap.values()].sort((a, b) => b.score - a.score)

  return {
    plan,
    subjects: subjectRanking,
    budget,
    allocated,
    nextTask,
    topWeak: weak,
  }
}

export function studyStreak(sessions: StudySession[], now = new Date()): number {
  const days = new Set(sessions.map((s) => new Date(s.date).toDateString()))
  if (!days.size) return 0
  const cursor = new Date(now)
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(cursor.toDateString())) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function weeklyStudyMinutes(sessions: StudySession[], now = new Date()): number {
  const start = new Date(now)
  start.setDate(start.getDate() - 6)
  start.setHours(0, 0, 0, 0)
  return sessions
    .filter((s) => {
      const d = new Date(s.date)
      return d >= start && d <= now
    })
    .reduce((sum, s) => sum + s.minutes, 0)
}

export function planSummary(plan: PlanItem[]): string {
  if (!plan.length) return 'No blocks yet'
  return `${plan.length} ${plan.length === 1 ? 'block' : 'blocks'} · ${minutesLabel(plan.reduce((s, p) => s + p.minutes, 0))}`
}
