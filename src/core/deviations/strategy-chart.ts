import { lookupCell, type StrategyCell } from './deviation-lookup'

export type DealerUpCard = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11

export const DEALER_UPCARDS: readonly DealerUpCard[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

export const HARD_PLAYER_TOTALS: readonly number[] = [
  5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
]

export const SOFT_PLAYER_TOTALS: readonly number[] = [13, 14, 15, 16, 17, 18, 19, 20, 21]

export const PAIR_PLAYER_VALUES: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

export interface StrategyChartParams {
  readonly trueCount: number
  readonly surrenderAllowed: boolean
  readonly doubleAfterSplit: boolean
}

export interface StrategyChartRow {
  readonly player: number
  readonly cells: readonly StrategyCell[]
}

export interface StrategyChart {
  readonly hard: readonly StrategyChartRow[]
  readonly soft: readonly StrategyChartRow[]
  readonly pair: readonly StrategyChartRow[]
}

function buildSection(
  players: readonly number[],
  isSoft: boolean,
  isPair: boolean,
  params: StrategyChartParams,
): StrategyChartRow[] {
  return players.map((player) => ({
    player,
    cells: DEALER_UPCARDS.map((dealer) =>
      lookupCell({
        player,
        dealer,
        isSoft,
        isPair,
        trueCount: params.trueCount,
        surrenderAllowed: params.surrenderAllowed,
        doubleAfterSplit: params.doubleAfterSplit,
      }),
    ),
  }))
}

export function buildStrategyChart(params: StrategyChartParams): StrategyChart {
  return {
    hard: buildSection(HARD_PLAYER_TOTALS, false, false, params),
    soft: buildSection(SOFT_PLAYER_TOTALS, true, false, params),
    pair: buildSection(PAIR_PLAYER_VALUES, false, true, params),
  }
}

/**
 * Label legible para el upcard del dealer (1-based, T para 10, A para 11).
 */
export function dealerLabel(card: DealerUpCard): string {
  if (card === 11) return 'A'
  if (card === 10) return 'T'
  return String(card)
}

/**
 * Label legible para una fila de pares. 11 → A, 10 → T, sino N,N.
 */
export function pairLabel(value: number): string {
  if (value === 11) return 'A,A'
  if (value === 10) return 'T,T'
  return `${value},${value}`
}
