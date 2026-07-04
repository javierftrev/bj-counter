import type { TableRules } from '../core/edge/house-edge'
import type { BetRampInput } from '../core/ramp/bet-ramp'

export interface Session {
  readonly id: string
  readonly startedAt: number
  readonly endedAt: number | null
  readonly pausedDuration: number
  readonly location: string | null
  readonly startingBankroll: number
  readonly endingBankroll: number | null
  readonly roundsPerHour: number
  readonly tableRulesSnapshot: TableRules
  readonly betRampSnapshot: BetRampInput | null
  readonly notes: string | null
  /** Gastos del trip/sesión en $ (viáticos, comps no cubiertos). Ausente en sesiones pre-Fase D. */
  readonly expenses?: number
  /** Intel por casino ("pen: 75%", "heat: bajo"). Ausente en sesiones antiguas. */
  readonly customFields?: Readonly<Record<string, string>>
}

export interface ActiveSession extends Omit<Session, 'endedAt' | 'endingBankroll'> {
  readonly endedAt: null
  readonly endingBankroll: null
  readonly isPaused: boolean
  readonly pauseStartedAt: number | null
}

export function elapsedMs(active: ActiveSession, now: number = Date.now()): number {
  if (active.isPaused && active.pauseStartedAt !== null) {
    return active.pauseStartedAt - active.startedAt - active.pausedDuration
  }
  return now - active.startedAt - active.pausedDuration
}

/**
 * Manos jugadas estimadas a partir del tiempo de mesa y rounds por hora.
 */
export function estimatedHandsPlayed(elapsedMillis: number, roundsPerHour: number): number {
  if (roundsPerHour <= 0 || elapsedMillis <= 0) return 0
  const hours = elapsedMillis / (1000 * 60 * 60)
  return Math.floor(hours * roundsPerHour)
}

/** Tiempo de mesa de una sesión cerrada (0 si sigue abierta). */
export function sessionDurationMs(session: Session): number {
  if (session.endedAt === null) return 0
  return session.endedAt - session.startedAt - session.pausedDuration
}

/** Profit de juego: bankroll final − inicial (0 si no cerró). */
export function sessionProfit(session: Session): number {
  if (session.endingBankroll === null) return 0
  return session.endingBankroll - session.startingBankroll
}

export function sessionExpenses(session: Session): number {
  return session.expenses ?? 0
}

/** Neto del viaje: profit de juego menos gastos. */
export function sessionNetProfit(session: Session): number {
  return sessionProfit(session) - sessionExpenses(session)
}

/** $/hr de juego. null si la sesión no tiene tiempo de mesa. */
export function sessionDollarsPerHour(session: Session): number | null {
  const hours = sessionDurationMs(session) / 3_600_000
  if (hours <= 0) return null
  return sessionProfit(session) / hours
}
