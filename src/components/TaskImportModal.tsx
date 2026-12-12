import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle, ArrowRight, ClipboardPaste, Download, FileJson, FileSpreadsheet, FileText,
  PencilLine, Plus, Trash2, Upload, Wand2,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import type { Task } from '../types'
import {
  draftDueLocal, draftToTask, importTaskData, parseTaskText, TASK_IMPORT_TEMPLATE,
  type ImportedTaskDraft, type TaskImportDefaults,
} from '../lib/taskImport'
import { categoryForTask } from '../lib/reminders'
import { addDays, dateKey, downloadFile, formatDate, relativeDay } from '../lib/utils'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from './ui'

export function TaskImportModal({
  open,
  onClose,
  onWriteManually,
}: {
  open: boolean
  onClose: () => void
  onWriteManually: () => void
}) {
  const { activeProfile, activeStudent, addTasks } = useApp()
  const prefs = activeProfile.preferences
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [drafts, setDrafts] = useState<ImportedTaskDraft[]>([])
  const [error, setError] = useState('')
  const [defaultSubjectId, setDefaultSubjectId] = useState(activeStudent.subjects[0]?.id ?? '')
  const [defaultType, setDefaultType] = useState<Task['type']>('homework')
  const [defaultDate, setDefaultDate] = useState(dateKey(addDays(new Date(), 2)))
  const [defaultTime, setDefaultTime] = useState('18:00')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setText('')
    setFileName('')
    setDrafts([])
    setError('')
    setDefaultSubjectId(activeStudent.subjects[0]?.id ?? '')
    setDefaultType('homework')
    setDefaultDate(dateKey(addDays(new Date(), 2)))
    setDefaultTime('18:00')
  }, [open, activeStudent.subjects])

  const defaults = (): TaskImportDefaults => {
    const category = categoryForTask({ type: defaultType } as Task)
    return {
      subjects: activeStudent.subjects.map((s) => ({ id: s.id, name: s.name, key: s.key })),
      defaultSubjectId: defaultSubjectId || activeStudent.subjects[0]?.id || '',
      defaultDue: new Date(`${defaultDate}T${defaultTime}:00`).toISOString(),
      defaultType,
      reminders: prefs.notifications.categories[category]?.offsets ?? [1440],
      now: new Date(),
    }
  }

  const parse = (source = text, name = fileName) => {
    setError('')
    if (!source.trim()) {
      setError('Paste something first, or choose a text, CSV or JSON file.')
      return
    }
    try {
      const parsed = importTaskData(source, defaults(), name)
      if (!parsed.length) {
        setError('No tasks could be recognised. Try one task per line, or use the CSV template.')
        setDrafts([])
        return
      }
      setDrafts(parsed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The pasted tasks could not be read.')
      setDrafts([])
    }
  }

  const loadFile = async (file?: File) => {
    if (!file) return
    setError('')
    try {
      const content = await file.text()
      setText(content)
      setFileName(file.name)
      parse(content, file.name)
    } catch {
      setError('That file could not be read.')
    }
  }

  const updateDraft = (id: string, patch: Partial<ImportedTaskDraft>) => {
    setDrafts((current) => current.map((draft) => draft.id === id ? { ...draft, ...patch } : draft))
  }

  const updateDue = (draft: ImportedTaskDraft, value: string) => {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) updateDraft(draft.id, { due: date.toISOString() })
  }

  const importAll = () => {
    const valid = drafts.filter((draft) => draft.title.trim())
    if (!valid.length) {
      setError('Every task needs a title before importing.')
      return
    }
    const tasks = valid.map((draft) => {
      const base = draftToTask({ ...draft, title: draft.title.trim() })
      const category = categoryForTask(base)
      return {
        ...base,
        reminders: prefs.notifications.categories[category]?.offsets ?? draft.reminders,
      }
    })
    addTasks(tasks)
    onClose()
  }

  const parsedCount = drafts.length
  const warnings = drafts.filter((d) => d.warnings.length).length

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import, paste or write tasks"
      description="Bring in a homework list, school-portal export or a spreadsheet. Nothing is added until you review the preview."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="ghost" onClick={() => { onClose(); onWriteManually() }}><PencilLine size={13} /> Write one manually</Button>
          <Button onClick={importAll} disabled={!drafts.length}>{parsedCount ? `Import ${parsedCount} task${parsedCount === 1 ? '' : 's'}` : 'Import tasks'} <ArrowRight size={14} /></Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Paste task information" hint="One task per line. Plain lines are interpreted for dates, subjects, type and duration.">
            <Textarea
              rows={7}
              value={text}
              onChange={(e) => { setText(e.target.value); setFileName('') }}
              placeholder={`Maths revision | 2026-12-15 18:00 | revision | Mathematics | 30\nScience test: Cells unit test tomorrow at 9am, 60 minutes\nEnglish essay due 18/12, about 90 minutes, high priority`}
            />
          </Field>
          <div className="space-y-3">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--primary-faint)' }}>
              <p className="flex items-center gap-1.5 text-xs font-semibold"><ClipboardPaste size={13} /> No format? Just paste.</p>
              <p className="mt-1 text-[0.68rem] muted leading-relaxed">The parser looks for ISO or UK dates, “tomorrow”, month names, times, known subject names, task-type words and durations such as “30 minutes”. You can correct every result below.</p>
              <p className="mt-2 text-[0.62rem] faint">Structured fields after <code>|</code>: description, due date, type, subject, minutes. CSV and JSON are supported for reliable imports.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept=".txt,.md,.csv,.tsv,.json,text/plain,text/csv,application/json" className="hidden" onChange={(e) => { void loadFile(e.target.files?.[0]); e.target.value = '' }} />
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}><Upload size={13} /> Upload file</Button>
              <Button variant="ghost" size="sm" onClick={() => downloadFile('studypilot-task-import-template.csv', TASK_IMPORT_TEMPLATE, 'text/csv')}><Download size={13} /> CSV template</Button>
              <Button size="sm" onClick={() => parse()} disabled={!text.trim()}><Wand2 size={13} /> Preview import</Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Default subject">
                <Select value={defaultSubjectId} onChange={(e) => setDefaultSubjectId(e.target.value)}>
                  {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </Field>
              <Field label="Default type">
                <Select value={defaultType} onChange={(e) => { const type = e.target.value as Task['type']; setDefaultType(type) }}>
                  <option value="homework">Homework</option><option value="assignment">Assignment</option><option value="test">Test</option><option value="exam">Exam</option><option value="revision">Revision</option>
                </Select>
              </Field>
              <Field label="Default date"><Input type="date" value={defaultDate} onChange={(e) => setDefaultDate(e.target.value)} /></Field>
              <Field label="Default time"><Input type="time" value={defaultTime} onChange={(e) => setDefaultTime(e.target.value)} /></Field>
            </div>
            <p className="text-[0.62rem] faint">Defaults apply only when a pasted line has no date, subject or type. Change a row below after previewing.</p>
          </div>
        </div>

        {error ? <Alert tone="danger" title="Import needs attention">{error}</Alert> : null}

        {drafts.length ? (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{drafts.length} task{drafts.length === 1 ? '' : 's'} ready to review</p>
                <p className="text-[0.65rem] faint">{warnings ? `${warnings} row${warnings === 1 ? '' : 's'} have a warning. Correct or remove them before importing.` : 'Check titles, dates, types and subjects. Nothing has been saved yet.'}</p>
              </div>
              <div className="flex gap-1.5">
                <button className="chip" onClick={() => setDrafts([])}><Trash2 size={10} /> Clear preview</button>
              </div>
            </div>
            <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
              {drafts.map((draft, rowIndex) => {
                const local = draftDueLocal(draft.due)
                const subject = activeStudent.subjects.find((s) => s.id === draft.subjectId)
                return (
                  <div key={draft.id} className="rounded-xl border p-2.5" style={{ borderColor: draft.warnings.length ? 'color-mix(in srgb, var(--secondary) 40%, var(--border))' : 'var(--border)' }}>
                    <div className="flex items-start gap-2">
                      <span className="mt-1 grid h-6 w-6 flex-shrink-0 place-items-center rounded-md text-[0.6rem] font-bold" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>{rowIndex + 1}</span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <Input value={draft.title} onChange={(e) => updateDraft(draft.id, { title: e.target.value })} aria-label="Imported task title" />
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <Select value={draft.type} onChange={(e) => updateDraft(draft.id, { type: e.target.value as Task['type'] })} aria-label="Imported task type">
                            <option value="homework">Homework</option><option value="assignment">Assignment</option><option value="test">Test</option><option value="exam">Exam</option><option value="revision">Revision</option>
                          </Select>
                          <Select value={draft.subjectId} onChange={(e) => updateDraft(draft.id, { subjectId: e.target.value })} aria-label="Imported task subject">
                            {activeStudent.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </Select>
                          <Input type="datetime-local" value={`${local.date}T${local.time}`} onChange={(e) => updateDue(draft, e.target.value)} aria-label="Imported task due date and time" />
                          <div className="flex items-center gap-1">
                            <Input type="number" min={5} max={480} value={draft.estMinutes} onChange={(e) => updateDraft(draft.id, { estMinutes: Number(e.target.value) || 30 })} aria-label="Estimated minutes" />
                            <span className="text-[0.6rem] faint">min</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[0.6rem] faint">
                          <span className="badge">{relativeDay(draft.due)}</span>
                          <span className="badge">{subject?.name ?? 'Subject'}</span>
                          <span>priority {draft.priority}/3</span>
                          {draft.description ? <span className="line-clamp-1 max-w-[300px]">· {draft.description}</span> : null}
                          {draft.warnings.map((warning) => <span key={warning} className="badge badge-warm"><AlertTriangle size={9} /> {warning}</span>)}
                        </div>
                      </div>
                      <button className="icon-btn !h-7 !w-7 flex-shrink-0" onClick={() => setDrafts((current) => current.filter((x) => x.id !== draft.id))} aria-label="Remove imported task"><Trash2 size={12} /></button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { icon: FileText, title: 'Paste a list', text: 'Copy from a school portal or message. One task per line.' },
              { icon: FileSpreadsheet, title: 'CSV / TSV', text: 'Use the template or a spreadsheet export.' },
              { icon: FileJson, title: 'JSON', text: 'An array of tasks or { tasks: [...] }.' },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <item.icon size={15} style={{ color: 'var(--primary)' }} />
                <p className="mt-1.5 text-xs font-semibold">{item.title}</p>
                <p className="mt-0.5 text-[0.63rem] faint leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        )}
        <p className="text-[0.62rem] faint">This importer is local pattern matching, not AI. Tasks are added only after you press Import. Imports are capped at 120 tasks per batch.</p>
      </div>
    </Modal>
  )
}
