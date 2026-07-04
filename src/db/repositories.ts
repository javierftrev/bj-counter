import { getDb } from './db'
import type { Session, ActiveSession } from '../types/session'
import type { PracticeRound, ActiveDrill } from '../types/practice'
import type { RulePreset } from '../types/preset'
import type { UserPreferences } from '../types/preferences'
import { DEFAULT_PREFERENCES } from '../types/preferences'
import type { DrillResult } from '../types/training'

export const sessionRepository = {
  async save(session: Session): Promise<string> {
    return getDb().sessions.put(session)
  },
  async list(): Promise<readonly Session[]> {
    return getDb().sessions.orderBy('startedAt').reverse().toArray()
  },
  async get(id: string): Promise<Session | undefined> {
    return getDb().sessions.get(id)
  },
  async delete(id: string): Promise<void> {
    await getDb().sessions.delete(id)
  },
}

export const practiceRoundRepository = {
  async save(round: PracticeRound): Promise<string> {
    return getDb().practiceRounds.put(round)
  },
  async list(): Promise<readonly PracticeRound[]> {
    return getDb().practiceRounds.orderBy('timestamp').reverse().toArray()
  },
  async clearAll(): Promise<void> {
    await getDb().practiceRounds.clear()
  },
}

export const rulePresetRepository = {
  async save(preset: RulePreset): Promise<string> {
    return getDb().rulePresets.put(preset)
  },
  async list(): Promise<readonly RulePreset[]> {
    return getDb().rulePresets.orderBy('name').toArray()
  },
  async get(id: string): Promise<RulePreset | undefined> {
    return getDb().rulePresets.get(id)
  },
  async delete(id: string): Promise<void> {
    await getDb().rulePresets.delete(id)
  },
}

export const preferencesRepository = {
  async get(): Promise<UserPreferences> {
    const row = await getDb().preferences.get('user')
    return row?.value ?? DEFAULT_PREFERENCES
  },
  async save(prefs: UserPreferences): Promise<void> {
    await getDb().preferences.put({ key: 'user', value: prefs })
  },
}

export const activeDrillRepository = {
  async get(): Promise<ActiveDrill | undefined> {
    return getDb().activeDrill.get('current')
  },
  async save(drill: ActiveDrill): Promise<void> {
    await getDb().activeDrill.put(drill)
  },
  async clear(): Promise<void> {
    await getDb().activeDrill.delete('current')
  },
}

export const drillResultRepository = {
  async save(result: DrillResult): Promise<string> {
    return getDb().drillResults.put(result)
  },
  async list(): Promise<readonly DrillResult[]> {
    return getDb().drillResults.orderBy('timestamp').reverse().toArray()
  },
  async clearAll(): Promise<void> {
    await getDb().drillResults.clear()
  },
}

// La tabla tiene 0 o 1 filas; el id es el de la sesión (nanoid), así que el
// save limpia cualquier fila previa en la misma transacción.
export const activeSessionRepository = {
  async get(): Promise<ActiveSession | undefined> {
    return getDb().activeSession.toCollection().first()
  },
  async save(session: ActiveSession): Promise<void> {
    const db = getDb()
    await db.transaction('rw', db.activeSession, async () => {
      await db.activeSession.clear()
      await db.activeSession.put(session)
    })
  },
  async clear(): Promise<void> {
    await getDb().activeSession.clear()
  },
}

export type BackupBundle = {
  readonly version: 1
  readonly exportedAt: number
  readonly sessions: readonly Session[]
  readonly practiceRounds: readonly PracticeRound[]
  readonly rulePresets: readonly RulePreset[]
  readonly preferences: UserPreferences
  readonly activeDrill: ActiveDrill | null
  /** Ausente en backups pre-v2 del schema; el import lo trata como null. */
  readonly activeSession: ActiveSession | null
  /** Ausente en backups pre-v3; el import lo trata como []. */
  readonly drillResults: readonly DrillResult[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function hasShape(value: unknown, fields: Record<string, 'string' | 'number'>): boolean {
  if (!isRecord(value)) return false
  return Object.entries(fields).every(([key, type]) => typeof value[key] === type)
}

function invalid(what: string): Error {
  return new Error(`Backup inválido: ${what}`)
}

/**
 * Valida la forma de un bundle ANTES de tocar la DB. El import hace
 * clear+bulkPut y IndexedDB no valida shape (sólo keyPath): sin este paso, un
 * JSON corrupto queda guardado y revienta la app en cada arranque al renderizar.
 */
export function validateBackupBundle(input: unknown): BackupBundle {
  if (!isRecord(input)) throw invalid('no es un objeto')
  if (input.version !== 1) {
    throw new Error(`Unsupported backup version: ${String(input.version)}`)
  }
  if (typeof input.exportedAt !== 'number') throw invalid('exportedAt debe ser número')

  const { sessions, practiceRounds, rulePresets, preferences } = input
  if (
    !Array.isArray(sessions) ||
    !sessions.every(
      (s) =>
        hasShape(s, { id: 'string', startedAt: 'number', startingBankroll: 'number' }) &&
        isRecord((s as Record<string, unknown>).tableRulesSnapshot),
    )
  ) {
    throw invalid('sessions malformadas')
  }
  if (
    !Array.isArray(practiceRounds) ||
    !practiceRounds.every((r) =>
      hasShape(r, { id: 'string', timestamp: 'number', accuracy: 'number' }),
    )
  ) {
    throw invalid('practiceRounds malformados')
  }
  if (
    !Array.isArray(rulePresets) ||
    !rulePresets.every((p) => hasShape(p, { id: 'string', name: 'string' }))
  ) {
    throw invalid('rulePresets malformados')
  }
  if (!isRecord(preferences)) throw invalid('preferences malformadas')

  const activeDrill = input.activeDrill ?? null
  if (
    activeDrill !== null &&
    !hasShape(activeDrill, { shoeSeed: 'number', position: 'number', deckCount: 'number' })
  ) {
    throw invalid('activeDrill malformado')
  }

  const activeSession = input.activeSession ?? null
  if (
    activeSession !== null &&
    !hasShape(activeSession, { id: 'string', startedAt: 'number', startingBankroll: 'number' })
  ) {
    throw invalid('activeSession malformada')
  }

  const drillResults = input.drillResults ?? []
  if (
    !Array.isArray(drillResults) ||
    !drillResults.every((r) =>
      hasShape(r, { id: 'string', timestamp: 'number', drillType: 'string', questions: 'number' }),
    )
  ) {
    throw invalid('drillResults malformados')
  }

  return {
    version: 1,
    exportedAt: input.exportedAt,
    sessions: sessions as Session[],
    practiceRounds: practiceRounds as PracticeRound[],
    rulePresets: rulePresets as RulePreset[],
    preferences: preferences as unknown as UserPreferences,
    activeDrill: activeDrill as ActiveDrill | null,
    activeSession: activeSession as ActiveSession | null,
    drillResults: drillResults as DrillResult[],
  }
}

export const backupRepository = {
  async export(): Promise<BackupBundle> {
    const db = getDb()
    const [sessions, practiceRounds, rulePresets, preferences, activeDrill, activeSession, drillResults] =
      await Promise.all([
        db.sessions.toArray(),
        db.practiceRounds.toArray(),
        db.rulePresets.toArray(),
        preferencesRepository.get(),
        db.activeDrill.get('current'),
        activeSessionRepository.get(),
        db.drillResults.toArray(),
      ])
    return {
      version: 1,
      exportedAt: Date.now(),
      sessions,
      practiceRounds,
      rulePresets,
      preferences,
      activeDrill: activeDrill ?? null,
      activeSession: activeSession ?? null,
      drillResults,
    }
  },

  async import(input: unknown): Promise<void> {
    const bundle = validateBackupBundle(input)
    const db = getDb()
    await db.transaction(
      'rw',
      [
        db.sessions,
        db.practiceRounds,
        db.rulePresets,
        db.preferences,
        db.activeDrill,
        db.activeSession,
        db.drillResults,
      ],
      async () => {
        await Promise.all([
          db.sessions.clear(),
          db.practiceRounds.clear(),
          db.rulePresets.clear(),
          db.preferences.clear(),
          db.activeDrill.clear(),
          db.activeSession.clear(),
          db.drillResults.clear(),
        ])
        await Promise.all([
          db.sessions.bulkPut([...bundle.sessions]),
          db.practiceRounds.bulkPut([...bundle.practiceRounds]),
          db.rulePresets.bulkPut([...bundle.rulePresets]),
          db.drillResults.bulkPut([...bundle.drillResults]),
          db.preferences.put({ key: 'user', value: bundle.preferences }),
        ])
        if (bundle.activeDrill !== null) {
          await db.activeDrill.put(bundle.activeDrill)
        }
        if (bundle.activeSession !== null) {
          await db.activeSession.put(bundle.activeSession)
        }
      },
    )
  },

  async clearAll(): Promise<void> {
    const db = getDb()
    await db.transaction(
      'rw',
      [
        db.sessions,
        db.practiceRounds,
        db.rulePresets,
        db.preferences,
        db.activeDrill,
        db.activeSession,
        db.drillResults,
      ],
      async () => {
        await Promise.all([
          db.sessions.clear(),
          db.practiceRounds.clear(),
          db.rulePresets.clear(),
          db.preferences.clear(),
          db.activeDrill.clear(),
          db.activeSession.clear(),
          db.drillResults.clear(),
        ])
      },
    )
  },
}
