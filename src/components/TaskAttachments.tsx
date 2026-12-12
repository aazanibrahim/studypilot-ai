import { useEffect, useRef, useState } from 'react'
import { ClipboardPaste, Image as ImageIcon, Loader2, Trash2, Upload, X } from 'lucide-react'
import type { TaskAttachment } from '../types'
import { fileToTaskAttachment, imageSizeLabel } from '../lib/taskImages'

const MAX_IMAGES = 3

export function TaskAttachments({
  value,
  onChange,
  max = MAX_IMAGES,
}: {
  value: TaskAttachment[]
  onChange: (attachments: TaskAttachment[]) => void
  max?: number
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<TaskAttachment | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const busyRef = useRef(false)
  valueRef.current = value
  onChangeRef.current = onChange

  const addFiles = async (incoming: File[]) => {
    if (busyRef.current) return
    const images = incoming.filter((file) => file.type.startsWith('image/') && file.type !== 'image/svg+xml')
    if (!images.length) {
      setError('No image found. Paste a PNG or JPG screenshot, or choose images.')
      return
    }
    const remaining = Math.max(0, max - valueRef.current.length)
    if (!remaining) {
      setError(`This task already has ${max} reference images. Remove one before adding another.`)
      return
    }
    setBusy(true)
    busyRef.current = true
    setError('')
    try {
      const processed: TaskAttachment[] = []
      for (let index = 0; index < images.slice(0, remaining).length; index++) {
        processed.push(await fileToTaskAttachment(images[index], valueRef.current.length + index))
      }
      onChangeRef.current([...valueRef.current, ...processed])
      if (images.length > remaining) setError(`Added ${processed.length}. A task can hold up to ${max} images.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That image could not be added.')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items
      if (!items) return
      const files = [...items]
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file))
      if (!files.length) return
      event.preventDefault()
      void addFiles(files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
    // addFiles uses refs, so this listener remains safe across typing rerenders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max])

  const remove = (id: string) => {
    onChangeRef.current(valueRef.current.filter((attachment) => attachment.id !== id))
    setError('')
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="field-label !mb-0">Reference images <span className="normal-case font-normal">(optional)</span></p>
        <p className="text-[0.62rem] faint">{value.length}/{max} · pasted, dropped or uploaded</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"
        multiple
        className="hidden"
        onChange={(e) => { void addFiles([...(e.target.files ?? [])]); e.target.value = '' }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void addFiles([...e.dataTransfer.files]) }}
        className="mt-1.5 flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-4 text-center transition-colors hover:border-[color:var(--primary)]"
        style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 65%, transparent)' }}
        disabled={busy || value.length >= max}
      >
        {busy ? <Loader2 size={18} className="animate-spin" style={{ color: 'var(--primary)' }} /> : <ClipboardPaste size={18} style={{ color: 'var(--primary)' }} />}
        <span className="text-[0.72rem] font-semibold">{busy ? 'Preparing image…' : 'Paste a screenshot, drop an image or click to choose'}</span>
        <span className="text-[0.62rem] faint">Ctrl/Cmd+V works anywhere while this task dialog is open. Images are resized and saved only in this browser.</span>
      </button>

      {value.length ? (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {value.map((attachment) => (
            <div key={attachment.id} className="group relative overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
              <button type="button" className="block w-full" onClick={() => setPreview(attachment)} aria-label={`Preview ${attachment.name}`}>
                <img src={attachment.dataUrl} alt={attachment.name} className="h-20 w-full object-cover" />
              </button>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 pb-1 pt-4">
                <p className="truncate text-[0.55rem] font-medium text-white">{attachment.name}</p>
                <p className="text-[0.5rem] text-white/70">{imageSizeLabel(attachment.bytes)} · {attachment.width}×{attachment.height}</p>
              </div>
              <button
                type="button"
                className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                onClick={() => remove(attachment.id)}
                aria-label={`Remove ${attachment.name}`}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {error ? <p className="mt-1.5 text-[0.65rem]" style={{ color: 'var(--accent)' }}>{error}</p> : null}
      {value.length ? (
        <p className="mt-1.5 flex items-center gap-1 text-[0.6rem] faint"><ImageIcon size={10} /> Images are references only and are not sent to AI. Click one to enlarge.</p>
      ) : null}

      {preview ? (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Task reference image preview" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreview(null) }}>
          <div className="max-h-[92vh] w-full max-w-4xl overflow-auto rounded-xl border bg-[color:var(--surface)]" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between gap-2 border-b px-3 py-2" style={{ borderColor: 'var(--border)' }}>
              <div className="min-w-0"><p className="truncate text-sm font-semibold">{preview.name}</p><p className="text-[0.62rem] faint">{preview.width}×{preview.height} · {imageSizeLabel(preview.bytes)}</p></div>
              <div className="flex gap-1">
                <a className="btn btn-ghost btn-sm" href={preview.dataUrl} download={preview.name.endsWith('.jpg') ? preview.name : `${preview.name.replace(/\.[^.]+$/, '') || 'task-image'}.jpg`}><Upload size={12} className="rotate-180" /> Download</a>
                <button className="icon-btn" onClick={() => setPreview(null)} aria-label="Close image preview"><X size={16} /></button>
              </div>
            </div>
            <div className="flex max-h-[calc(92vh-60px)] items-center justify-center overflow-auto bg-black/40 p-2">
              <img src={preview.dataUrl} alt={preview.name} className="max-h-[84vh] max-w-full object-contain" />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
