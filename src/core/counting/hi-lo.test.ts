import { describe, it, expect } from 'vitest'
import { hiLoValue, normalizeRank, type Card, type Rank } from './hi-lo'

describe('hiLoValue', () => {
  it('returns +1 for low cards 2 through 6', () => {
    const lowRanks: Rank[] = ['2', '3', '4', '5', '6']
    for (const rank of lowRanks) {
      expect(hiLoValue({ rank })).toBe(1)
    }
  })

  it('returns 0 for neutral cards 7 through 9', () => {
    const neutralRanks: Rank[] = ['7', '8', '9']
    for (const rank of neutralRanks) {
      expect(hiLoValue({ rank })).toBe(0)
    }
  })

  it('returns -1 for high cards T, J, Q, K, A', () => {
    const highRanks: Rank[] = ['T', 'J', 'Q', 'K', 'A']
    for (const rank of highRanks) {
      expect(hiLoValue({ rank })).toBe(-1)
    }
  })

  it('ignores suit', () => {
    expect(hiLoValue({ rank: '5', suit: 'hearts' })).toBe(1)
    expect(hiLoValue({ rank: '5', suit: 'spades' })).toBe(1)
    expect(hiLoValue({ rank: '5', suit: 'diamonds' })).toBe(1)
    expect(hiLoValue({ rank: '5', suit: 'clubs' })).toBe(1)
  })

  it('throws on invalid rank passed via type assertion', () => {
    const bad = { rank: 'X' } as unknown as Card
    expect(() => hiLoValue(bad)).toThrow(/Invalid rank/)
  })

  it('produces a balanced count over a full single deck', () => {
    const ranksInDeck: Rank[] = [
      '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A',
    ]
    const total = ranksInDeck.reduce((sum, rank) => sum + 4 * hiLoValue({ rank }), 0)
    expect(total).toBe(0)
  })
})

describe('normalizeRank', () => {
  it('converts the string "10" to "T"', () => {
    expect(normalizeRank('10')).toBe('T')
  })

  it('uppercases lowercase letter ranks', () => {
    expect(normalizeRank('a')).toBe('A')
    expect(normalizeRank('t')).toBe('T')
    expect(normalizeRank('j')).toBe('J')
  })

  it('passes valid uppercase ranks through unchanged', () => {
    expect(normalizeRank('A')).toBe('A')
    expect(normalizeRank('5')).toBe('5')
  })

  it('trims surrounding whitespace', () => {
    expect(normalizeRank('  Q  ')).toBe('Q')
    expect(normalizeRank(' 10 ')).toBe('T')
  })

  it('throws on unrecognized input', () => {
    expect(() => normalizeRank('11')).toThrow(/Cannot normalize/)
    expect(() => normalizeRank('Z')).toThrow(/Cannot normalize/)
    expect(() => normalizeRank('')).toThrow(/Cannot normalize/)
  })
})
