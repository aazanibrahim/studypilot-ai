import { describe, expect, it } from 'vitest'
import { cleanSyllabusText, matchSyllabusTopics } from '../syllabus'

const topics = [
  { key: 'algebra', name: 'Algebra' },
  { key: 'fractions', name: 'Fractions' },
  { key: 'cells', name: 'Cells & systems' },
  { key: 'stats', name: 'Statistics' },
]

describe('syllabus photo helpers', () => {
  it('drops OCR noise lines and tidies spacing and dashes', () => {
    const raw = 'Term 2 —  Mathematics\n|\n~ .\n  Unit 3:   Algebra   and   equations  \n'
    expect(cleanSyllabusText(raw)).toBe('Term 2 - Mathematics\nUnit 3: Algebra and equations')
  })

  it('matches topics the syllabus names, ignoring case and plurals', () => {
    const text = 'UNIT 1 ALGEBRA: solving equations\nUnit 2: Fraction and decimal skills'
    expect(matchSyllabusTopics(text, topics)).toEqual(['algebra', 'fractions'])
  })

  it('needs every meaningful word of a multi-word topic', () => {
    expect(matchSyllabusTopics('Cells and organelles', topics)).toEqual([])
    expect(matchSyllabusTopics('Cell structure; body systems', topics)).toEqual(['cells'])
  })

  it('returns nothing for empty or unrelated text', () => {
    expect(matchSyllabusTopics('', topics)).toEqual([])
    expect(matchSyllabusTopics('Poetry and persuasive writing', topics)).toEqual([])
  })
})
