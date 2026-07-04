export const HI_LO_VARIANCE_PER_UNIT = 1.32

export function riskOfRuin(
  bankroll: number,
  avgBet: number,
  edgePerUnit: number,
  variancePerUnit: number = HI_LO_VARIANCE_PER_UNIT,
): number {
  if (edgePerUnit <= 0) return 1.0
  if (bankroll <= 0) return 1.0
  if (avgBet <= 0) return 1.0
  if (variancePerUnit <= 0) return 1.0

  const units = bankroll / avgBet
  return Math.exp((-2 * edgePerUnit * units) / variancePerUnit)
}

/**
 * RoR de difusión parametrizada directamente en dólares: exp(−2·μ·B/σ²), con
 * μ = EV por mano ($) y σ² = varianza por mano ($²). Para bet spreads la
 * varianza correcta es E[bet²]·var_unit — usar `riskOfRuin` con el avg bet
 * plano subestima el riesgo (Jensen: E[bet²] ≥ E[bet]²).
 */
export function riskOfRuinDollars(
  bankroll: number,
  evPerHand: number,
  variancePerHand: number,
): number {
  if (bankroll <= 0) return 1.0
  if (evPerHand <= 0) return 1.0
  if (variancePerHand <= 0) return 1.0

  return Math.exp((-2 * evPerHand * bankroll) / variancePerHand)
}

export function riskOfRuinToGoal(
  bankroll: number,
  goal: number,
  avgBet: number,
  edgePerUnit: number,
  variancePerUnit: number = HI_LO_VARIANCE_PER_UNIT,
): number {
  if (edgePerUnit <= 0) return 1.0
  if (bankroll <= 0) return 1.0
  if (goal <= bankroll) return 0
  if (avgBet <= 0) return 1.0
  if (variancePerUnit <= 0) return 1.0

  const u = bankroll / avgBet
  const g = goal / avgBet
  const a = (-2 * edgePerUnit) / variancePerUnit

  const numerator = 1 - Math.exp(a * u)
  const denominator = 1 - Math.exp(a * g)

  if (denominator === 0) return 1.0

  return 1 - numerator / denominator
}

export type SCOREInput = {
  readonly edgePerHour: number
  readonly stdDevPerHour: number
}

export function score(input: SCOREInput): number {
  const sd = input.stdDevPerHour
  if (sd <= 0) return 0
  const ratio = input.edgePerHour / sd
  return ratio * ratio * 10000
}
