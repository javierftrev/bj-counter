export type PracticeSpeed = 'slow' | 'medium' | 'fast' | 'casino'

export const PRACTICE_SPEED_MS: Record<PracticeSpeed, number> = {
  slow: 2000,
  medium: 1000,
  fast: 500,
  casino: 250,
}

export type PracticeRound = {
  readonly id: string
  readonly timestamp: number
  readonly deckCount: number
  readonly speed: PracticeSpeed
  readonly cardsShown: number
  readonly finalRcCorrect: number
  readonly finalRcUser: number
  readonly durationMs: number
  readonly accuracy: number
}

export type ActiveDrill = {
  readonly id: 'current'
  readonly shoeSeed: number
  readonly deckCount: number
  readonly speed: PracticeSpeed
  readonly position: number
  readonly startedAt: number
  readonly lastActionAt: number
}

export const RESUME_THRESHOLD_MS = 15 * 60 * 1000

export function shouldAutoResume(drill: ActiveDrill, now: number = Date.now()): boolean {
  return now - drill.lastActionAt < RESUME_THRESHOLD_MS
}

/** Penetración del drill: se reparte hasta el cut card al 75% del shoe. */
export const DRILL_PENETRATION = 0.75

/** Total de cartas que reparte un drill antes de pedir el count final. */
export function drillTotalCards(deckCount: number): number {
  return Math.floor(deckCount * 52 * DRILL_PENETRATION)
}
