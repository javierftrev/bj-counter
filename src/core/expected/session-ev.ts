import { houseEdge, penetrationOf, type TableRules } from '../edge/house-edge'
import { betAtTC, type BetRampInput } from '../ramp/bet-ramp'
import { tcDistribution } from './tc-distribution'

/**
 * Per-unit edge gain per +1 unit of True Count para Hi-Lo. Valor de referencia
 * (Schlesinger, "Blackjack Attack"): ~0.50% por TC. Asumimos modelo lineal.
 */
export const EDGE_GAIN_PER_TC_HI_LO = 0.005

export interface SessionEvInput {
  readonly rules: TableRules
  readonly betRamp: BetRampInput
  readonly roundsPerHour: number
  /** Tiempo efectivo jugado en ms (descontando pausas). */
  readonly elapsedMs: number
}

/**
 * Edge del jugador para un True Count dado bajo Hi-Lo. Devuelve un fraction
 * (positivo = favor jugador, negativo = favor casa).
 */
export function playerEdgeAtTC(houseEdgeAtZero: number, trueCount: number): number {
  return trueCount * EDGE_GAIN_PER_TC_HI_LO - houseEdgeAtZero
}

/**
 * EV esperado (en dólares) para una sesión dado:
 *  - Las reglas de la mesa (house edge at TC=0 fixed)
 *  - El bet ramp (size por TC)
 *  - Rounds por hora
 *  - Tiempo jugado (ms)
 *
 * Calcula:
 *   EV = hands × Σ_TC P(TC) × bet(TC) × playerEdge(TC)
 */
export function sessionExpectedValue(input: SessionEvInput): number {
  if (input.elapsedMs <= 0 || input.roundsPerHour <= 0) return 0
  const hours = input.elapsedMs / (1000 * 60 * 60)
  const hands = hours * input.roundsPerHour
  const baseEdge = houseEdge(input.rules)
  const distribution = tcDistribution(input.rules.decks, penetrationOf(input.rules))

  let evPerHand = 0
  for (const [tc, prob] of distribution) {
    const bet = betAtTC(input.betRamp, tc)
    if (bet === 0) continue
    const edge = playerEdgeAtTC(baseEdge, tc)
    evPerHand += prob * bet * edge
  }

  return evPerHand * hands
}
