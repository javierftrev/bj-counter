import type { Card, Rank } from '../counting/hi-lo'

export interface HandValue {
  readonly total: number
  /** true si hay un As contando como 11 (la mano no revienta con una carta de 10). */
  readonly isSoft: boolean
}

const RANK_VALUES: Record<Rank, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  J: 10,
  Q: 10,
  K: 10,
  A: 11,
}

export function cardValue(rank: Rank): number {
  return RANK_VALUES[rank]
}

export function handValue(cards: readonly Card[]): HandValue {
  let total = 0
  let acesAsEleven = 0
  for (const card of cards) {
    total += RANK_VALUES[card.rank]
    if (card.rank === 'A') acesAsEleven++
  }
  while (total > 21 && acesAsEleven > 0) {
    total -= 10
    acesAsEleven--
  }
  return { total, isSoft: acesAsEleven > 0 }
}

export function isBust(cards: readonly Card[]): boolean {
  return handValue(cards).total > 21
}

/** Natural: 21 con exactamente 2 cartas. El caller decide si viene de split (no cuenta). */
export function isBlackjack(cards: readonly Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21
}

/** Par por VALOR (T y Q se pueden splitear juntas, como en la mayoría de casinos). */
export function isPair(cards: readonly Card[]): boolean {
  const [a, b] = cards
  if (cards.length !== 2 || a === undefined || b === undefined) return false
  return RANK_VALUES[a.rank] === RANK_VALUES[b.rank]
}

/** Valor del par para el lookup de estrategia (A,A → 11; T,Q → 10). */
export function pairValue(cards: readonly Card[]): number {
  const first = cards[0]
  if (first === undefined) return 0
  return first.rank === 'A' ? 11 : RANK_VALUES[first.rank]
}
