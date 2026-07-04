import type { Card, Suit } from '../../core/counting/hi-lo'

type CardDisplayProps = {
  readonly card: Card | null
}

const SUIT_GLYPHS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
}

function suitColor(suit: Suit | undefined): string {
  if (suit === 'hearts' || suit === 'diamonds') return 'text-negative'
  return 'text-text'
}

export function CardDisplay({ card }: CardDisplayProps) {
  if (card === null) {
    return (
      <div
        className="flex h-48 w-32 items-center justify-center rounded-2xl border border-dashed border-border text-3xl text-muted"
        data-testid="card-display"
        data-empty="true"
      >
        —
      </div>
    )
  }

  const glyph = card.suit !== undefined ? SUIT_GLYPHS[card.suit] : ''

  return (
    <div
      className="flex h-48 w-32 flex-col items-center justify-center rounded-2xl border-2 border-border bg-surface shadow-lg"
      data-testid="card-display"
      data-rank={card.rank}
    >
      <div className={`text-6xl font-bold tabular-nums ${suitColor(card.suit)}`}>
        {card.rank}
      </div>
      <div className={`mt-2 text-4xl ${suitColor(card.suit)}`}>{glyph}</div>
    </div>
  )
}
