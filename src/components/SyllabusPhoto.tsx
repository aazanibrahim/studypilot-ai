import { useEffect, useRef, useState } from 'react'
import { Camera, Loader2, ScanText, Trash2 } from 'lucide-react'
import { Button, Textarea } from './ui'
import { readImageText } from '../lib/ocr'

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp']
const MAX_BYTES = 15 * 1024 * 1024

/**
 * Add a photo or screenshot of a syllabus, read its text in the browser (Tesseract OCR),
 * let the student fix the text, then hand it to the page with `onUse`.
 * The image is kept only while the page is open; it is not saved or uploaded.
 */
export function SyllabusPhoto({
  onUse,
  useLabel,
  hint,
}: {
  onUse: (text: string) => void
  useLabel: string
  hint?: string
}) {
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const pick = (next: File | undefined | null) => {
    setError('')
    if (!next) return
    if (!ACCEPT.includes(next.type)) return setError('Use a PNG, JPG, WebP, GIF or BMP image of the syllabus.')
    if (next.size > MAX_BYTES) return setError('That image is over 15 MB. Crop it to the syllabus first.')
    if (url) URL.revokeObjectURL(url)
    setFile(next)
    setUrl(URL.createObjectURL(next))
    setText('')
  }

  const read = async () => {
    if (!file) return
    setError('')
    setProgress(0)
    try {
      const result = await readImageText(file, setProgress)
      if (!result) setError('No readable text was found. Try a sharper, straight-on photo with good light.')
      setText(result)
    } catch {
      setError('Could not read the image. The text reader downloads once from the internet, so check your connection and try again.')
    } finally {
      setProgress(null)
    }
  }

  const clear = () => {
    if (url) URL.revokeObjectURL(url)
    setFile(null)
    setUrl('')
    setText('')
    setError('')
  }

  return (
    <div
      className="rounded-xl border p-3"
      style={{ borderColor: 'var(--border)', background: 'var(--primary-faint)' }}
      onPaste={(e) => pick([...e.clipboardData.files].find((f) => f.type.startsWith('image/')))}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}
    >
      <input ref={inputRef} type="file" accept={ACCEPT.join(',')} className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {!file ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs">
            <p className="font-semibold">Syllabus photo (optional)</p>
            <p className="mt-0.5 text-[0.65rem] faint">{hint ?? 'Add a photo or screenshot of your syllabus. You can also paste or drop it here.'}</p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()}><Camera size={13} /> Add syllabus photo</Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-start gap-3">
            <img src={url} alt="Your syllabus photo" className="h-20 w-28 flex-shrink-0 rounded-lg border object-cover" style={{ borderColor: 'var(--border)' }} />
            <div className="min-w-0 flex-1 text-xs">
              <p className="truncate font-semibold">{file.name || 'Pasted image'}</p>
              <p className="mt-0.5 text-[0.65rem] faint">Text is read on this device with Tesseract OCR. The photo is not saved or uploaded.</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button type="button" size="sm" onClick={read} disabled={progress !== null}>
                  {progress !== null ? <><Loader2 size={13} className="animate-spin" /> Reading… {progress}%</> : <><ScanText size={13} /> {text ? 'Read again' : 'Read the text'}</>}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={clear} aria-label="Remove syllabus photo"><Trash2 size={13} /> Remove</Button>
              </div>
            </div>
          </div>
          {text ? (
            <>
              <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-label="Text read from the syllabus" />
              <p className="text-[0.62rem] faint">The reader can misread words. Fix anything wrong before you use it.</p>
              <Button type="button" size="sm" variant="secondary" onClick={() => onUse(text)} disabled={!text.trim()}>{useLabel}</Button>
            </>
          ) : null}
        </div>
      )}
      {error ? <p className="mt-2 text-[0.65rem]" style={{ color: 'var(--accent)' }}>{error}</p> : null}
    </div>
  )
}
