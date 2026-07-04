import { describe, it, expect } from 'vitest'
import {
  createShoe,
  dealCard,
  cardsRemaining,
  decksRemaining,
  totalCards,
  isAtCutCard,
} from './shoe'

describe('createShoe', () => {
  it('1-deck shoe has 52 cards', () => {
    const shoe = createShoe(1, 0)
    expect(cardsRemaining(shoe)).toBe(52)
    expect(totalCards(shoe)).toBe(52)
  })

  it('6-deck shoe has 312 cards', () => {
    const shoe = createShoe(6, 0)
    expect(cardsRemaining(shoe)).toBe(312)
  })

  it('contains all 13 ranks per deck', () => {
    const shoe = createShoe(1, 0)
    const ranks = new Set(shoe.cards.map((c) => c.rank))
    expect(ranks.size).toBe(13)
  })

  it('contains 4 of each rank in a single deck', () => {
    const shoe = createShoe(1, 0)
    const counts = new Map<string, number>()
    for (const c of shoe.cards) {
      counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1)
    }
    for (const count of counts.values()) {
      expect(count).toBe(4)
    }
  })

  it('contains 24 of each rank in a 6-deck shoe', () => {
    const shoe = createShoe(6, 0)
    const counts = new Map<string, number>()
    for (const c of shoe.cards) {
      counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1)
    }
    for (const count of counts.values()) {
      expect(count).toBe(24)
    }
  })

  it('produces deterministic order given same seed', () => {
    const a = createShoe(1, 12345)
    const b = createShoe(1, 12345)
    for (let i = 0; i < a.cards.length; i++) {
      expect(a.cards[i]).toEqual(b.cards[i])
    }
  })

  it('produces different orders for different seeds', () => {
    const a = createShoe(1, 12345)
    const b = createShoe(1, 99999)
    let differences = 0
    for (let i = 0; i < a.cards.length; i++) {
      if (a.cards[i]?.rank !== b.cards[i]?.rank || a.cards[i]?.suit !== b.cards[i]?.suit) {
        differences++
      }
    }
    expect(differences).toBeGreaterThan(20)
  })

  it('throws on non-positive or non-integer deckCount', () => {
    expect(() => createShoe(0, 0)).toThrow()
    expect(() => createShoe(-1, 0)).toThrow()
    expect(() => createShoe(1.5, 0)).toThrow()
  })
})

describe('dealCard', () => {
  it('returns the top card and a new shoe with one less card', () => {
    const shoe = createShoe(1, 42)
    const result = dealCard(shoe)
    expect(result.card).toEqual(shoe.cards[0])
    expect(cardsRemaining(result.shoe)).toBe(51)
    expect(result.shoe.cardsDealt).toBe(1)
  })

  it('does not mutate the original shoe', () => {
    const shoe = createShoe(1, 42)
    dealCard(shoe)
    expect(cardsRemaining(shoe)).toBe(52)
    expect(shoe.cardsDealt).toBe(0)
  })

  it('throws when dealing from empty shoe', () => {
    let shoe = createShoe(1, 42)
    for (let i = 0; i < 52; i++) {
      shoe = dealCard(shoe).shoe
    }
    expect(() => dealCard(shoe)).toThrow(/empty/)
  })

  it('preserves originalDeckCount across deals', () => {
    const shoe = createShoe(6, 7)
    const next = dealCard(shoe).shoe
    expect(next.originalDeckCount).toBe(6)
  })
})

describe('decksRemaining', () => {
  it('starts at deckCount', () => {
    expect(decksRemaining(createShoe(6, 0))).toBe(6)
    expect(decksRemaining(createShoe(1, 0))).toBe(1)
  })

  it('decreases as cards are dealt (in 1/52 increments)', () => {
    let shoe = createShoe(6, 0)
    for (let i = 0; i < 26; i++) {
      shoe = dealCard(shoe).shoe
    }
    expect(decksRemaining(shoe)).toBeCloseTo(5.5, 4)
  })
})

describe('isAtCutCard', () => {
  it('false at start of shoe regardless of cut percentage', () => {
    const shoe = createShoe(6, 0)
    expect(isAtCutCard(shoe, 0.5)).toBe(false)
    expect(isAtCutCard(shoe, 0.75)).toBe(false)
  })

  it('true after dealing past the cut percentage', () => {
    let shoe = createShoe(6, 0)
    const cutAt = 0.75
    const cardsBeforeCut = Math.ceil(312 * cutAt)
    for (let i = 0; i < cardsBeforeCut; i++) {
      shoe = dealCard(shoe).shoe
    }
    expect(isAtCutCard(shoe, cutAt)).toBe(true)
  })
})
