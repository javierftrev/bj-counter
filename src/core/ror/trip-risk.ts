/**
 * Riesgo de trip con horizonte finito: probabilidad de perder el trip
 * bankroll DENTRO de un número dado de manos (a diferencia de riskOfRuin,
 * que es a horizonte infinito).
 *
 * Modelo: el bankroll como browniano con drift (μ = EV por mano, σ² =
 * varianza por mano — la del spread real vía analyzeSpread). Probabilidad de
 * tocar la barrera −B antes de N manos, por el principio de reflexión:
 *
 *   P = Φ((−B − μN)/(σ√N)) + e^(−2μB/σ²) · Φ((−B + μN)/(σ√N))
 *
 * Con N → ∞ y μ > 0 converge a e^(−2μB/σ²) — exactamente riskOfRuinDollars.
 * Verificada contra Monte Carlo independiente en el test.
 */

const SQRT_2 = Math.SQRT2
const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI)

/** erf via Abramowitz & Stegun 7.1.26 (|error| ≤ 1.5e-7). */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const poly =
    t *
    (0.254829592 +
      t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  return sign * (1 - poly * Math.exp(-ax * ax))
}

/** CDF de la normal estándar. */
export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / SQRT_2))
}

/**
 * log Φ(z) estable para colas profundas (z muy negativo), donde la erf
 * aproximada pierde precisión relativa. Mills ratio de primer orden.
 */
function logNormalCdf(z: number): number {
  if (z > -8) {
    return Math.log(Math.max(normalCdf(z), Number.MIN_VALUE))
  }
  return -0.5 * z * z - Math.log(-z) - LOG_SQRT_2PI
}

export interface TripRuinInput {
  /** Cash del trip en dólares (barrera de ruina). */
  readonly tripBankroll: number
  readonly evPerHand: number
  readonly variancePerHand: number
  readonly hands: number
}

export function tripRuinProbability(input: TripRuinInput): number {
  const { tripBankroll: bankroll, evPerHand: mu, variancePerHand: variance, hands } = input

  if (bankroll <= 0) return 1
  if (hands <= 0) return 0
  if (variance <= 0) {
    // Proceso determinista: ruina sólo si el drift negativo consume el bankroll.
    return mu * hands <= -bankroll ? 1 : 0
  }

  const sigmaN = Math.sqrt(variance * hands)
  const drift = mu * hands
  const term1 = normalCdf((-bankroll - drift) / sigmaN)
  // Segundo término en log-space: e^(−2μB/σ²) explota con μ < 0 y Φ() se
  // hunde a 0 — el producto directo daría Infinity × 0 = NaN.
  const logTerm2 = (-2 * mu * bankroll) / variance + logNormalCdf((-bankroll + drift) / sigmaN)
  const term2 = Math.exp(logTerm2)

  return Math.min(1, Math.max(0, term1 + term2))
}

export interface RecommendedTripBankrollInput {
  /** Riesgo objetivo del trip, p.ej. 0.05. */
  readonly targetRisk: number
  readonly evPerHand: number
  readonly variancePerHand: number
  readonly hands: number
  /** Tope de búsqueda (no recomendar más cash del que existe). */
  readonly maxBankroll: number
}

/**
 * El trip bankroll mínimo cuyo riesgo queda en o bajo el objetivo — cuánto
 * cash llevar. Búsqueda binaria sobre tripRuinProbability (monótona
 * decreciente en bankroll). Devuelve null si ni maxBankroll alcanza.
 */
export function recommendedTripBankroll(input: RecommendedTripBankrollInput): number | null {
  const { targetRisk, evPerHand, variancePerHand, hands, maxBankroll } = input
  if (maxBankroll <= 0 || targetRisk <= 0 || targetRisk >= 1) return null

  const riskAt = (bankroll: number): number =>
    tripRuinProbability({ tripBankroll: bankroll, evPerHand, variancePerHand, hands })

  if (riskAt(maxBankroll) > targetRisk) return null

  let low = 0
  let high = maxBankroll
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    if (riskAt(mid) > targetRisk) {
      low = mid
    } else {
      high = mid
    }
  }
  return high
}
