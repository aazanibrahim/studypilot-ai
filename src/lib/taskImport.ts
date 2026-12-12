import type { Task, TaskType } from '../types'
import { addDays, dateKey } from './utils'

export interface TaskImportSubject {
  id: string
  name: string
  key?: string
}

export interface TaskImportDefaults {
  subjects: TaskImportSubject[]
  defaultSubjectId: string
  defaultDue: string
  defaultType: TaskType
  reminders: number[]
  now?: Date
}

export interface ImportedTaskDraft {
  id: string
  title: string
  description: string
  subjectId: string
  type: TaskType
  due: string
  start?: string
  estMinutes: number
  priority: 1 | 2 | 3
  recurrence: Task['recurrence']
  reminders: number[]
  warnings: string[]
}

export const TASK_TYPES: TaskType[] = ['homework', 'assignment', 'test', 'exam', 'revision']
const TYPE_WORDS: Record<TaskType, string[]> = {
  homework: ['homework', 'home work', 'quiz', 'practice', 'worksheet', 'exercise'],
  assignment: ['assignment', 'essay', 'project', 'coursework', 'report'],
  test: ['test', 'assessment', 'mock test', 'class test'],
  exam: ['exam', 'examination', 'mock exam', 'final'],
  revision: ['revision', 'revise', 'review', 'study'],
}

const SUBJECT_ALIASES: Record<string, string[]> = {
  mathematics: ['math', 'maths', 'mathematics', 'algebra', 'geometry'],
  english: ['english', 'eng', 'ela', 'reading', 'writing'],
  science: ['science', 'sci'],
  history: ['history', 'hist'],
  geography: ['geography', 'geog'],
  computing: ['computing', 'computer science', 'cs', 'ict', 'coding'],
  biology: ['biology', 'bio'],
  chemistry: ['chemistry', 'chem'],
  physics: ['physics', 'phys'],
  spanish: ['spanish', 'español', 'esp'],
  literature: ['literature', 'lit'],
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function tempId() {
  return `import_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

function cleanTitle(value: string) {
  return value
    .replace(/^[-*•]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTime(text: string): { hours: number; minutes: number; matched: string } | null {
  const ampm = text.match(/\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i)
  if (ampm) {
    let hours = Number(ampm[1]) % 12
    if (ampm[3].toLowerCase() === 'pm') hours += 12
    return { hours, minutes: Number(ampm[2] ?? 0), matched: ampm[0] }
  }
  const twentyFour = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
  if (twentyFour && !/^\d{4}-/.test(text)) {
    return { hours: Number(twentyFour[1]), minutes: Number(twentyFour[2]), matched: twentyFour[0] }
  }
  return null
}

function buildDue(base: Date, hour = 18, minute = 0): string {
  const d = new Date(base)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

/** Extracts a human-written date/time phrase. It never requires a particular format. */
export function parseDuePhrase(input: string, now = new Date()): { due: string; matched: string } | null {
  const text = input.trim()
  if (!text) return null

  if (/\bnext week\b/i.test(text)) {
    const time = extractTime(text)
    return { due: buildDue(addDays(now, 7), time?.hours ?? 18, time?.minutes ?? 0), matched: text.match(/\bnext week\b/i)![0] }
  }
  if (/\btomorrow\b/i.test(text)) {
    const time = extractTime(text)
    return { due: buildDue(addDays(now, 1), time?.hours ?? 18, time?.minutes ?? 0), matched: text.match(/\btomorrow\b/i)![0] }
  }
  if (/\btoday\b/i.test(text)) {
    const time = extractTime(text)
    return { due: buildDue(now, time?.hours ?? 18, time?.minutes ?? 0), matched: text.match(/\btoday\b/i)![0] }
  }

  const iso = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):([0-5]\d))?\b/)
  if (iso) {
    const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), Number(iso[4] ?? 18), Number(iso[5] ?? 0), 0, 0)
    if (!Number.isNaN(date.getTime())) return { due: date.toISOString(), matched: iso[0] }
  }

  const numeric = text.match(/\b(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](\d{2,4}))?(?:[,\s]*(?:at\s*)?(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?)?\b/i)
  if (numeric) {
    let day = Number(numeric[1])
    let month = Number(numeric[2]) - 1
    if (day <= 12 && month >= 12) {
      // tolerate MM/DD only when the supposed month is impossible as a day
      const swap = day
      day = month + 1
      month = swap - 1
    }
    let year = numeric[3] ? Number(numeric[3]) : now.getFullYear()
    if (year < 100) year += 2000
    let hours = numeric[4] ? Number(numeric[4]) : 18
    const minutes = numeric[5] ? Number(numeric[5]) : 0
    if (numeric[6]?.toLowerCase() === 'pm' && hours < 12) hours += 12
    if (numeric[6]?.toLowerCase() === 'am' && hours === 12) hours = 0
    const date = new Date(year, month, day, hours, minutes, 0, 0)
    if (!Number.isNaN(date.getTime()) && date.getMonth() === month) {
      if (!numeric[3] && date.getTime() < now.getTime() - 30 * 86400000) date.setFullYear(year + 1)
      return { due: date.toISOString(), matched: numeric[0] }
    }
  }

  const monthName = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?/i)
  if (monthName) {
    const month = MONTHS.indexOf(monthName[1].toLowerCase().slice(0, 3))
    let year = monthName[3] ? Number(monthName[3]) : now.getFullYear()
    const time = extractTime(text)
    const date = new Date(year, month, Number(monthName[2]), time?.hours ?? 18, time?.minutes ?? 0, 0, 0)
    if (!Number.isNaN(date.getTime())) {
      if (!monthName[3] && date.getTime() < now.getTime() - 30 * 86400000) date.setFullYear(++year)
      return { due: date.toISOString(), matched: monthName[0] }
    }
  }
  return null
}

function parseMinutes(text: string): { minutes: number; matched: string } | null {
  const hours = text.match(/\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i)
  if (hours) return { minutes: Math.round(Number(hours[1]) * 60), matched: hours[0] }
  const mins = text.match(/\b(\d{1,3})\s*(?:minutes?|mins?|m)\b/i)
  if (mins) return { minutes: Number(mins[1]), matched: mins[0] }
  return null
}

function detectType(text: string, fallback: TaskType): { type: TaskType; matched: string } {
  const lower = text.toLowerCase()
  for (const type of TASK_TYPES) {
    for (const word of TYPE_WORDS[type]) {
      const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      const match = lower.match(re)
      if (match) return { type, matched: match[0] }
    }
  }
  return { type: fallback, matched: '' }
}

function exactType(text: string): TaskType | null {
  const lower = text.trim().toLowerCase()
  for (const type of TASK_TYPES) {
    if (type === lower || TYPE_WORDS[type].includes(lower)) return type
  }
  return null
}

function subjectAliases(subject: TaskImportSubject): string[] {
  const base = subject.key ? SUBJECT_ALIASES[subject.key] ?? [] : SUBJECT_ALIASES[subject.name.toLowerCase()] ?? []
  return [subject.name, subject.key ?? '', ...base].filter(Boolean).map((s) => s.toLowerCase())
}

function detectSubject(text: string, subjects: TaskImportSubject[], fallbackId: string): { subjectId: string; matched: string } {
  const lower = text.toLowerCase()
  let best: { subjectId: string; matched: string; length: number } | null = null
  for (const subject of subjects) {
    for (const alias of subjectAliases(subject)) {
      if (!alias) continue
      const index = lower.indexOf(alias)
      if (index >= 0 && (!best || alias.length > best.length)) {
        best = { subjectId: subject.id, matched: text.slice(index, index + alias.length), length: alias.length }
      }
    }
  }
  return best ? { subjectId: best.subjectId, matched: best.matched } : { subjectId: fallbackId, matched: '' }
}

function exactSubject(text: string, subjects: TaskImportSubject[]): TaskImportSubject | null {
  const lower = text.trim().toLowerCase()
  return subjects.find((s) => subjectAliases(s).some((alias) => alias === lower)) ?? null
}

function detectPriority(text: string): 1 | 2 | 3 | null {
  const lower = text.toLowerCase()
  if (/\b(urgent|high priority|very important|critical|asap)\b/.test(lower)) return 3
  if (/\b(low priority|optional|when you can)\b/.test(lower)) return 1
  return null
}

function clampMinutes(value: number | undefined, fallback = 30) {
  if (!Number.isFinite(value)) return fallback
  return Math.max(5, Math.min(480, Math.round(value!)))
}

function finaliseDraft(draft: Omit<ImportedTaskDraft, 'warnings'>, now: Date): ImportedTaskDraft {
  const warnings: string[] = []
  if (!draft.title.trim()) warnings.push('No title — give this task a name.')
  if (new Date(draft.due).getTime() < now.getTime() - 86400000) warnings.push('The due date is in the past.')
  return { ...draft, title: draft.title.trim(), warnings }
}

function rawToDraft(raw: {
  title?: unknown
  description?: unknown
  due?: unknown
  start?: unknown
  type?: unknown
  subject?: unknown
  minutes?: unknown
  priority?: unknown
  recurrence?: unknown
  reminders?: unknown
}, defaults: TaskImportDefaults): ImportedTaskDraft | null {
  const now = defaults.now ?? new Date()
  const title = String(raw.title ?? '').trim()
  if (!title) return null

  const subjectText = String(raw.subject ?? '').trim()
  const subject = exactSubject(subjectText, defaults.subjects)
  const subjectId = subject?.id ?? defaults.defaultSubjectId

  const dueText = String(raw.due ?? '').trim()
  const parsedDue = dueText ? parseDuePhrase(dueText, now) : null
  let due = parsedDue?.due ?? defaults.defaultDue
  if (/^\d{4}-\d{2}-\d{2}T/.test(dueText) && !Number.isNaN(new Date(dueText).getTime())) due = new Date(dueText).toISOString()
  const startText = String(raw.start ?? '').trim()
  const parsedStart = startText ? parseDuePhrase(startText, now) : null

  const typeFromText = exactType(String(raw.type ?? '')) ?? detectType(title, defaults.defaultType).type
  const minutesFromText = parseMinutes(String(raw.minutes ?? ''))?.minutes
  const directMinutes = String(raw.minutes ?? '').trim().match(/^\d{1,3}$/) ? Number(raw.minutes) : undefined
  const priorityNumber = Number(raw.priority)
  const reminders = Array.isArray(raw.reminders)
    ? raw.reminders.map(Number).filter((n) => Number.isFinite(n) && n >= 0)
    : defaults.reminders

  return finaliseDraft({
    id: tempId(),
    title,
    description: String(raw.description ?? '').trim(),
    subjectId,
    type: typeFromText,
    due,
    start: parsedStart?.due,
    estMinutes: clampMinutes(minutesFromText ?? directMinutes, 30),
    priority: (priorityNumber >= 1 && priorityNumber <= 3 ? Math.round(priorityNumber) : detectPriority(`${title} ${raw.priority ?? ''}`) ?? 2) as 1 | 2 | 3,
    recurrence: raw.recurrence === 'daily' || raw.recurrence === 'weekly' ? raw.recurrence : 'none',
    reminders: reminders.length ? reminders : defaults.reminders,
  }, now)
}

function parseStructuredLine(line: string, defaults: TaskImportDefaults): ImportedTaskDraft | null {
  const now = defaults.now ?? new Date()
  const parts = line.split(/\s*\|\s*|\t+/).map((part) => part.trim()).filter(Boolean)
  if (parts.length < 2) return null
  let title = parts.shift() ?? ''
  const description: string[] = []
  let dueText = ''
  let typeText = ''
  let subjectText = ''
  let minutesText = ''
  let priorityText = ''

  for (const rawPart of parts) {
    const labelled = rawPart.match(/^(description|details|notes|due|deadline|date|type|category|subject|minutes|estimate|priority|start)\s*[:=]\s*(.+)$/i)
    if (labelled) {
      const label = labelled[1].toLowerCase()
      const value = labelled[2].trim()
      if (['description', 'details', 'notes'].includes(label)) description.push(value)
      else if (['due', 'deadline', 'date'].includes(label)) dueText = value
      else if (['type', 'category'].includes(label)) typeText = value
      else if (label === 'subject') subjectText = value
      else if (['minutes', 'estimate'].includes(label)) minutesText = value
      else if (label === 'priority') priorityText = value
      continue
    }
    const parsedDue = parseDuePhrase(rawPart, now)
    const parsedMinutes = parseMinutes(rawPart) ?? (/^\d{1,3}$/.test(rawPart) ? { minutes: Number(rawPart), matched: rawPart } : null)
    const type = exactType(rawPart)
    const subject = exactSubject(rawPart, defaults.subjects)
    const priority = /^\d$/.test(rawPart) ? Number(rawPart) : detectPriority(rawPart)
    if (parsedDue && rawPart.length < 80 && !dueText) dueText = rawPart
    else if (type && !typeText) typeText = rawPart
    else if (subject && !subjectText && rawPart.length < 50) subjectText = rawPart
    else if (parsedMinutes && rawPart.length < 20 && !minutesText) minutesText = rawPart
    else if (priority && !priorityText && rawPart.length < 30) priorityText = rawPart
    else description.push(rawPart)
  }

  if (!title.trim()) title = description.shift() ?? ''
  if (!title.trim()) return null

  return rawToDraft({
    title,
    description: description.join(' · '),
    due: dueText || defaults.defaultDue,
    type: typeText || defaults.defaultType,
    subject: subjectText || defaults.subjects.find((s) => s.id === defaults.defaultSubjectId)?.name,
    minutes: minutesText,
    priority: priorityText,
    reminders: defaults.reminders,
  }, defaults)
}

function parseNaturalLine(line: string, defaults: TaskImportDefaults): ImportedTaskDraft | null {
  const now = defaults.now ?? new Date()
  let working = cleanTitle(line)
  if (!working) return null

  const type = detectType(working, defaults.defaultType)
  const subject = detectSubject(working, defaults.subjects, defaults.defaultSubjectId)
  const due = parseDuePhrase(working, now)
  const minutes = parseMinutes(working)
  const priority = detectPriority(working)

  // Remove matched metadata only to produce a readable title; the full line is
  // kept as the description so no pasted context is lost.
  if (due) working = working.replace(due.matched, ' ')
  if (minutes) working = working.replace(minutes.matched, ' ')
  working = working
    .replace(/\b(?:at\s*)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
    .replace(/\b(?:high|low|medium|urgent|asap|critical)\s*(?:priority)?\b/gi, ' ')
    .replace(/\b(?:about|approximately|around|roughly)\b/gi, ' ')
    .replace(/\b(?:due|deadline|by|before)\b/gi, ' ')
    .replace(/\b(at|on)\b\s*(?=[,;:]|$)/gi, ' ')
    .replace(/^[\s,;:·\-–—]+/g, '')
    .replace(/[\s,;:·\-–—]+$/g, '')
    .replace(/\s*[,;]\s*(?=[,;]|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const title = (working || cleanTitle(line)).slice(0, 140)
  const description = line.trim()
  return rawToDraft({
    title,
    description,
    due: due?.due ?? defaults.defaultDue,
    type: type.type,
    subject: defaults.subjects.find((s) => s.id === subject.subjectId)?.name,
    minutes: minutes?.minutes,
    priority,
    reminders: defaults.reminders,
  }, defaults)
}

/** Paste one task per line. Structured lines can use | or tabs; plain lines are pattern-parsed. */
export function parseTaskText(text: string, defaults: TaskImportDefaults): ImportedTaskDraft[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .slice(0, 120)
  const drafts: ImportedTaskDraft[] = []
  for (const line of lines) {
    const draft = line.includes('|') || line.includes('\t')
      ? parseStructuredLine(line, defaults) ?? parseNaturalLine(line, defaults)
      : parseNaturalLine(line, defaults)
    if (draft) drafts.push(draft)
  }
  return drafts
}

/** Minimal robust CSV parser (quotes, escaped quotes, embedded commas/newlines). */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const next = text[i + 1]
    if (quoted) {
      if (char === '"' && next === '"') { field += '"'; i++ }
      else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(field.trim()); field = '' }
    else if (char === '\n') { row.push(field.trim()); rows.push(row); row = []; field = '' }
    else if (char === '\r') { /* ignore */ }
    else field += char
  }
  if (field || row.length) { row.push(field.trim()); rows.push(row) }
  return rows.filter((r) => r.some((cell) => cell))
}

const CSV_ALIASES: Record<string, string> = {
  title: 'title', task: 'title', name: 'title', assignment: 'title',
  description: 'description', details: 'description', notes: 'description', instructions: 'description',
  due: 'due', deadline: 'due', date: 'due', duedate: 'due', due_date: 'due',
  type: 'type', category: 'type', tasktype: 'type',
  subject: 'subject', course: 'subject',
  minutes: 'minutes', estimate: 'minutes', estimatedminutes: 'minutes', duration: 'minutes',
  priority: 'priority', importance: 'priority', start: 'start', startdate: 'start', recurrence: 'recurrence', repeat: 'recurrence',
}

export function parseTaskCsv(text: string, defaults: TaskImportDefaults): ImportedTaskDraft[] {
  const rows = parseCsvRows(text).slice(0, 120)
  if (!rows.length) return []
  const first = rows[0].map((cell) => cell.toLowerCase().replace(/\s+/g, ''))
  const headerMap = first.map((cell) => CSV_ALIASES[cell] ?? '')
  const hasHeader = headerMap.filter(Boolean).length >= 2
  const dataRows = hasHeader ? rows.slice(1) : rows
  const columns = hasHeader ? headerMap : ['title', 'description', 'due', 'type', 'subject', 'minutes', 'priority']
  const drafts: ImportedTaskDraft[] = []
  for (const row of dataRows) {
    const raw: Record<string, string> = {}
    row.forEach((cell, index) => {
      const key = columns[index]
      if (key && !raw[key]) raw[key] = cell
    })
    if (!raw.title) raw.title = row[0]
    const draft = rawToDraft(raw, defaults)
    if (draft) drafts.push(draft)
  }
  return drafts
}

export function parseTaskJson(text: string, defaults: TaskImportDefaults): ImportedTaskDraft[] {
  const parsed = JSON.parse(text) as unknown
  const list = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' && Array.isArray((parsed as { tasks?: unknown[] }).tasks) ? (parsed as { tasks: unknown[] }).tasks : null
  if (!list) throw new Error('JSON should be an array of tasks or an object with a "tasks" array.')
  return list.slice(0, 120).map((entry) => {
    if (!entry || typeof entry !== 'object') return null
    const item = entry as Record<string, unknown>
    return rawToDraft({
      title: item.title ?? item.name ?? item.task,
      description: item.description ?? item.details ?? item.notes,
      due: item.due ?? item.deadline ?? item.date,
      start: item.start,
      type: item.type ?? item.category,
      subject: item.subject ?? item.subjectId ?? item.course,
      minutes: item.minutes ?? item.estimate ?? item.estimatedMinutes,
      priority: item.priority,
      recurrence: item.recurrence ?? item.repeat,
      reminders: item.reminders,
    }, defaults)
  }).filter((d): d is ImportedTaskDraft => Boolean(d))
}

/** Chooses the correct parser for a pasted/uploaded file. */
export function importTaskData(text: string, defaults: TaskImportDefaults, filename = ''): ImportedTaskDraft[] {
  const clean = text.trim()
  if (!clean) return []
  const ext = filename.toLowerCase().split('.').pop() ?? ''
  if (ext === 'json' || clean.startsWith('[') || clean.startsWith('{')) return parseTaskJson(clean, defaults)
  if (ext === 'csv') return parseTaskCsv(clean, defaults)
  const firstRow = parseCsvRows(clean.split(/\r?\n/)[0] ?? '')[0] ?? []
  const recognisedHeaders = firstRow.filter((cell) => CSV_ALIASES[cell.toLowerCase().replace(/\s+/g, '')]).length
  if (recognisedHeaders >= 2) return parseTaskCsv(clean, defaults)
  return parseTaskText(clean, defaults)
}

export function draftToTask(draft: ImportedTaskDraft): Task {
  return {
    id: tempId(),
    title: draft.title.trim() || 'Untitled imported task',
    description: draft.description,
    subjectId: draft.subjectId,
    type: draft.type,
    due: draft.due,
    start: draft.start,
    estMinutes: clampMinutes(draft.estMinutes, 30),
    priority: draft.priority,
    recurrence: draft.recurrence,
    completed: false,
    createdAt: new Date().toISOString(),
    reminders: draft.reminders,
  }
}

export function draftDueLocal(due: string): { date: string; time: string } {
  const d = new Date(due)
  if (Number.isNaN(d.getTime())) return { date: dateKey(addDays(new Date(), 2)), time: '18:00' }
  return { date: dateKey(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
}

export const TASK_IMPORT_TEMPLATE = `title,description,due,type,subject,minutes,priority
Algebra worksheet,Complete questions 1-10,2026-12-15 18:00,homework,Mathematics,30,2
Science unit test,Revise cells and systems,2026-12-18 09:00,test,Science,60,3
English essay,Plan and draft the essay,2026-12-16 22:00,assignment,English,90,2`
