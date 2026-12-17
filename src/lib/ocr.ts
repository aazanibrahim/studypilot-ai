// Reads printed text from an image in the browser with Tesseract.js (Apache-2.0).
// The image never leaves this device: Tesseract runs locally in a Web Worker. The first use
// downloads the OCR engine and English language data (a few MB) from the jsDelivr CDN, so it
// needs an internet connection once; after that the browser cache serves them.
import { cleanSyllabusText } from './syllabus'

export async function readImageText(image: File | Blob, onProgress?: (percent: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.(Math.round(m.progress * 100))
    },
  })
  try {
    const { data } = await worker.recognize(image)
    return cleanSyllabusText(data.text ?? '')
  } finally {
    await worker.terminate()
  }
}
