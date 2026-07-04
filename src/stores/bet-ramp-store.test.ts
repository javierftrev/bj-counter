import { describe, it, expect, beforeEach } from 'vitest'
import {
  useBetRampStore,
  availableSpreads,
  resolveActiveSpread,
  SUGGESTED_SPREAD_ID,
} from './bet-ramp-store'
import { defaultRules } from '../core/edge/house-edge'
import type { RulePreset } from '../types/preset'
import type { SpreadDefinition } from '../core/ramp/bet-spread'

const INITIAL_INPUT = {
  bankroll: 10_000,
  unit: 25,
  maxRatio: 8,
  wongOutTC: null,
}

const customSpread: SpreadDefinition = {
  id: 'custom-1',
  name: 'Mi spread',
  bets: [0, 0, 25, 25, 50, 100, 150, 200, 250, 300],
}

describe('betRampStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useBetRampStore.setState({
      input: INITIAL_INPUT,
      customSpreads: [],
      activeSpreadId: SUGGESTED_SPREAD_ID,
    })
  })

  it('initial input has reasonable defaults', () => {
    const { input } = useBetRampStore.getState()
    expect(input.bankroll).toBe(10_000)
    expect(input.unit).toBe(25)
    expect(input.maxRatio).toBe(8)
    expect(input.wongOutTC).toBeNull()
  })

  it('updateInput merges patch', () => {
    useBetRampStore.getState().updateInput({ bankroll: 5000, maxRatio: 4 })
    const { input } = useBetRampStore.getState()
    expect(input.bankroll).toBe(5000)
    expect(input.maxRatio).toBe(4)
    expect(input.unit).toBe(25)
  })

  it('updateInput can set wongOutTC to a number', () => {
    useBetRampStore.getState().updateInput({ wongOutTC: 1 })
    expect(useBetRampStore.getState().input.wongOutTC).toBe(1)
  })

  it('loadFromPreset overwrites input from a preset', () => {
    const preset: RulePreset = {
      id: 'p1',
      name: 'Test',
      tableRules: defaultRules(),
      bankroll: 50_000,
      unit: 100,
      maxRatio: 12,
      wongOutTC: 2,
      createdAt: Date.now(),
    }
    useBetRampStore.getState().loadFromPreset(preset)
    const { input } = useBetRampStore.getState()
    expect(input.bankroll).toBe(50_000)
    expect(input.unit).toBe(100)
    expect(input.maxRatio).toBe(12)
    expect(input.wongOutTC).toBe(2)
  })

  it('loadFromPreset falls back to defaults when preset fields are null', () => {
    const preset: RulePreset = {
      id: 'p1',
      name: 'Just Rules',
      tableRules: defaultRules(),
      bankroll: null,
      unit: null,
      maxRatio: null,
      wongOutTC: null,
      createdAt: Date.now(),
    }
    useBetRampStore.getState().loadFromPreset(preset)
    const { input } = useBetRampStore.getState()
    expect(input.bankroll).toBe(10_000)
    expect(input.unit).toBe(25)
    expect(input.maxRatio).toBe(8)
  })
})

describe('betRampStore — spreads', () => {
  beforeEach(() => {
    localStorage.clear()
    useBetRampStore.setState({
      input: INITIAL_INPUT,
      customSpreads: [],
      activeSpreadId: SUGGESTED_SPREAD_ID,
    })
  })

  it('availableSpreads incluye sugerido + predefinidos + custom, sugerido primero', () => {
    const all = availableSpreads(INITIAL_INPUT, [customSpread])
    expect(all[0]?.id).toBe(SUGGESTED_SPREAD_ID)
    expect(all.some((s) => s.id === 'preset-1-8')).toBe(true)
    expect(all.some((s) => s.id === 'custom-1')).toBe(true)
  })

  it('el spread activo default es el sugerido', () => {
    const { input, customSpreads, activeSpreadId } = useBetRampStore.getState()
    const active = resolveActiveSpread(input, customSpreads, activeSpreadId)
    expect(active.id).toBe(SUGGESTED_SPREAD_ID)
  })

  it('setActiveSpread cambia el activo y resolveActiveSpread lo encuentra', () => {
    useBetRampStore.getState().setActiveSpread('preset-1-12')
    const { input, customSpreads, activeSpreadId } = useBetRampStore.getState()
    expect(resolveActiveSpread(input, customSpreads, activeSpreadId).id).toBe('preset-1-12')
  })

  it('un id inexistente resuelve al sugerido en vez de romper', () => {
    const active = resolveActiveSpread(INITIAL_INPUT, [], 'no-existe')
    expect(active.id).toBe(SUGGESTED_SPREAD_ID)
  })

  it('saveCustomSpread agrega y luego actualiza por id (upsert)', () => {
    useBetRampStore.getState().saveCustomSpread(customSpread)
    expect(useBetRampStore.getState().customSpreads).toHaveLength(1)

    const edited = { ...customSpread, name: 'Editado' }
    useBetRampStore.getState().saveCustomSpread(edited)
    const spreads = useBetRampStore.getState().customSpreads
    expect(spreads).toHaveLength(1)
    expect(spreads[0]?.name).toBe('Editado')
  })

  it('deleteCustomSpread del activo regresa el activo al sugerido', () => {
    useBetRampStore.getState().saveCustomSpread(customSpread)
    useBetRampStore.getState().setActiveSpread('custom-1')
    useBetRampStore.getState().deleteCustomSpread('custom-1')

    const state = useBetRampStore.getState()
    expect(state.customSpreads).toHaveLength(0)
    expect(state.activeSpreadId).toBe(SUGGESTED_SPREAD_ID)
  })

  it('deleteCustomSpread de otro spread no toca el activo', () => {
    useBetRampStore.getState().saveCustomSpread(customSpread)
    useBetRampStore.getState().setActiveSpread('preset-1-8')
    useBetRampStore.getState().deleteCustomSpread('custom-1')
    expect(useBetRampStore.getState().activeSpreadId).toBe('preset-1-8')
  })
})
