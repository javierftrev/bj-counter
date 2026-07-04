export type Rank =
  | '2' | '3' | '4' | '5' | '6'
  | '7' | '8' | '9'
  | 'T' | 'J' | 'Q' | 'K' | 'A'

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs'

export type Card = {
  readonly rank: Rank
  readonly suit?: Suit
}

const HI_LO_VALUES = {
  '2': 1,
  '3': 1,
  '4': 1,
  '5': 1,
  '6': 1,
  '7': 0,
  '8': 0,
  '9': 0,
  'T': -1,
  'J': -1,
  'Q': -1,
  'K': -1,
  'A': -1,
} as const

const VALID_RANKS = new Set<string>(Object.keys(HI_LO_VALUES))

export function hiLoValue(card: Card): number {
  const value = HI_LO_VALUES[card.rank]
  if (value === undefined) {
    throw new Error(`Invalid rank: ${card.rank}`)
  }
  return value
}

export function normalizeRank(input: string): Rank {
  const trimmed = input.trim()
  if (trimmed === '10') return 'T'
  const upper = trimmed.toUpperCase()
  if (VALID_RANKS.has(upper)) {
    return upper as Rank
  }
  throw new Error(`Cannot normalize rank: ${input}`)
}
