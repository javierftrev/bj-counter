import 'fake-indexeddb/auto'
import { describe, it, expect, afterEach } from 'vitest'
import { getDb, resetDb } from './db'
import {
  sessionRepository,
  practiceRoundRepository,
  rulePresetRepository,
  preferencesRepository,
  activeDrillRepository,
  backupRepository,
  type BackupBundle,
} from './repositories'
import { defaultRules } from '../core/edge/house-edge'
import { DEFAULT_PREFERENCES } from '../types/preferences'
import type { Session } from '../types/session'
import type { PracticeRound, ActiveDrill } from '../types/practice'
import type { RulePreset } from '../types/preset'

function makeSession(id: string, startedAt: number): Session {
  return {
    id,
    startedAt,
    endedAt: startedAt + 3_600_000,
    pausedDuration: 0,
    location: 'Test Casino',
    startingBankroll: 1000,
    endingBankroll: 1100,
    roundsPerHour: 100,
    tableRulesSnapshot: defaultRules(),
    betRampSnapshot: null,
    notes: null,
  }
}

function makePracticeRound(id: string, timestamp: number): PracticeRound {
  return {
    id,
    timestamp,
    deckCount: 6,
    speed: 'medium',
    cardsShown: 200,
    finalRcCorrect: 5,
    finalRcUser: 5,
    durationMs: 60_000,
    accuracy: 1.0,
  }
}

function makePreset(id: string, name: string): RulePreset {
  return {
    id,
    name,
    tableRules: defaultRules(),
    bankroll: 10_000,
    unit: 25,
    maxRatio: 8,
    wongOutTC: 1,
    createdAt: Date.now(),
  }
}

function makeDrill(): ActiveDrill {
  return {
    id: 'current',
    shoeSeed: 12345,
    deckCount: 6,
    speed: 'fast',
    position: 50,
    startedAt: Date.now() - 60_000,
    lastActionAt: Date.now() - 5000,
  }
}

async function clearDb() {
  const db = getDb()
  await db.delete()
  resetDb()
}

describe('sessionRepository', () => {
  afterEach(clearDb)

  it('saves and retrieves a session', async () => {
    const session = makeSession('s1', Date.now())
    await sessionRepository.save(session)
    const fetched = await sessionRepository.get('s1')
    expect(fetched).toEqual(session)
  })

  it('lists sessions ordered by startedAt descending', async () => {
    await sessionRepository.save(makeSession('a', 1000))
    await sessionRepository.save(makeSession('b', 3000))
    await sessionRepository.save(makeSession('c', 2000))
    const list = await sessionRepository.list()
    expect(list.map((s) => s.id)).toEqual(['b', 'c', 'a'])
  })

  it('deletes a session by id', async () => {
    await sessionRepository.save(makeSession('s1', Date.now()))
    await sessionRepository.delete('s1')
    expect(await sessionRepository.get('s1')).toBeUndefined()
  })

  it('upserts on save (put semantics)', async () => {
    const original = makeSession('s1', 1000)
    await sessionRepository.save(original)
    await sessionRepository.save({ ...original, endingBankroll: 5000 })
    const fetched = await sessionRepository.get('s1')
    expect(fetched?.endingBankroll).toBe(5000)
  })
})

describe('practiceRoundRepository', () => {
  afterEach(clearDb)

  it('saves and lists rounds ordered by timestamp descending', async () => {
    await practiceRoundRepository.save(makePracticeRound('r1', 1000))
    await practiceRoundRepository.save(makePracticeRound('r2', 2000))
    const list = await practiceRoundRepository.list()
    expect(list.map((r) => r.id)).toEqual(['r2', 'r1'])
  })

  it('clearAll removes all rounds', async () => {
    await practiceRoundRepository.save(makePracticeRound('r1', 1000))
    await practiceRoundRepository.save(makePracticeRound('r2', 2000))
    await practiceRoundRepository.clearAll()
    expect((await practiceRoundRepository.list()).length).toBe(0)
  })
})

describe('rulePresetRepository', () => {
  afterEach(clearDb)

  it('saves and retrieves a preset', async () => {
    const preset = makePreset('p1', 'Vegas Strip')
    await rulePresetRepository.save(preset)
    expect(await rulePresetRepository.get('p1')).toEqual(preset)
  })

  it('lists presets ordered by name ascending', async () => {
    await rulePresetRepository.save(makePreset('p1', 'Wynn'))
    await rulePresetRepository.save(makePreset('p2', 'Aria'))
    await rulePresetRepository.save(makePreset('p3', 'Bellagio'))
    const list = await rulePresetRepository.list()
    expect(list.map((p) => p.name)).toEqual(['Aria', 'Bellagio', 'Wynn'])
  })

  it('deletes by id', async () => {
    await rulePresetRepository.save(makePreset('p1', 'X'))
    await rulePresetRepository.delete('p1')
    expect(await rulePresetRepository.get('p1')).toBeUndefined()
  })
})

describe('preferencesRepository', () => {
  afterEach(clearDb)

  it('returns DEFAULT_PREFERENCES when none stored', async () => {
    const prefs = await preferencesRepository.get()
    expect(prefs).toEqual(DEFAULT_PREFERENCES)
  })

  it('saves and retrieves preferences', async () => {
    const custom = { ...DEFAULT_PREFERENCES, theme: 'light' as const, hapticEnabled: false }
    await preferencesRepository.save(custom)
    expect(await preferencesRepository.get()).toEqual(custom)
  })
})

describe('activeDrillRepository', () => {
  afterEach(clearDb)

  it('returns undefined when no drill active', async () => {
    expect(await activeDrillRepository.get()).toBeUndefined()
  })

  it('saves and retrieves a drill', async () => {
    const drill = makeDrill()
    await activeDrillRepository.save(drill)
    expect(await activeDrillRepository.get()).toEqual(drill)
  })

  it('clear removes active drill', async () => {
    await activeDrillRepository.save(makeDrill())
    await activeDrillRepository.clear()
    expect(await activeDrillRepository.get()).toBeUndefined()
  })
})

describe('backupRepository', () => {
  afterEach(clearDb)

  it('exports all data into a versioned bundle', async () => {
    await sessionRepository.save(makeSession('s1', 1000))
    await rulePresetRepository.save(makePreset('p1', 'Test'))

    const bundle = await backupRepository.export()
    expect(bundle.version).toBe(1)
    expect(bundle.exportedAt).toBeGreaterThan(0)
    expect(bundle.sessions.length).toBe(1)
    expect(bundle.rulePresets.length).toBe(1)
    expect(bundle.preferences).toEqual(DEFAULT_PREFERENCES)
    expect(bundle.activeDrill).toBeNull()
  })

  it('imports a bundle, replacing all data', async () => {
    await sessionRepository.save(makeSession('original', 1000))

    const bundle: BackupBundle = {
      version: 1,
      exportedAt: Date.now(),
      sessions: [makeSession('imported', 5000)],
      practiceRounds: [],
      rulePresets: [],
      preferences: { ...DEFAULT_PREFERENCES, theme: 'light' as const },
      activeDrill: null,
      activeSession: null,
      drillResults: [],
    }

    await backupRepository.import(bundle)
    const sessions = await sessionRepository.list()
    expect(sessions.length).toBe(1)
    expect(sessions[0]?.id).toBe('imported')
    expect((await preferencesRepository.get()).theme).toBe('light')
  })

  it('rejects bundles with unsupported version', async () => {
    await expect(backupRepository.import({ version: 2 })).rejects.toThrow(/Unsupported/)
  })

  it('accepts legacy bundles without the activeSession field', async () => {
    const legacy = {
      version: 1,
      exportedAt: Date.now(),
      sessions: [makeSession('legacy', 1000)],
      practiceRounds: [],
      rulePresets: [],
      preferences: DEFAULT_PREFERENCES,
      activeDrill: null,
    }
    await backupRepository.import(legacy)
    expect((await sessionRepository.list())[0]?.id).toBe('legacy')
  })

  it('rejects malformed bundles WITHOUT touching existing data', async () => {
    await sessionRepository.save(makeSession('keep-me', 1000))

    const corrupt = [
      'not an object',
      { version: 1 },
      { version: 1, exportedAt: Date.now(), sessions: 'nope', practiceRounds: [], rulePresets: [], preferences: {} },
      {
        version: 1,
        exportedAt: Date.now(),
        sessions: [{ id: 123, startedAt: 'yesterday' }],
        practiceRounds: [],
        rulePresets: [],
        preferences: {},
      },
      {
        version: 1,
        exportedAt: Date.now(),
        sessions: [],
        practiceRounds: [{ id: 'r1', timestamp: 'now', accuracy: 'high' }],
        rulePresets: [],
        preferences: {},
      },
      {
        version: 1,
        exportedAt: Date.now(),
        sessions: [],
        practiceRounds: [],
        rulePresets: [],
        preferences: null,
      },
      {
        version: 1,
        exportedAt: Date.now(),
        sessions: [],
        practiceRounds: [],
        rulePresets: [],
        preferences: {},
        activeDrill: { id: 'current', shoeSeed: 'abc' },
      },
    ]

    for (const bundle of corrupt) {
      await expect(backupRepository.import(bundle)).rejects.toThrow(/inválido|Unsupported/)
    }

    // Nada de lo anterior debe haber tocado la DB existente.
    const sessions = await sessionRepository.list()
    expect(sessions.length).toBe(1)
    expect(sessions[0]?.id).toBe('keep-me')
  })

  it('round-trips the active session through export/import', async () => {
    const active = {
      ...makeSession('as1', 2000),
      endedAt: null,
      endingBankroll: null,
      isPaused: false,
      pauseStartedAt: null,
    }
    const bundle: BackupBundle = {
      version: 1,
      exportedAt: Date.now(),
      sessions: [],
      practiceRounds: [],
      rulePresets: [],
      preferences: DEFAULT_PREFERENCES,
      activeDrill: null,
      activeSession: active,
      drillResults: [
        {
          id: 'dr1',
          timestamp: 3000,
          drillType: 'deviations',
          questions: 12,
          correct: 10,
          misses: [],
        },
      ],
    }
    await backupRepository.import(bundle)
    const exported = await backupRepository.export()
    expect(exported.activeSession?.id).toBe('as1')
    expect(exported.drillResults[0]?.id).toBe('dr1')
  })

  it('clearAll wipes all tables', async () => {
    await sessionRepository.save(makeSession('s1', 1000))
    await preferencesRepository.save({ ...DEFAULT_PREFERENCES, theme: 'light' })
    await backupRepository.clearAll()
    expect((await sessionRepository.list()).length).toBe(0)
    expect(await preferencesRepository.get()).toEqual(DEFAULT_PREFERENCES)
  })
})
