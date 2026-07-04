import type { Card, Rank } from '../counting/hi-lo'
import { mulberry32 } from '../random/rng'
import type { Action } from '../deviations/types'
import { lookupAction } from '../deviations/deviation-lookup'
import { I18, shouldTakeInsurance, INSURANCE_THRESHOLD } from '../deviations/illustrious-18'
import { FAB_4 } from '../deviations/fab-4'
import { betForTC, type SpreadDefinition } from '../ramp/bet-spread'

/**
 * Generadores deterministas (por seed) de preguntas para los drills. Cada
 * generador recibe el rng para que la secuencia sea reproducible.
 */

const TEN_RANKS: readonly Rank[] = ['T', 'J', 'Q', 'K']
const ALL_RANKS: readonly Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']

function pick<T>(rng: () => number, items: readonly T[]): T {
  const item = items[Math.floor(rng() * items.length)]
  if (item === undefined) throw new Error('pick from empty list')
  return item
}

function card(rng: () => number, rank: Rank): Card {
  const suits = ['spades', 'hearts', 'diamonds', 'clubs'] as const
  return { rank, suit: pick(rng, suits) }
}

/** Rank concreto para un valor 2-11 (10 → figura aleatoria, 11 → A). */
function rankForValue(rng: () => number, value: number): Rank {
  if (value === 11) return 'A'
  if (value === 10) return pick(rng, TEN_RANKS)
  return String(value) as Rank
}

/** Dos cartas duras (sin As, sin par) que suman `total`. */
function hardTwoCards(rng: () => number, total: number): readonly [Card, Card] {
  const min = Math.max(2, total - 10)
  const max = Math.min(10, total - 2)
  const options: number[] = []
  for (let x = min; x <= max; x++) {
    if (x * 2 === total) continue // evitar pares accidentales (cambiarían la jugada)
    options.push(x)
  }
  const x = options.length > 0 ? pick(rng, options) : Math.max(2, Math.floor(total / 2) - 1)
  return [card(rng, rankForValue(rng, x)), card(rng, rankForValue(rng, total - x))]
}

export interface StrategyQuestion {
  readonly playerCards: readonly [Card, Card]
  readonly dealerUp: Card
  /** Contexto ya resuelto para validar. */
  readonly player: number
  readonly isSoft: boolean
  readonly isPair: boolean
  readonly dealer: number
  readonly correct: Action
}

function questionFrom(
  rng: () => number,
  playerCards: readonly [Card, Card],
  player: number,
  isSoft: boolean,
  isPair: boolean,
  surrenderAllowed: boolean,
  trueCount: number,
  dealerValue?: number,
): StrategyQuestion {
  const dealer = dealerValue ?? pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  const correct = lookupAction({
    player,
    dealer,
    isSoft,
    isPair,
    trueCount,
    surrenderAllowed,
    doubleAfterSplit: true,
  })
  return {
    playerCards,
    dealerUp: card(rng, rankForValue(rng, dealer)),
    player,
    isSoft,
    isPair,
    dealer,
    correct,
  }
}

/**
 * Pregunta de Basic Strategy (TC 0 fijo, mesa sin surrender para que la
 * respuesta sea el chart puro). Sesgada a manos con decisión real: 60% hard
 * 9-17, 20% soft, 20% pares.
 */
export function basicStrategyQuestion(rng: () => number): StrategyQuestion {
  const roll = rng()
  if (roll < 0.6) {
    const total = 9 + Math.floor(rng() * 9) // 9..17
    return questionFrom(rng, hardTwoCards(rng, total), total, false, false, false, 0)
  }
  if (roll < 0.8) {
    const kicker = 2 + Math.floor(rng() * 8) // A,2..A,9
    const cards: readonly [Card, Card] = [card(rng, 'A'), card(rng, rankForValue(rng, kicker))]
    return questionFrom(rng, cards, 11 + kicker, true, false, false, 0)
  }
  const pairOptions = [2, 3, 4, 6, 7, 8, 9, 10, 11]
  const value = pick(rng, pairOptions)
  const cards: readonly [Card, Card] = [
    card(rng, rankForValue(rng, value)),
    card(rng, rankForValue(rng, value)),
  ]
  return questionFrom(rng, cards, value, false, true, false, 0)
}

export type DeviationQuestion =
  | (StrategyQuestion & {
      readonly kind: 'play'
      readonly trueCount: number
      readonly surrenderAllowed: boolean
    })
  | {
      readonly kind: 'insurance'
      readonly playerCards: readonly [Card, Card]
      readonly dealerUp: Card
      readonly trueCount: number
      readonly correctTake: boolean
    }

/**
 * Pregunta de deviations: un índice real (I18/Fab 4/insurance) con un TC
 * sorteado alrededor de su threshold — a veces dispara, a veces no. Los
 * escenarios Fab 4 usan mesa con surrender; los I18 sin surrender, para que
 * cada pregunta enseñe SU índice.
 */
export function deviationQuestion(rng: () => number): DeviationQuestion {
  const roll = rng()
  const offset = Math.floor(rng() * 5) - 2 // −2..+2

  if (roll < 0.18) {
    const trueCount = INSURANCE_THRESHOLD + offset
    const total = 12 + Math.floor(rng() * 8)
    return {
      kind: 'insurance',
      playerCards: hardTwoCards(rng, total),
      dealerUp: card(rng, 'A'),
      trueCount,
      correctTake: shouldTakeInsurance(trueCount),
    }
  }

  const useFab4 = roll < 0.44
  const entry = useFab4 ? pick(rng, FAB_4) : pick(rng, I18)
  const trueCount = entry.threshold + offset

  const isPair = entry.isPair
  const cards: readonly [Card, Card] = isPair
    ? [card(rng, rankForValue(rng, entry.player)), card(rng, rankForValue(rng, entry.player))]
    : hardTwoCards(rng, entry.player)

  const base = questionFrom(
    rng,
    cards,
    entry.player,
    entry.isSoft,
    isPair,
    useFab4,
    trueCount,
    entry.dealer,
  )
  return { ...base, kind: 'play', trueCount, surrenderAllowed: useFab4 }
}

export interface TcQuestion {
  readonly runningCount: number
  readonly decksRemaining: number
  /** floor(RC / decks) — la convención de índices del proyecto. */
  readonly correct: number
}

export function tcQuestion(rng: () => number): TcQuestion {
  let rc = Math.floor(rng() * 25) - 12 // −12..+12
  if (rc === 0 && rng() < 0.8) rc = pick(rng, [-7, -3, 3, 5, 8])
  const decksRemaining = (1 + Math.floor(rng() * 11)) / 2 // 0.5..5.5
  return {
    runningCount: rc,
    decksRemaining,
    correct: Math.floor(rc / decksRemaining),
  }
}

export interface BetQuestion {
  readonly trueCount: number
  readonly correctBet: number
  /** Opciones únicas del spread, ordenadas, para multiple choice. */
  readonly options: readonly number[]
}

/**
 * El sampling NO usa la distribución real de TCs: concentraría ~70% de las
 * preguntas en counts ≤ 0 donde la respuesta siempre es la mínima (feedback
 * de uso real). Para entrenar la ESCALERA se sesga a donde la apuesta cambia:
 * 70% uniforme en TC +1..+6, 30% uniforme en −3..0 (wong-out/mínima siguen
 * apareciendo, sin dominar).
 */
export function betQuestion(rng: () => number, spread: SpreadDefinition): BetQuestion {
  const trueCount =
    rng() < 0.7
      ? 1 + Math.floor(rng() * 6) // +1..+6
      : -3 + Math.floor(rng() * 4) // −3..0
  const options = [...new Set(spread.bets)].sort((a, b) => a - b)
  return { trueCount, correctBet: betForTC(spread, trueCount), options }
}

/** rng listo para una sesión de drill. */
export function drillRng(seed: number): () => number {
  return mulberry32(seed)
}

/** Acción → etiqueta corta para botones/feedback. */
export function actionLabel(action: Action): string {
  switch (action) {
    case 'H':
      return 'Hit'
    case 'S':
      return 'Stand'
    case 'D':
    case 'Dh':
    case 'Ds':
      return 'Double'
    case 'P':
      return 'Split'
    case 'R':
      return 'Surrender'
  }
}

/** Colapsa la acción del chart a las 5 jugadas concretas de una mano fresca. */
export function collapseForFreshHand(action: Action): 'H' | 'S' | 'D' | 'P' | 'R' {
  if (action === 'Dh' || action === 'Ds') return 'D'
  return action
}
