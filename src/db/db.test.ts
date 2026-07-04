import 'fake-indexeddb/auto'
import { describe, it, expect, afterEach } from 'vitest'
import { getDb, resetDb, AppDatabase } from './db'

describe('AppDatabase', () => {
  afterEach(async () => {
    const db = getDb()
    await db.delete()
    resetDb()
  })

  it('opens and creates schema version 3', async () => {
    const db = getDb()
    expect(db).toBeInstanceOf(AppDatabase)
    await db.open()
    expect(db.verno).toBe(3)
  })

  it('has all 7 expected tables', async () => {
    const db = getDb()
    await db.open()
    const names = db.tables.map((t) => t.name).sort()
    expect(names).toEqual([
      'activeDrill',
      'activeSession',
      'drillResults',
      'practiceRounds',
      'preferences',
      'rulePresets',
      'sessions',
    ])
  })

  it('returns the same instance on repeated getDb() calls', () => {
    const a = getDb()
    const b = getDb()
    expect(a).toBe(b)
  })

  it('returns a new instance after resetDb()', () => {
    const a = getDb()
    resetDb()
    const b = getDb()
    expect(a).not.toBe(b)
  })
})
