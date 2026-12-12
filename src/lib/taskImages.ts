import type { TaskAttachment } from '../types'

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/avif']
const MAX_INPUT_BYTES = 15 * 1024 * 1024
const MAX_STORED_BYTES = 1_200_000

function uid() {
  return `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

function dataUrlBytes(dataUrl: string) {
  const comma = dataUrl.indexOf(',')
  if (comma < 0) return dataUrl.length
  return Math.ceil((dataUrl.length - comma - 1) * 0.75)
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The browser could not read that image. Try a PNG, JPG or WebP screenshot.'))
    }
    image.src = url
  })
}

/**
 * Compresses and downscales a pasted/uploaded image for local storage.
 * This is intentionally local-only: no upload, no OCR, no external service.
 */
export async function fileToTaskAttachment(file: File, index = 0): Promise<TaskAttachment> {
  if (!ALLOWED.includes(file.type)) {
    throw new Error('Use a PNG, JPG, WebP, GIF, BMP or AVIF image. SVG files are not accepted.')
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('That image is over 15 MB. Crop or compress it first.')
  }
  const image = await loadImage(file)
  const sourceWidth = image.naturalWidth || image.width
  const sourceHeight = image.naturalHeight || image.height
  if (!sourceWidth || !sourceHeight) throw new Error('That image has no readable dimensions.')

  let maxDimension = 1800
  let quality = 0.82
  let dataUrl = ''
  let width = sourceWidth
  let height = sourceHeight

  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight))
    width = Math.max(1, Math.round(sourceWidth * scale))
    height = Math.max(1, Math.round(sourceHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser could not prepare the image.')
    // Fill white rather than black/transparent for clean screenshots.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, width, height)
    dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrlBytes(dataUrl) <= MAX_STORED_BYTES) break
    maxDimension = Math.round(maxDimension * 0.82)
    quality = Math.max(0.5, quality - 0.08)
  }

  if (dataUrlBytes(dataUrl) > MAX_STORED_BYTES) {
    throw new Error('That image is still too large after compression. Try cropping it to the most important part.')
  }

  return {
    id: uid(),
    name: file.name || `Pasted image ${index + 1}`,
    mimeType: 'image/jpeg',
    dataUrl,
    width,
    height,
    bytes: dataUrlBytes(dataUrl),
    createdAt: new Date().toISOString(),
  }
}

export function imageSizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function taskAttachmentTotalBytes(attachments: TaskAttachment[]) {
  return attachments.reduce((sum, attachment) => sum + attachment.bytes, 0)
}
