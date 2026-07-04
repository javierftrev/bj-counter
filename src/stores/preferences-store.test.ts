import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { usePreferencesStore } from './preferences-store'
import { DEFAULT_PREFERENCES } from '../types/preferences'
import { preferencesRepository } from '../db/repositories'
import { getDb, resetDb } from '../db/db'

describe('preferencesStore', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ preferences: DEFAULT_PREFERENCES })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('initial preferences are DEFAULT_PREFERENCES', () => {
    expect(usePreferencesStore.getState().preferences).toEqual(DEFAULT_PREFERENCES)
  })

  it('update merges patch into current preferences', () => {
    usePreferencesStore.getState().update({ theme: 'light' })
    const prefs = usePreferencesStore.getState().preferences
    expect(prefs.theme).toBe('light')
    expect(prefs.language).toBe(DEFAULT_PREFERENCES.language)
  })

  it('update persists changes to IndexedDB', async () => {
    usePreferencesStore.getState().update({ hapticEnabled: false })
    // give it a tick to flush
    await new Promise((resolve) => setTimeout(resolve, 50))
    const fromDb = await preferencesRepository.get()
    expect(fromDb.hapticEnabled).toBe(false)
  })

  it('hydrate loads from repository', async () => {
    await preferencesRepository.save({ ...DEFAULT_PREFERENCES, theme: 'light', defaultDeckCount: 8 })
    await usePreferencesStore.getState().hydrate()
    const prefs = usePreferencesStore.getState().preferences
    expect(prefs.theme).toBe('light')
    expect(prefs.defaultDeckCount).toBe(8)
  })

  it('hydrate falls back to DEFAULT_PREFERENCES when DB is empty', async () => {
    await usePreferencesStore.getState().hydrate()
    expect(usePreferencesStore.getState().preferences).toEqual(DEFAULT_PREFERENCES)
  })
})
