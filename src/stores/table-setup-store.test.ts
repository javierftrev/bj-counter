import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useTableSetupStore } from './table-setup-store'
import { defaultRules } from '../core/edge/house-edge'
import { getDb, resetDb } from '../db/db'

describe('tableSetupStore', () => {
  beforeEach(() => {
    useTableSetupStore.setState({
      currentRules: defaultRules(),
      presets: [],
      currentPresetId: null,
    })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('initial state has defaultRules and no presets', () => {
    const s = useTableSetupStore.getState()
    expect(s.currentRules).toEqual(defaultRules())
    expect(s.presets).toEqual([])
    expect(s.currentPresetId).toBeNull()
  })

  it('updateRules merges patch and clears currentPresetId', () => {
    useTableSetupStore.setState({ currentPresetId: 'some-id' })
    useTableSetupStore.getState().updateRules({ dealerSoft17: 'hit' })
    const s = useTableSetupStore.getState()
    expect(s.currentRules.dealerSoft17).toBe('hit')
    expect(s.currentRules.decks).toBe(6)
    expect(s.currentPresetId).toBeNull()
  })

  it('savePreset persists and adds to presets list', async () => {
    const preset = await useTableSetupStore.getState().savePreset('Vegas Strip')
    expect(preset.name).toBe('Vegas Strip')
    expect(preset.tableRules).toEqual(useTableSetupStore.getState().currentRules)

    const presets = useTableSetupStore.getState().presets
    expect(presets.length).toBe(1)
    expect(presets[0]?.id).toBe(preset.id)
    expect(useTableSetupStore.getState().currentPresetId).toBe(preset.id)
  })

  it('loadPreset restores rules from a saved preset', async () => {
    useTableSetupStore.getState().updateRules({ dealerSoft17: 'hit', blackjackPayout: '6:5' })
    const preset = await useTableSetupStore.getState().savePreset('H17 6:5')

    useTableSetupStore.getState().updateRules({ dealerSoft17: 'stand', blackjackPayout: '3:2' })
    expect(useTableSetupStore.getState().currentRules.dealerSoft17).toBe('stand')

    useTableSetupStore.getState().loadPreset(preset.id)
    const s = useTableSetupStore.getState()
    expect(s.currentRules.dealerSoft17).toBe('hit')
    expect(s.currentRules.blackjackPayout).toBe('6:5')
    expect(s.currentPresetId).toBe(preset.id)
  })

  it('loadPreset is a no-op for unknown id', () => {
    useTableSetupStore.getState().loadPreset('nonexistent')
    expect(useTableSetupStore.getState().currentPresetId).toBeNull()
  })

  it('deletePreset removes from list and clears currentPresetId if matching', async () => {
    const preset = await useTableSetupStore.getState().savePreset('Temporal')
    expect(useTableSetupStore.getState().presets.length).toBe(1)

    await useTableSetupStore.getState().deletePreset(preset.id)
    expect(useTableSetupStore.getState().presets.length).toBe(0)
    expect(useTableSetupStore.getState().currentPresetId).toBeNull()
  })

  it('hydrate loads presets from the repository', async () => {
    await useTableSetupStore.getState().savePreset('A')
    await useTableSetupStore.getState().savePreset('B')

    useTableSetupStore.setState({ presets: [] })
    expect(useTableSetupStore.getState().presets.length).toBe(0)

    await useTableSetupStore.getState().hydrate()
    expect(useTableSetupStore.getState().presets.length).toBe(2)
  })
})
