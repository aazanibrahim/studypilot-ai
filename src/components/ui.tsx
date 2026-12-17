import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  ArrowRight,
  Atom,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Feather,
  FlaskConical,
  Globe2,
  Info,
  Landmark,
  Languages,
  Leaf,
  Loader2,
  Orbit,
  Sigma,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { AVATARS } from '../data/seed'
import { cx } from '../lib/utils'
import { emitSound } from '../lib/sfx'

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  loading,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}) {
  return (
    <button
      className={cx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', size === 'lg' && 'btn-lg', className)}
      {...rest}
      disabled={rest.disabled || loading}
    >
      {loading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
      {children}
    </button>
  )
}

export function IconButton({
  label,
  children,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button className={cx('icon-btn', className)} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}

export function Card({
  children,
  className,
  hover,
  as: As = 'div',
  ...rest
}: { children: ReactNode; className?: string; hover?: boolean; as?: any } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <As className={cx('card', hover && 'card-hover', className)} {...rest}>
      {children}
    </As>
  )
}

export function SectionHeader({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  icon?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex items-start justify-between gap-3', className)}>
      <div className="flex items-start gap-3 min-w-0">
        {icon ? <div className="icon-badge">{icon}</div> : null}
        <div className="min-w-0">
          <h2 className="section-title">{title}</h2>
          {description ? <p className="mt-0.5 text-[0.78rem] faint leading-snug">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex-shrink-0">{action}</div> : null}
    </div>
  )
}

export function Progress({ value, color, className, label }: { value: number; color?: string; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cx('progress-track', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label ?? 'Progress'}
    >
      <div className="progress-fill" style={{ width: `${pct}%`, background: color ?? 'var(--primary)' }} />
    </div>
  )
}

export function Ring({
  value,
  size = 64,
  stroke = 6,
  color,
  children,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: ReactNode
  label?: string
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(pct)}%`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color ?? 'var(--primary)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (pct / 100) * circumference}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Avatar({
  avatar,
  size = 36,
  name,
  className,
  ring,
}: {
  avatar: string
  size?: number
  name?: string
  className?: string
  ring?: boolean
}) {
  const found = AVATARS.find((a) => a.id === avatar) ?? AVATARS[0]
  if (avatar.startsWith('data:image/')) {
    return (
      <span
        className={cx('inline-grid place-items-center flex-shrink-0 select-none overflow-hidden', className)}
        style={{
          width: size,
          height: size,
          borderRadius: '38%',
          border: ring ? '2px solid var(--primary)' : '1px solid var(--border)',
          background: 'var(--surface)',
        }}
        title={name}
        role="img"
        aria-label={name ? `${name}'s custom profile picture` : 'Custom profile picture'}
      >
        <img src={avatar} alt="" className="h-full w-full object-cover" />
      </span>
    )
  }
  return (
    <span
      className={cx('inline-grid place-items-center flex-shrink-0 select-none', className)}
      style={{
        width: size,
        height: size,
        borderRadius: '38%',
        background: `color-mix(in srgb, ${found.color} 20%, var(--surface))`,
        border: ring ? `2px solid ${found.color}` : '1px solid var(--border)',
        fontSize: size * 0.52,
        lineHeight: 1,
      }}
      title={name}
      role="img"
      aria-label={name ? `${name}'s avatar` : 'Avatar'}
    >
      {found.emoji}
    </span>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
  className,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label?: ReactNode
  description?: ReactNode
  disabled?: boolean
  className?: string
}) {
  return (
    <label className={cx('flex items-start justify-between gap-4 cursor-pointer', disabled && 'opacity-60 cursor-not-allowed', className)}>
      {(label || description) && (
        <span className="min-w-0">
          {label ? <span className="block text-sm font-medium leading-snug">{label}</span> : null}
          {description ? <span className="mt-0.5 block text-xs faint leading-snug">{description}</span> : null}
        </span>
      )}
      <span className="relative flex-shrink-0 mt-0.5">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => { emitSound(e.target.checked ? 'toggleOn' : 'toggleOff'); onChange(e.target.checked) }}
        />
        <span
          className="block h-5.5 w-10 rounded-full border transition-colors"
          style={{
            background: checked ? 'var(--primary)' : 'var(--border)',
            borderColor: checked ? 'var(--primary)' : 'var(--border)',
            height: 22,
            width: 40,
          }}
        />
        <span
          className="pointer-events-none absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-transform"
          style={{ left: 3, transform: checked ? 'translateX(18px)' : 'translateX(0)' }}
        />
        <span className="sr-only">{typeof label === 'string' ? label : 'Toggle'}</span>
      </span>
    </label>
  )
}

/** A collapsible section for the less common settings, so forms start simple. */
export function MoreOptions({
  children,
  summary,
  label = 'More options',
  defaultOpen = false,
  className,
}: {
  children: ReactNode
  summary?: ReactNode
  label?: string
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <div className={cx('rounded-xl border', className)} style={{ borderColor: 'var(--border)' }}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>
          <span className="block text-xs font-semibold">{label}</span>
          {summary && !open ? <span className="mt-0.5 block text-[0.65rem] faint">{summary}</span> : null}
        </span>
        <ChevronDown size={15} className="flex-shrink-0 transition-transform" style={{ transform: open ? 'rotate(180deg)' : undefined }} />
      </button>
      {open ? <div id={id} className="more-options-body border-t px-3.5 pb-3.5 pt-3" style={{ borderColor: 'var(--border)' }}>{children}</div> : null}
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
  htmlFor,
}: {
  label?: ReactNode
  hint?: ReactNode
  children: ReactNode
  className?: string
  htmlFor?: string
}) {
  return (
    <div className={className}>
      {label ? (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {hint ? <p className="mt-1 text-[0.7rem] faint leading-snug">{hint}</p> : null}
    </div>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx('input', className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('textarea', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx('select', className)} {...rest}>
      {children}
    </select>
  )
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  format,
}: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  label?: string
  format?: (v: number) => string
}) {
  return (
    <div>
      {label ? (
        <div className="flex justify-between text-xs mb-1.5">
          <span className="font-medium">{label}</span>
          <span className="faint numeric">{format ? format(value) : value}</span>
        </div>
      ) : null}
      <input
        type="range"
        className="w-full h-1.5 appearance-none rounded-full"
        style={{ background: `linear-gradient(to right, var(--primary) ${((value - min) / (max - min)) * 100}%, var(--border) ${((value - min) / (max - min)) * 100}%)` }}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
      />
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: T; label: ReactNode; count?: ReactNode }[]
  value: T
  onChange: (id: T) => void
  className?: string
}) {
  return (
    <div className={cx('flex gap-1 overflow-x-auto p-1 rounded-[calc(var(--radius)*0.65)] border', className)} style={{ background: 'var(--surface)', borderColor: 'var(--border)' }} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className="px-3 py-1.5 rounded-[calc(var(--radius)*0.45)] text-xs font-semibold whitespace-nowrap transition-all"
          style={{
            background: value === tab.id ? 'var(--primary)' : 'transparent',
            color: value === tab.id ? 'var(--primary-contrast)' : 'var(--text-muted)',
          }}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="ml-1.5 opacity-70">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Stat({
  label,
  value,
  sub,
  icon,
  tone,
  className,
}: {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  icon?: ReactNode
  tone?: 'primary' | 'accent' | 'warm'
  className?: string
}) {
  const bg = tone === 'accent' ? 'var(--accent-soft)' : tone === 'warm' ? 'color-mix(in srgb, var(--secondary) 15%, transparent)' : 'var(--primary-soft)'
  return (
    <div className={cx('flex items-start gap-3', className)}>
      {icon ? (
        <span className="icon-badge" style={{ background: bg }}>
          {icon}
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] faint">{label}</p>
        <p className="display-title mt-0.5 text-[1.4rem] leading-none numeric">{value}</p>
        {sub ? <p className="mt-1 text-[0.72rem] muted leading-snug">{sub}</p> : null}
      </div>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-col items-center justify-center text-center px-5 py-10', className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-full blur-2xl opacity-40" style={{ background: 'var(--primary)' }} />
        <div className="relative grid h-16 w-16 place-items-center rounded-[22px] border" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--primary)' }}>
          {icon ?? <Sparkles size={26} />}
        </div>
      </div>
      <h3 className="section-title">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-xs muted leading-relaxed">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
  footer,
  dismissible = true,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  description?: ReactNode
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
  footer?: ReactNode
  dismissible?: boolean
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  // Pop-up open / close sounds (skipped on first render when a dialog starts closed).
  const wasOpen = useRef(open)
  useEffect(() => {
    if (open !== wasOpen.current) emitSound(open ? 'open' : 'close')
    wasOpen.current = open
  }, [open])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) {
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !ref.current) return
      const focusables = [...ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')]
        .filter((element) => element.getClientRects().length > 0)
      if (!focusables.length) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus once, when the dialog opens. Never re-focus on a parent render —
    // otherwise typing in a controlled input would be interrupted.
    const timer = window.setTimeout(() => {
      if (!ref.current) return
      if (ref.current.contains(document.activeElement)) return
      const preferred = ref.current.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, select') ??
        ref.current.querySelector<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      preferred?.focus()
    }, 30)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, dismissible])
  if (!open) return null
  return createPortal(
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && dismissible) onClose() }}>
      <div
        className={cx('modal', `modal-${size}`, 'animate-pop-in')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        ref={ref}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 border-b px-5 py-4 md:px-6" style={{ borderColor: 'var(--border)' }}>
            <div>
              {title ? <h2 id={titleId} className="section-title text-[1.1rem]">{title}</h2> : null}
              {description ? <p className="mt-1 text-xs faint leading-snug">{description}</p> : null}
            </div>
            {dismissible ? (
              <IconButton label="Close dialog" onClick={onClose}>
                <X size={17} />
              </IconButton>
            ) : null}
          </div>
        )}
        <div className="px-5 py-4 md:px-6 md:py-5">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t px-5 py-3.5 md:px-6" style={{ borderColor: 'var(--border)' }}>
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}

export function Alert({
  tone = 'info',
  children,
  className,
  title,
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger'
  children: ReactNode
  className?: string
  title?: string
}) {
  const map = {
    info: { color: 'var(--primary)', icon: <Info size={16} />, bg: 'var(--primary-soft)' },
    warning: { color: 'var(--secondary)', icon: <AlertCircle size={16} />, bg: 'color-mix(in srgb, var(--secondary) 13%, transparent)' },
    success: { color: '#2f9e6e', icon: <CheckCircle2 size={16} />, bg: 'color-mix(in srgb, #2f9e6e 12%, transparent)' },
    danger: { color: 'var(--accent)', icon: <XCircle size={16} />, bg: 'var(--accent-soft)' },
  }[tone]
  return (
    <div className={cx('rounded-[calc(var(--radius)*0.6)] border p-3.5 text-xs leading-relaxed', className)} style={{ background: map.bg, borderColor: `color-mix(in srgb, ${map.color} 26%, transparent)` }}>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex-shrink-0" style={{ color: map.color }}>{map.icon}</span>
        <div>
          {title ? <p className="font-bold mb-0.5" style={{ color: map.color }}>{title}</p> : null}
          <div className="muted">{children}</div>
        </div>
      </div>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton', className)} />
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  confirmLabel?: string
  danger?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={() => { if (danger) emitSound('delete'); onConfirm(); onClose() }}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-sm muted">This action is applied to the active demonstration profile. You can export your data first from Settings → Data.</p>
    </Modal>
  )
}

export function CheckItem({ children, done }: { children: ReactNode; done?: boolean }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="mt-0.5 grid h-4 w-4 flex-shrink-0 place-items-center rounded-full" style={{ background: done ? 'var(--primary)' : 'var(--border)', color: 'var(--primary-contrast)' }}>
        {done ? <Check size={11} /> : null}
      </span>
      <span className={done ? 'muted line-through' : ''}>{children}</span>
    </div>
  )
}

export function SubjectIcon({ icon, color, size = 18 }: { icon: string; color?: string; size?: number }) {
  const props = { size, strokeWidth: 1.9 }
  const map: Record<string, ReactNode> = {
    Sigma: <Sigma {...props} />,
    BookOpen: <BookOpen {...props} />,
    FlaskConical: <FlaskConical {...props} />,
    Landmark: <Landmark {...props} />,
    Globe2: <Globe2 {...props} />,
    Code2: <Code2 {...props} />,
    Leaf: <Leaf {...props} />,
    Atom: <Atom {...props} />,
    Orbit: <Orbit {...props} />,
    Languages: <Languages {...props} />,
    Feather: <Feather {...props} />,
  }
  return <span style={{ color: color ?? 'currentColor' }}>{map[icon] ?? <BookOpen {...props} />}</span>
}

export function InlineLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <a href={to} className={cx('inline-flex items-center gap-1 font-semibold transition-opacity hover:opacity-75', className)} style={{ color: 'var(--primary)' }}>
      {children}
      <ArrowRight size={13} />
    </a>
  )
}

export function AIDisclosure({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="flex items-center gap-1.5 text-[0.68rem] faint">
        <Sparkles size={11} /> AI can make mistakes. Verify important content.
      </p>
    )
  }
  return (
    <Alert tone="info" title="Honest AI disclosure">
      StudyPilot combines a <strong>live AI assistant (when a server key is configured)</strong> with an <strong>offline rules-and-evidence engine</strong>. The offline engine uses your real quiz data, verified question templates and deterministic maths. AI can make mistakes — check study content against your notes or teacher before relying on it. No personal data is sent anywhere in offline mode.
    </Alert>
  )
}

export function LoadingButton({ children, ...rest }: { children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <Button {...rest}>{children}</Button>
}
