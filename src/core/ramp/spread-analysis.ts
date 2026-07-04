import type { TcDistribution } from '../expected/tc-distribution'
import { playerEdgeAtTC } from '../expected/session-ev'
import { riskOfRuinDollars, HI_LO_VARIANCE_PER_UNIT } from '../ror/risk-of-ruin'
import { betForTC, type SpreadDefinition } from './bet-spread'

export interface SpreadStats {
  readonly evPerHand: number
  readonly variancePerHand: number
  readonly evPerHour: number
  readonly stdDevPerHour: number
  /** Promedio apostado sobre las rondas JUGADAS (excluye wong-outs). */
  readonly avgBet: number
  /** Fracción de rondas que se juegan (1 − prob de wong-out). */
  readonly playFraction: number
  readonly ror: number
  readonly hoursToDouble: number
  /** N0 en horas: horas para que el EV acumulado alcance 1σ (long run). */
  readonly n0Hours: number
}

export interface AnalyzeSpreadInput {
  readonly spread: SpreadDefinition
  readonly distribution: TcDistribution
  readonly houseEdgeAtZero: number
  readonly bankroll: number
  readonly roundsPerHour: number
}

/**
 * Métricas completas de un bet spread sobre una distribución de TC. Única
 * fuente de verdad del análisis — la consumen RampSummary, la comparación de
 * spreads, el Trip Calculator y el Variance Visualizer.
 *
 * EV y varianza son POR RONDA de la distribución (los wong-outs contribuyen
 * 0), así EV/σ² comparten base y el RoR de difusión es consistente.
 */
export function analyzeSpread(input: AnalyzeSpreadInput): SpreadStats {
  let evPerHand = 0
  let variancePerHand = 0
  let weightedBet = 0
  let playFraction = 0

  for (const [tc, prob] of input.distribution) {
    const bet = betForTC(input.spread, tc)
    if (bet <= 0) continue
    playFraction += prob
    weightedBet += prob * bet
    evPerHand += prob * bet * playerEdgeAtTC(input.houseEdgeAtZero, tc)
    variancePerHand += prob * bet * bet * HI_LO_VARIANCE_PER_UNIT
  }

  const avgBet = playFraction > 0 ? weightedBet / playFraction : 0
  const evPerHour = evPerHand * input.roundsPerHour
  const variancePerHour = variancePerHand * input.roundsPerHour
  const stdDevPerHour = Math.sqrt(Math.max(0, variancePerHour))

  const ror = riskOfRuinDollars(input.bankroll, evPerHand, variancePerHand)
  const hoursToDouble = evPerHour > 0 ? input.bankroll / evPerHour : Infinity
  const n0Hands = evPerHand > 0 ? variancePerHand / (evPerHand * evPerHand) : Infinity
  const n0Hours =
    Number.isFinite(n0Hands) && input.roundsPerHour > 0
      ? n0Hands / input.roundsPerHour
      : Infinity

  return {
    evPerHand,
    variancePerHand,
    evPerHour,
    stdDevPerHour,
    avgBet,
    playFraction,
    ror,
    hoursToDouble,
    n0Hours,
  }
}
