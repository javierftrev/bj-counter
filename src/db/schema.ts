import type { Session, ActiveSession } from '../types/session'
import type { PracticeRound, ActiveDrill } from '../types/practice'
import type { RulePreset } from '../types/preset'
import type { UserPreferences } from '../types/preferences'
import type { DrillResult } from '../types/training'

export const DEXIE_DB_NAME = 'bj-counter'

export type DbVersion = 3

export const DEXIE_STORES_V1 = {
  sessions: 'id, startedAt, location',
  practiceRounds: 'id, timestamp, accuracy',
  rulePresets: 'id, name',
  preferences: 'key',
  activeDrill: 'id',
} as const

/**
 * v2: la sesión activa persiste (0 o 1 filas) para sobrevivir refresh/kill del
 * OS — mismo patrón que activeDrill. Dexie mergea con las tablas de v1.
 */
export const DEXIE_STORES_V2_DELTA = {
  activeSession: 'id',
} as const

/** v3: resultados de los drills del Training Suite (Fase C). */
export const DEXIE_STORES_V3_DELTA = {
  drillResults: 'id, timestamp, drillType',
} as const

export type PreferencesRow = {
  readonly key: 'user'
  readonly value: UserPreferences
}

export type DbSchema = {
  readonly sessions: Session
  readonly practiceRounds: PracticeRound
  readonly rulePresets: RulePreset
  readonly preferences: PreferencesRow
  readonly activeDrill: ActiveDrill
  readonly activeSession: ActiveSession
  readonly drillResults: DrillResult
}

export type DbTableName = keyof DbSchema
