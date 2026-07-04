import type { Card } from '../../core/counting/hi-lo'

const SUIT_GLYPHS = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
} as const

interface MiniCardProps {
  readonly card: Card
  readonly hidden?: boolean
}

/** Carta compacta para manos de juego/quiz (CardDisplay es la grande del drill de conteo). */
export function MiniCard({ card, hidden = false }: MiniCardProps) {
  if (hidden) {
    return (
      <span
        className="inline-flex h-14 w-10 items-center justify-center rounded-lg border border-border bg-accent/20 text-lg"
        aria-label="Carta oculta"
        data-testid="mini-card-hidden"
      >
        ?
      </span>
    )
  }
  const suit = card.suit !== undefined ? SUIT_GLYPHS[card.suit] : ''
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds'
  return (
    <span
      className="inline-flex h-14 w-10 flex-col items-center justify-center rounded-lg border border-border bg-surface font-bold tabular-nums"
      aria-label={`${card.rank}${suit}`}
      data-testid="mini-card"
    >
      <span className="text-base leading-none">{card.rank}</span>
      <span className={`text-sm leading-none ${isRed ? 'text-negative' : ''}`}>{suit}</span>
    </span>
  )
}
