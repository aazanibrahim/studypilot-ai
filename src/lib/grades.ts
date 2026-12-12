import type { GradeEntry, StudyPrefs, Subject } from '../types'
import { average, clamp, round } from './utils'

export function gradePercent(entry: GradeEntry): number {
  if (!entry.max) return 0
  return (entry.score / entry.max) * 100
}

export function weightedAverage(entries: GradeEntry[]): number | null {
  if (!entries.length) return null
  const totalWeight = entries.reduce((s, e) => s + (e.weight ?? 1), 0)
  if (!totalWeight) return null
  return entries.reduce((s, e) => s + gradePercent(e) * (e.weight ?? 1), 0) / totalWeight
}

export function letterGrade(percent: number, bounds: StudyPrefs['boundaries']): string {
  if (percent >= bounds.A) return 'A'
  if (percent >= bounds.B) return 'B'
  if (percent >= bounds.C) return 'C'
  if (percent >= bounds.D) return 'D'
  return 'E'
}

export interface Prediction {
  subjectId: string | null
  current: number | null
  predicted: number | null
  confidence: 'low' | 'medium' | 'high'
  slopePerWeek: number
  method: string
  sampleSize: number
}

/**
 * A deliberately simple, explainable prediction: a weighted least-squares
 * trend over the learner's recorded grades, extended two weeks forward.
 * It is an estimate only. Fewer than 3 grades → low confidence.
 */
export function predictGrade(entries: GradeEntry[], subjectId: string | null): Prediction {
  const relevant = entries
    .filter((e) => (subjectId ? e.subjectId === subjectId : true))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  const current = weightedAverage(relevant)
  if (relevant.length < 2 || current === null) {
    return {
      subjectId,
      current: current === null ? null : round(current, 1),
      predicted: null,
      confidence: 'low',
      slopePerWeek: 0,
      method: 'At least two recorded grades are needed before a trend can be estimated.',
      sampleSize: relevant.length,
    }
  }
  const t0 = new Date(relevant[0].date).getTime()
  const points = relevant.map((e) => ({
    x: (new Date(e.date).getTime() - t0) / (7 * 86400000),
    y: gradePercent(e),
    w: e.weight ?? 1,
  }))
  const sw = points.reduce((s, p) => s + p.w, 0)
  const mx = points.reduce((s, p) => s + p.x * p.w, 0) / sw
  const my = points.reduce((s, p) => s + p.y * p.w, 0) / sw
  const numerator = points.reduce((s, p) => s + p.w * (p.x - mx) * (p.y - my), 0)
  const denominator = points.reduce((s, p) => s + p.w * (p.x - mx) ** 2, 0)
  const slope = denominator ? numerator / denominator : 0
  const lastX = points[points.length - 1].x
  const trendAtNow = my + slope * (lastX - mx)
  const predicted = clamp(trendAtNow + slope * 2, 0, 100)
  const confidence = relevant.length >= 5 ? 'high' : relevant.length >= 3 ? 'medium' : 'low'
  return {
    subjectId,
    current: round(current, 1),
    predicted: round(predicted, 1),
    confidence,
    slopePerWeek: round(slope, 2),
    method: 'Weighted least-squares trend estimate across recorded assessments, projected two weeks forward. Grades are only one signal — this is not a guaranteed outcome.',
    sampleSize: relevant.length,
  }
}

export function subjectGradeAverage(entries: GradeEntry[], subject: Subject): number | null {
  return weightedAverage(entries.filter((e) => e.subjectId === subject.id))
}

export function overallAverage(entries: GradeEntry[]): number | null {
  return weightedAverage(entries)
}

export function gradeSpread(entries: GradeEntry[]): { highest: number | null; lowest: number | null; average: number | null } {
  const percents = entries.map(gradePercent)
  if (!percents.length) return { highest: null, lowest: null, average: null }
  return { highest: Math.max(...percents), lowest: Math.min(...percents), average: average(percents) }
}
