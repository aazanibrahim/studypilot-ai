import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Circle, Clock3, Flame, Image as ImageIcon, Star } from 'lucide-react'
import type { MasteryEntry, Subject, Task } from '../types'
import { addDays, cx, dateKey, formatDate, minutesLabel, relativeDay } from '../lib/utils'
import { Progress } from './ui'

export function MasteryBar({
  name,
  mastery,
  evidence,
  color,
  onClick,
  compact,
  trend,
}: {
  name: string
  mastery: number | null
  evidence?: number
  color?: string
  onClick?: () => void
  compact?: boolean
  trend?: number
}) {
  const content = (
    <div className={cx('w-full', onClick && 'cursor-pointer')}>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium truncate">{name}</span>
        <span className="numeric flex-shrink-0 flex items-center gap-1">
          {mastery === null ? <span className="faint text-[0.68rem]">Not assessed yet</span> : <><strong>{mastery}%</strong>{trend ? <span style={{ color: trend > 0 ? '#2f9e6e' : 'var(--accent)' }} className="text-[0.62rem]">{trend > 0 ? '↑' : '↓'}{Math.abs(trend)}</span> : null}</>}
        </span>
      </div>
      <div className="mt-1.5">
        {mastery === null ? (
          <div className="h-[7px] rounded-full border border-dashed" style={{ borderColor: 'var(--border)' }} />
        ) : (
          <Progress value={mastery} color={color} label={`${name} mastery ${mastery}%`} />
        )}
      </div>
      {!compact && evidence !== undefined ? (
        <p className="mt-1 text-[0.62rem] faint">{evidence ? `${evidence} answers of evidence` : 'No evidence yet — take a short quiz.'}</p>
      ) : null}
    </div>
  )
  if (onClick) {
    return (
      <button className="w-full text-left rounded-lg p-1 -m-1 transition-colors hover:bg-[color:var(--primary-faint)]" onClick={onClick}>
        {content}
      </button>
    )
  }
  return content
}

export function TaskRow({
  task,
  subject,
  onToggle,
  compact,
  format = 'DD/MM/YYYY',
  timeFormat = '24h',
}: {
  task: Task
  subject?: Subject
  onToggle?: (id: string) => void
  compact?: boolean
  format?: string
  timeFormat?: string
}) {
  const overdue = !task.completed && new Date(task.due).getTime() < Date.now()
  const typeLabel = task.type === 'test' ? 'Test' : task.type === 'exam' ? 'Exam' : task.type === 'revision' ? 'Revision' : task.type === 'assignment' ? 'Assignment' : 'Homework'
  return (
    <div className={cx('flex items-start gap-2.5 py-2.5', compact ? '' : 'border-b last:border-0')} style={compact ? undefined : { borderColor: 'var(--border)' }}>
      {onToggle ? (
        <button
          onClick={() => onToggle(task.id)}
          aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
          className="mt-0.5 grid h-[18px] w-[18px] flex-shrink-0 place-items-center rounded-md border transition-colors"
          style={{
            borderColor: task.completed ? 'var(--primary)' : 'var(--border)',
            background: task.completed ? 'var(--primary)' : 'transparent',
            color: 'var(--primary-contrast)',
          }}
        >
          {task.completed ? <Check size={11} /> : null}
        </button>
      ) : (
        <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: subject?.color ?? 'var(--primary)' }} />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className={cx('text-xs font-medium leading-snug', task.completed && 'line-through faint')}>{task.title}</p>
          <span className="badge" style={{ fontSize: '0.56rem', padding: '0.05rem 0.35rem' }}>{typeLabel}</span>
          {task.attachments?.length ? <span className="badge" style={{ fontSize: '0.56rem', padding: '0.05rem 0.35rem' }} title={`${task.attachments.length} reference image${task.attachments.length > 1 ? 's' : ''}`}><ImageIcon size={9} /> {task.attachments.length}</span> : null}
          {overdue ? <span className="badge badge-danger" style={{ fontSize: '0.56rem', padding: '0.05rem 0.35rem' }}>Overdue</span> : null}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-[0.65rem] faint">
          <span style={{ color: subject?.color }}>{subject?.name}</span>
          <span>·</span>
          <span className={overdue ? 'font-semibold' : ''} style={{ color: overdue ? 'var(--accent)' : undefined }}>{relativeDay(task.due)}</span>
          <span>·</span>
          <span>{minutesLabel(task.estMinutes)}</span>
          {compact ? null : <><span>·</span><span>{formatDate(task.due, format, false, timeFormat)}</span>{task.start ? <><span>·</span><span>starts {relativeDay(task.start)}</span></> : null}</>}
        </p>
      </div>
    </div>
  )
}

export function MiniCalendar({
  tasks,
  weekStart = 'monday',
  sessions = [],
  compact,
}: {
  tasks: Task[]
  weekStart?: 'monday' | 'sunday'
  sessions?: { date: string; minutes: number }[]
  compact?: boolean
}) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const days = useMemo(() => {
    const first = new Date(month)
    const day = first.getDay()
    const offset = weekStart === 'monday' ? (day === 0 ? 6 : day - 1) : day
    const start = addDays(first, -offset)
    return Array.from({ length: 42 }, (_, i) => addDays(start, i))
  }, [month, weekStart])
  const labels = weekStart === 'monday' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const byDay = new Map<string, { tasks: Task[]; study: number }>()
  for (const task of tasks) {
    const key = dateKey(new Date(task.due))
    const entry = byDay.get(key) ?? { tasks: [], study: 0 }
    entry.tasks.push(task)
    byDay.set(key, entry)
  }
  for (const session of sessions) {
    const key = dateKey(new Date(session.date))
    const entry = byDay.get(key) ?? { tasks: [], study: 0 }
    entry.study += session.minutes
    byDay.set(key, entry)
  }
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold" style={{ fontFamily: 'var(--font-display)' }}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        <div className="flex gap-0.5">
          <button className="icon-btn !h-7 !w-7" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft size={14} /></button>
          <button className="icon-btn !h-7 !w-7" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight size={14} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[0.58rem] font-bold uppercase tracking-wider faint mb-1">
        {labels.map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {days.map((day) => {
          const inMonth = day.getMonth() === month.getMonth()
          const isToday = dateKey(day) === dateKey()
          const entry = byDay.get(dateKey(day))
          return (
            <div
              key={day.toISOString()}
              className={cx('relative flex flex-col items-center justify-center rounded-md py-1 text-[0.68rem]', !inMonth && 'opacity-80')}
              style={isToday ? { background: 'var(--primary)', color: 'var(--primary-contrast)', fontWeight: 700 } : { color: 'var(--text-muted)' }}
              title={entry ? `${entry.tasks.length} tasks · ${entry.study} min studied` : undefined}
            >
              <span>{day.getDate()}</span>
              {entry && entry.tasks.length ? (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full" style={{ background: isToday ? 'var(--primary-contrast)' : 'var(--accent)' }} />
              ) : entry && entry.study ? (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full" style={{ background: isToday ? 'var(--primary-contrast)' : 'var(--primary)', opacity: 0.7 }} />
              ) : null}
            </div>
          )
        })}
      </div>
      {compact ? null : (
        <div className="mt-3 flex items-center gap-3 text-[0.62rem] faint">
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} /> deadline</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--primary)' }} /> study logged</span>
        </div>
      )}
    </div>
  )
}

export function ExamCountdown({ task, subject, format, timeFormat = '24h' }: { task: Task; subject?: Subject; format: string; timeFormat?: string }) {
  const days = Math.ceil((new Date(task.due).getTime() - Date.now()) / 86400000)
  return (
    <div className="flex items-center gap-3 rounded-[calc(var(--radius)*0.6)] border p-3" style={{ borderColor: 'var(--border)' }}>
      <div className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
        <span className="text-base font-bold numeric">{Math.max(0, days)}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold truncate">{task.title}</p>
        <p className="text-[0.68rem] faint">{subject?.name} · {formatDate(task.due, format, true, timeFormat)}</p>
      </div>
    </div>
  )
}

export function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="text-[0.7rem] font-semibold inline-flex items-center gap-1" style={{ color: 'var(--primary)' }}>{children} <ChevronRight size={12} /></Link>
}

export function StreakStars({ streak, max = 7, size = 16 }: { streak: number; max?: number; size?: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${streak} day streak`}>
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} size={size} fill={i < Math.min(streak, max) ? 'var(--secondary)' : 'transparent'} style={{ color: i < Math.min(streak, max) ? 'var(--secondary)' : 'var(--border)' }} />
      ))}
    </div>
  )
}

export function EmptyRow({ icon, text, action }: { icon?: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <span style={{ color: 'var(--text-faint)' }}>{icon ?? <CalendarDays size={20} />}</span>
      <p className="text-[0.7rem] faint max-w-[230px]">{text}</p>
      {action}
    </div>
  )
}

export function StatusDot({ done }: { done?: boolean }) {
  return done ? <Check size={11} /> : <Circle size={8} />
}

export function StudyTimerBadge({ minutes }: { minutes: number }) {
  return <span className="badge"><Clock3 size={11} /> {minutesLabel(minutes)}</span>
}

export function FlameBadge({ streak }: { streak: number }) {
  return <span className="badge badge-warm"><Flame size={11} /> {streak} day streak</span>
}
