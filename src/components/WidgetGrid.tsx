import { useState, type ReactNode } from 'react'
import { Eye, EyeOff, GripVertical, Maximize2, Minimize2, RotateCcw, SlidersHorizontal } from 'lucide-react'
import type { WidgetPref } from '../types'
import { cx } from '../lib/utils'
import { Button, IconButton } from './ui'

const SIZE_CLASS: Record<WidgetPref['size'], string> = {
  sm: 'col-span-12 md:col-span-6 xl:col-span-4',
  md: 'col-span-12 md:col-span-6',
  wide: 'col-span-12',
}

export function WidgetGrid({
  widgets,
  onLayoutChange,
  renderWidget,
  labels,
  onReset,
  columns = 12,
}: {
  widgets: WidgetPref[]
  onLayoutChange: (widgets: WidgetPref[]) => void
  renderWidget: (id: string) => ReactNode
  labels?: Record<string, string>
  onReset?: () => void
  columns?: number
}) {
  const [editing, setEditing] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const visible = widgets.filter((w) => !w.hidden)

  const move = (fromId: string, toId: string) => {
    if (fromId === toId) return
    const next = [...widgets]
    const from = next.findIndex((w) => w.id === fromId)
    const to = next.findIndex((w) => w.id === toId)
    if (from < 0 || to < 0) return
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onLayoutChange(next)
  }

  const cycleSize = (id: string) => {
    const order: WidgetPref['size'][] = ['sm', 'md', 'wide']
    onLayoutChange(widgets.map((w) => (w.id === id ? { ...w, size: order[(order.indexOf(w.size) + 1) % order.length] } : w)))
  }

  const toggleHidden = (id: string) => {
    onLayoutChange(widgets.map((w) => (w.id === id ? { ...w, hidden: !w.hidden } : w)))
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.68rem] faint">
          {editing ? 'Drag widgets to reorder. Resize or hide each card, then save this layout automatically.' : `${visible.length} widgets · personalised for this profile`}
        </p>
        <div className="flex gap-2">
          {editing && onReset ? (
            <Button size="sm" variant="ghost" onClick={onReset}><RotateCcw size={13} /> Reset layout</Button>
          ) : null}
          <Button size="sm" variant={editing ? 'secondary' : 'ghost'} onClick={() => setEditing((v) => !v)} aria-pressed={editing}>
            <SlidersHorizontal size={13} /> {editing ? 'Done editing' : 'Customise'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-3 md:gap-4" style={{ gridAutoRows: 'min-content' }}>
        {visible.map((widget) => (
          <div
            key={widget.id}
            className={cx(SIZE_CLASS[widget.size], editing && 'relative rounded-[calc(var(--radius)*0.9)] ring-1 ring-dashed')}
            style={editing ? { outlineColor: 'var(--primary)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--primary) 20%, transparent)' } : undefined}
            draggable={editing}
            onDragStart={() => setDragId(widget.id)}
            onDragOver={(e) => { if (editing) e.preventDefault() }}
            onDrop={() => { if (dragId) move(dragId, widget.id); setDragId(null) }}
          >
            {editing ? (
              <div className="mb-1.5 flex items-center justify-between rounded-lg border px-2 py-1 text-[0.65rem] font-semibold" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                <span className="flex items-center gap-1.5"><GripVertical size={12} /> {labels?.[widget.id] ?? widget.id}</span>
                <span className="flex items-center gap-0.5">
                  <button className="icon-btn !h-6 !w-6" onClick={() => cycleSize(widget.id)} aria-label={`Resize ${labels?.[widget.id] ?? widget.id}`}>
                    {widget.size === 'wide' ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
                  </button>
                  <button className="icon-btn !h-6 !w-6" onClick={() => toggleHidden(widget.id)} aria-label={`Hide ${labels?.[widget.id] ?? widget.id}`}>
                    <EyeOff size={11} />
                  </button>
                </span>
              </div>
            ) : null}
            <div className={cx(editing && 'pointer-events-none select-none opacity-95')}>{renderWidget(widget.id)}</div>
          </div>
        ))}
      </div>

      {editing ? (
        <div className="mt-4 card card-pad">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Eye size={14} /> Hidden widgets</h3>
            <p className="text-[0.68rem] faint">Everything can be brought back.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {widgets.filter((w) => w.hidden).map((w) => (
              <button key={w.id} className="chip" onClick={() => toggleHidden(w.id)}>
                <Eye size={11} /> {labels?.[w.id] ?? w.id}
              </button>
            ))}
            {!widgets.some((w) => w.hidden) ? <p className="text-[0.7rem] faint">No hidden widgets.</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function useWidgetLayout(widgets: WidgetPref[], onChange: (w: WidgetPref[]) => void) {
  return {
    widgets,
    change: (next: WidgetPref[]) => onChange(next),
  }
}
