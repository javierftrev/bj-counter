import { SPREAD_TC_MIN, SPREAD_TC_MAX } from '../expected/tc-distribution'
import { betAtTC, type BetRampInput } from './bet-ramp'

/**
 * Un bet spread editable: apuesta en dólares por bucket de True Count.
 * Los buckets van de TC ≤ −3 (índice 0) a TC ≥ +6 (índice 9) — la misma
 * resolución que tcDistribution. Bet 0 en un bucket = wong out (no se juega
 * ese count).
 */
export interface SpreadDefinition {
  readonly id: string
  readonly name: string
  /** SPREAD_BUCKET_COUNT apuestas en $, índice 0 = TC ≤ −3 … índice 9 = TC ≥ +6. */
  readonly bets: readonly number[]
}

export const SPREAD_BUCKET_COUNT = SPREAD_TC_MAX - SPREAD_TC_MIN + 1

/** Los TC de cada bucket en orden: [−3, −2, −1, 0, 1, 2, 3, 4, 5, 6]. */
export const SPREAD_BUCKETS: readonly number[] = Array.from(
  { length: SPREAD_BUCKET_COUNT },
  (_, i) => SPREAD_TC_MIN + i,
)

export function spreadBucketIndex(trueCount: number): number {
  const clamped = Math.min(SPREAD_TC_MAX, Math.max(SPREAD_TC_MIN, Math.floor(trueCount)))
  return clamped - SPREAD_TC_MIN
}

export function betForTC(spread: SpreadDefinition, trueCount: number): number {
  return spread.bets[spreadBucketIndex(trueCount)] ?? 0
}

/**
 * Deriva el spread sugerido desde los player settings (el ramp lineal
 * clásico: 1 unidad bajo TC +1, floor(TC) unidades después, cap al max, wong
 * out configurado). Es el punto de partida editable.
 */
export function deriveSuggestedSpread(input: BetRampInput): SpreadDefinition {
  return {
    id: 'suggested',
    name: 'Sugerido (lineal)',
    bets: SPREAD_BUCKETS.map((tc) => betAtTC(input, tc)),
  }
}

/**
 * Spreads predefinidos comunes de la literatura, parametrizados por la unidad. Los
 * multiplicadores son convenciones comunes de la literatura (spread 1-8,
 * 1-12, wonging), no óptimos personalizados — para eso está el editor.
 */
export function predefinedSpreads(unit: number): readonly SpreadDefinition[] {
  const u = Math.max(0, unit)
  const byMultipliers = (id: string, name: string, mult: readonly number[]): SpreadDefinition => ({
    id,
    name,
    bets: mult.map((m) => m * u),
  })

  return [
    //                                     ≤-3 -2 -1  0  1  2  3  4  5  ≥6
    byMultipliers('preset-1-8', 'Spread 1-8', [1, 1, 1, 1, 1, 2, 4, 6, 8, 8]),
    byMultipliers('preset-1-12', 'Spread 1-12', [1, 1, 1, 1, 2, 4, 6, 8, 10, 12]),
    byMultipliers('preset-wong-1-8', 'Wonging 1-8', [0, 0, 0, 1, 1, 2, 4, 6, 8, 8]),
    byMultipliers('preset-flat', 'Plano (sin count)', [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
  ]
}

/**
 * Ratio máximo/mínimo apostado (ignorando wong-outs). Para etiquetar el
 * spread ("1-8") y para warnings.
 */
export function spreadRatio(spread: SpreadDefinition): number {
  const active = spread.bets.filter((b) => b > 0)
  if (active.length === 0) return 0
  const min = Math.min(...active)
  const max = Math.max(...active)
  return min > 0 ? max / min : 0
}
