export type DrillType =
  | 'counting'
  | 'basicStrategy'
  | 'deviations'
  | 'tcConversion'
  | 'betSpread'
  | 'freePlay'

export const DRILL_LABELS: Record<DrillType, string> = {
  counting: 'Conteo (RC)',
  basicStrategy: 'Basic Strategy',
  deviations: 'Deviations',
  tcConversion: 'True Count',
  betSpread: 'Bet Spread',
  freePlay: 'Free Play',
}

/** Una pregunta fallada, para el review de problem hands. */
export interface DrillMiss {
  readonly prompt: string
  readonly given: string
  readonly correct: string
}

export interface DrillResult {
  readonly id: string
  readonly timestamp: number
  readonly drillType: DrillType
  readonly questions: number
  readonly correct: number
  readonly misses: readonly DrillMiss[]
}

export function accuracyOf(result: Pick<DrillResult, 'questions' | 'correct'>): number {
  return result.questions > 0 ? result.correct / result.questions : 0
}
