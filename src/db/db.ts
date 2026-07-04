import Dexie, { type Table } from 'dexie'
import {
  DEXIE_DB_NAME,
  DEXIE_STORES_V1,
  DEXIE_STORES_V2_DELTA,
  DEXIE_STORES_V3_DELTA,
  type PreferencesRow,
} from './schema'
import type { Session, ActiveSession } from '../types/session'
import type { PracticeRound, ActiveDrill } from '../types/practice'
import type { RulePreset } from '../types/preset'
import type { DrillResult } from '../types/training'

export class AppDatabase extends Dexie {
  declare sessions: Table<Session, string>
  declare practiceRounds: Table<PracticeRound, string>
  declare rulePresets: Table<RulePreset, string>
  declare preferences: Table<PreferencesRow, string>
  declare activeDrill: Table<ActiveDrill, string>
  declare activeSession: Table<ActiveSession, string>
  declare drillResults: Table<DrillResult, string>

  constructor() {
    super(DEXIE_DB_NAME)
    this.version(1).stores(DEXIE_STORES_V1)
    this.version(2).stores(DEXIE_STORES_V2_DELTA)
    this.version(3).stores(DEXIE_STORES_V3_DELTA)
  }
}

let _instance: AppDatabase | null = null

export function getDb(): AppDatabase {
  if (_instance === null) {
    _instance = new AppDatabase()
  }
  return _instance
}

export function resetDb(): void {
  if (_instance !== null) {
    _instance.close()
    _instance = null
  }
}
