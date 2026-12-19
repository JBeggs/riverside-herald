import { describe, expect, it } from 'vitest'
import { calculateReadingTime, resolveReadingTimeMinutes } from '@/lib/articles-archive'

describe('calculateReadingTime', () => {
  it('returns at least 1 minute for empty content', () => {
    expect(calculateReadingTime('')).toBe(1)
  })

  it('estimates from word count', () => {
    const words = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ')
    expect(calculateReadingTime(words)).toBe(2)
  })
})

describe('resolveReadingTimeMinutes', () => {
  it('uses stored minutes when positive', () => {
    expect(resolveReadingTimeMinutes(7, '')).toBe(7)
  })

  it('ignores zero stored minutes and falls back to content', () => {
    expect(resolveReadingTimeMinutes(0, 'hello world')).toBe(1)
  })

  it('ignores null stored minutes', () => {
    expect(resolveReadingTimeMinutes(null, '')).toBe(1)
  })
})