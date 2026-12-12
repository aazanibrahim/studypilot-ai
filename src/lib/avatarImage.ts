const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/avif']

export async function fileToAvatarDataUrl(file: File): Promise<string> {
  if (!ALLOWED.includes(file.type)) throw new Error('Choose a PNG, JPG, WebP or similar image. SVG is not accepted.')
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image under 8 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('That image could not be read.'))
      img.src = url
    })
    const source = Math.min(image.naturalWidth || image.width, image.naturalHeight || image.height)
    if (!source) throw new Error('That image has no readable dimensions.')
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser could not prepare the image.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    const sx = ((image.naturalWidth || image.width) - source) / 2
    const sy = ((image.naturalHeight || image.height) - source) / 2
    ctx.drawImage(image, sx, sy, source, source, 0, 0, size, size)
    let quality = 0.86
    let dataUrl = canvas.toDataURL('image/jpeg', quality)
    while (dataUrl.length > 170_000 && quality > 0.5) {
      quality -= 0.08
      dataUrl = canvas.toDataURL('image/jpeg', quality)
    }
    return dataUrl
  } finally {
    URL.revokeObjectURL(url)
  }
}
