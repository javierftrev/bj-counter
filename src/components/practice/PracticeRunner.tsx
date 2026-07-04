import { useEffect, useMemo } from 'react'
import type { ActiveDrill } from '../../types/practice'
import { PRACTICE_SPEED_MS, drillTotalCards } from '../../types/practice'
import { createShoe, dealCard } from '../../core/deck/shoe'
import type { Card } from '../../core/counting/hi-lo'
import { CardDisplay } from './CardDisplay'

type PracticeRunnerProps = {
  readonly drill: ActiveDrill
  readonly onTick: () => void
  readonly onDone: () => void
  readonly onAbandon: () => void
}

function cardAtPosition(seed: number, deckCount: number, position: number): Card | null {
  if (position <= 0) return null
  let shoe = createShoe(deckCount, seed)
  let card: Card | null = null
  for (let i = 0; i < position; i++) {
    const result = dealCard(shoe)
    card = result.card
    shoe = result.shoe
  }
  return card
}

export function PracticeRunner({ drill, onTick, onDone, onAbandon }: PracticeRunnerProps) {
  const currentCard = useMemo(
    () => cardAtPosition(drill.shoeSeed, drill.deckCount, drill.position),
    [drill.shoeSeed, drill.deckCount, drill.position],
  )

  const drillTotal = drillTotalCards(drill.deckCount)
  const isAtCutCard = drill.position >= drillTotal

  // Al llegar al cut card el drill termina solo — pasa a pedir el count final.
  useEffect(() => {
    if (isAtCutCard) onDone()
  }, [isAtCutCard, onDone])

  useEffect(() => {
    if (isAtCutCard) return
    const intervalMs = PRACTICE_SPEED_MS[drill.speed]
    const handle = window.setInterval(onTick, intervalMs)
    return () => window.clearInterval(handle)
  }, [drill.speed, onTick, isAtCutCard])

  const totalCards = drill.deckCount * 52
  const penetration = Math.round((drill.position / totalCards) * 100)

  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <div className="text-xs uppercase tracking-widest text-muted">
        Carta {drill.position} de {drillTotal}
      </div>

      <CardDisplay card={currentCard} />

      <div className="flex flex-col items-center gap-1">
        <div className="text-xs uppercase tracking-widest text-muted">Penetración</div>
        <div className="text-sm tabular-nums text-text">{penetration}%</div>
      </div>

      <div className="flex w-full max-w-xs gap-3">
        <button
          type="button"
          className="flex-1 rounded-xl border border-border bg-surface py-3 text-sm text-muted active:scale-95"
          onClick={onAbandon}
        >
          Abandonar
        </button>
        <button
          type="button"
          className="flex-1 rounded-xl bg-accent py-3 text-base font-bold text-bg active:scale-95"
          onClick={onDone}
        >
          Listo
        </button>
      </div>
    </div>
  )
}
