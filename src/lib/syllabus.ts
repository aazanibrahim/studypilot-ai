// Pure helpers for using a syllabus photo: tidy the text read from the image, and find which
// quiz-bank topics the syllabus mentions. No network, no framework — the OCR itself lives in ocr.ts.

export interface SyllabusTopic {
  key: string
  name: string
}

const STOP_WORDS = new Set([
  'and', 'the', 'of', 'to', 'in', 'a', 'an', 'for', 'with', 'on', 'by', 'or', 'unit', 'topic', 'chapter',
  'introduction', 'basic', 'basics', 'skills', 'part', 'review', 'revision',
])

/** Normalises OCR output: unifies quotes/dashes, trims each line and drops lines that are only noise. */
export function cleanSyllabusText(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    // OCR noise lines: too short, or fewer than 2 letters.
    .filter((line) => line.length >= 3 && (line.match(/[a-z]/gi) ?? []).length >= 2)
    .join('\n')
    .trim()
}

function words(text: string): string[] {
  return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
}

/** Singular-ish stem so "fractions" matches "fraction" and "equations" matches "equation". */
function stem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

/**
 * Returns the keys of topics the syllabus text mentions, in topic order.
 * A topic matches when every meaningful word of its name appears in the text
 * (so "Cells & systems" needs both "cell" and "system"), ignoring plurals and small words.
 */
export function matchSyllabusTopics(text: string, topics: SyllabusTopic[]): string[] {
  const present = new Set(words(text).map(stem))
  if (!present.size) return []
  return topics
    .filter((topic) => {
      const needed = words(topic.name).filter((w) => !STOP_WORDS.has(w)).map(stem)
      return needed.length > 0 && needed.every((w) => present.has(w))
    })
    .map((topic) => topic.key)
}
