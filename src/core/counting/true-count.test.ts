import { describe, it, expect } from 'vitest'
import { trueCount, formatTrueCount } from './true-count'

describe('trueCount', () => {
  it('divides running count by decks remaining', () => {
    expect(trueCount(10, 2)).toBe(5)
    expect(trueCount(6, 3)).toBe(2)
  })

  it('returns 0 when running count is 0', () => {
    expect(trueCount(0, 6)).toBe(0)
  })

  it('handles negative running count', () => {
    expect(trueCount(-6, 2)).toBe(-3)
    expect(trueCount(-1, 4)).toBe(-0.25)
  })

  it('returns null when decks remaining is zero (division by zero protection)', () => {
    expect(trueCount(10, 0)).toBeNull()
    expect(trueCount(-10, 0)).toBeNull()
    expect(trueCount(0, 0)).toBeNull()
  })

  it('returns null when decks remaining is negative', () => {
    expect(trueCount(10, -1)).toBeNull()
    expect(trueCount(10, -0.5)).toBeNull()
  })

  it('handles fractional decks correctly', () => {
    expect(trueCount(10, 2.5)).toBe(4)
    expect(trueCount(15, 1.5)).toBe(10)
  })

  it('handles very small positive decks remaining', () => {
    expect(trueCount(1, 0.25)).toBe(4)
  })

  it('returns null when inputs are not finite', () => {
    expect(trueCount(10, Infinity)).toBeNull()
    expect(trueCount(10, NaN)).toBeNull()
    expect(trueCount(NaN, 2)).toBeNull()
    expect(trueCount(Infinity, 2)).toBeNull()
  })
})

describe('formatTrueCount', () => {
  it('formats positive TC with one decimal by default', () => {
    expect(formatTrueCount(5)).toBe('5.0')
    expect(formatTrueCount(2.345)).toBe('2.3')
  })

  it('formats negative TC with one decimal', () => {
    expect(formatTrueCount(-3.7)).toBe('-3.7')
    expect(formatTrueCount(-0.05)).toBe('-0.1')
  })

  it('returns em-dash for null input', () => {
    expect(formatTrueCount(null)).toBe('—')
  })

  it('honors custom fractionDigits', () => {
    expect(formatTrueCount(2.345, 2)).toBe('2.35')
    expect(formatTrueCount(2.345, 0)).toBe('2')
  })
})
