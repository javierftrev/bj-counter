import type { Card, Rank, Suit } from '../counting/hi-lo'
import { mulberry32 } from '../random/rng'

const RANKS: readonly Rank[] = ['2','3','4','5','6','7','8','9','T','J','Q','K','A']
const SUITS: readonly Suit[] = ['spades','hearts','diamonds','clubs']

export type Shoe = {
  readonly cards: readonly Card[]
  readonly cardsDealt: number
  readonly originalDeckCount: number
}

function buildOrderedCards(deckCount: number): Card[] {
  const cards: Card[] = []
  for (let d = 0; d < deckCount; d++) {
    for (const rank of RANKS) {
      for (const suit of SUITS) {
        cards.push({ rank, suit })
      }
    }
  }
  return cards
}

function shuffleInPlace(cards: Card[], rng: () => number): void {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const a = cards[i]
    const b = cards[j]
    if (a !== undefined && b !== undefined) {
      cards[i] = b
      cards[j] = a
    }
  }
}

export function createShoe(deckCount: number, seed: number): Shoe {
  if (deckCount <= 0 || !Number.isInteger(deckCount)) {
    throw new Error(`deckCount must be a positive integer, got ${deckCount}`)
  }
  const cards = buildOrderedCards(deckCount)
  const rng = mulberry32(seed)
  shuffleInPlace(cards, rng)
  return {
    cards,
    cardsDealt: 0,
    originalDeckCount: deckCount,
  }
}

export function dealCard(shoe: Shoe): { readonly card: Card; readonly shoe: Shoe } {
  const card = shoe.cards[0]
  if (card === undefined) {
    throw new Error('Cannot deal from empty shoe')
  }
  return {
    card,
    shoe: {
      cards: shoe.cards.slice(1),
      cardsDealt: shoe.cardsDealt + 1,
      originalDeckCount: shoe.originalDeckCount,
    },
  }
}

export function cardsRemaining(shoe: Shoe): number {
  return shoe.cards.length
}

export function decksRemaining(shoe: Shoe): number {
  return shoe.cards.length / 52
}

export function totalCards(shoe: Shoe): number {
  return shoe.originalDeckCount * 52
}

export function isAtCutCard(shoe: Shoe, cutPercentage: number): boolean {
  const total = totalCards(shoe)
  const dealtFraction = shoe.cardsDealt / total
  return dealtFraction >= cutPercentage
}
