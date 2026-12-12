import type { MasteryEntry, QuizAttempt, StudentData, Subject } from '../types'
import { clamp, round } from './utils'

/**
 * Mastery is a transparent, explainable estimate — not a permanent label.
 * Evidence = every answered question, weighted by:
 *  - recency (half-life of 30 days)
 *  - question difficulty
 *  - the number of answers available
 *
 * Fewer than 3 answers ⇒ null ("Not assessed yet"), because a single lucky
 * question should never define a learner.
 */
export const MIN_EVIDENCE = 3

interface Evidence {
  correct: boolean
  weight: number
  date: number
  difficulty: number
  recent: boolean
}

function recencyWeight(dateIso: string, now: number) {
  const ageDays = Math.max(0, (now - new Date(dateIso).getTime()) / 86400000)
  return 0.5 ** (ageDays / 30)
}

export function masteryFromEvidence(evidence: Evidence[]): { mastery: number | null; confidence: number; evidenceCount: number; trend: number } {
  if (evidence.length < MIN_EVIDENCE) {
    return { mastery: null, confidence: evidence.length / MIN_EVIDENCE * 0.4, evidenceCount: evidence.length, trend: 0 }
  }
  let weightedCorrect = 0
  let totalWeight = 0
  for (const e of evidence) {
    const difficultyWeight = 0.8 + e.difficulty * 0.2
    const w = e.weight * difficultyWeight
    weightedCorrect += (e.correct ? 1 : 0) * w
    totalWeight += w
  }
  const raw = totalWeight ? weightedCorrect / totalWeight : 0
  const recent = evidence.filter((e) => e.recent)
  const older = evidence.filter((e) => !e.recent)
  const recentAccuracy = recent.length ? recent.reduce((s, e) => s + (e.correct ? 1 : 0), 0) / recent.length : raw
  const olderAccuracy = older.length ? older.reduce((s, e) => s + (e.correct ? 1 : 0), 0) / older.length : raw
  const trend = Math.round((recentAccuracy - olderAccuracy) * 100)
  // Confidence grows with evidence but never pretends to be certainty.
  const confidence = clamp(0.25 + evidence.length * 0.07, 0, 0.95)
  const mastery = clamp(Math.round(raw * 100), 0, 100)
  return { mastery, confidence: round(confidence, 2), evidenceCount: evidence.length, trend }
}

export function computeMastery(student: StudentData, subjects: Subject[], now = new Date()): Record<string, MasteryEntry> {
  const topics = new Map<string, { topicName: string; subjectId: string; difficulty: 1 | 2 | 3 }>()
  for (const subject of subjects) {
    for (const chapter of subject.chapters) {
      for (const topic of chapter.topics) {
        topics.set(topic.key, { topicName: topic.name, subjectId: subject.id, difficulty: topic.difficulty })
      }
    }
  }

  const evidenceByTopic = new Map<string, Evidence[]>()
  const attempts = [...student.attempts].sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      const list = evidenceByTopic.get(answer.topicKey) ?? []
      const ageDays = (now.getTime() - new Date(attempt.completedAt).getTime()) / 86400000
      list.push({
        correct: answer.correct,
        weight: recencyWeight(attempt.completedAt, now.getTime()),
        date: new Date(attempt.completedAt).getTime(),
        difficulty: answer.difficulty,
        recent: ageDays <= 14,
      })
      evidenceByTopic.set(answer.topicKey, list)
    }
  }

  const next: Record<string, MasteryEntry> = {}
  for (const [key, meta] of topics) {
    const existing = student.mastery[key]
    if (existing?.source === 'manual') {
      next[key] = existing
      continue
    }
    const evidence = evidenceByTopic.get(key) ?? []
    const result = masteryFromEvidence(evidence)
    const lastPractised = evidence.length
      ? new Date(Math.max(...evidence.map((e) => e.date))).toISOString()
      : null
    next[key] = {
      topicKey: key,
      topicName: meta.topicName,
      subjectId: meta.subjectId,
      mastery: result.mastery,
      confidence: result.confidence,
      evidenceCount: result.evidenceCount,
      lastPractised,
      trend: result.trend,
      source: evidence.length ? 'quiz' : 'none',
    }
  }
  return next
}

export function setManualMastery(
  student: StudentData,
  subjects: Subject[],
  topicKey: string,
  value: number | null,
): Record<string, MasteryEntry> {
  const next = computeMastery(student, subjects)
  if (value === null) {
    if (next[topicKey]) next[topicKey] = { ...next[topicKey], source: 'none', mastery: null, confidence: 0, evidenceCount: 0 }
    return next
  }
  const meta = next[topicKey]
  if (meta) {
    next[topicKey] = {
      ...meta,
      mastery: clamp(Math.round(value), 0, 100),
      confidence: 1,
      source: 'manual',
      evidenceCount: Math.max(meta.evidenceCount, 3),
    }
  }
  return next
}

export function weakTopics(mastery: Record<string, MasteryEntry>, limit = 5): MasteryEntry[] {
  return Object.values(mastery)
    .filter((m) => m.mastery !== null)
    .sort((a, b) => (a.mastery ?? 100) - (b.mastery ?? 100))
    .slice(0, limit)
}

export function strongTopics(mastery: Record<string, MasteryEntry>, limit = 5): MasteryEntry[] {
  return Object.values(mastery)
    .filter((m) => m.mastery !== null)
    .sort((a, b) => (b.mastery ?? 0) - (a.mastery ?? 0))
    .slice(0, limit)
}

export function dueRevisionTopics(mastery: Record<string, MasteryEntry>, now = new Date(), limit = 5): MasteryEntry[] {
  return Object.values(mastery)
    .filter((m) => m.mastery !== null)
    .filter((m) => {
      if (!m.lastPractised) return true
      const days = (now.getTime() - new Date(m.lastPractised).getTime()) / 86400000
      // Spaced repetition: stronger memories can wait longer, weak ones return sooner.
      const interval = m.mastery !== null ? Math.max(3, Math.round(m.mastery / 8)) : 3
      return days > interval
    })
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))
    .slice(0, limit)
}

export function subjectMastery(subject: Subject, mastery: Record<string, MasteryEntry>): { value: number | null; assessed: number; total: number } {
  const keys = subject.chapters.flatMap((c) => c.topics.map((t) => t.key))
  const assessed = keys.map((k) => mastery[k]).filter((m) => m && m.mastery !== null)
  const total = keys.length
  if (!assessed.length) return { value: null, assessed: 0, total }
  return {
    value: Math.round(assessed.reduce((s, m) => s + (m.mastery ?? 0), 0) / assessed.length),
    assessed: assessed.length,
    total,
  }
}

export function subjectAccuracy(attempts: QuizAttempt[], subjectId: string): number | null {
  const relevant = attempts.filter((a) => a.subjectId === subjectId)
  if (!relevant.length) return null
  const correct = relevant.reduce((s, a) => s + a.score, 0)
  const total = relevant.reduce((s, a) => s + a.total, 0)
  return total ? Math.round((correct / total) * 100) : null
}
