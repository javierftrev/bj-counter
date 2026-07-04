import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BetRampStore } from './types'
import type { BetRampInput } from '../core/ramp/bet-ramp'
import {
  deriveSuggestedSpread,
  predefinedSpreads,
  type SpreadDefinition,
} from '../core/ramp/bet-spread'
import type { RulePreset } from '../types/preset'

const DEFAULT_INPUT: BetRampInput = {
  bankroll: 10_000,
  unit: 25,
  maxRatio: 8,
  wongOutTC: null,
}

export const SUGGESTED_SPREAD_ID = 'suggested'

/**
 * Todos los spreads disponibles: el sugerido (derivado de los settings
 * actuales), los predefinidos (escalados a la unidad actual) y los custom
 * del usuario. El sugerido va primero — es el fallback universal.
 */
export function availableSpreads(
  input: BetRampInput,
  customSpreads: readonly SpreadDefinition[],
): readonly SpreadDefinition[] {
  return [deriveSuggestedSpread(input), ...predefinedSpreads(input.unit), ...customSpreads]
}

export function resolveActiveSpread(
  input: BetRampInput,
  customSpreads: readonly SpreadDefinition[],
  activeSpreadId: string,
): SpreadDefinition {
  const all = availableSpreads(input, customSpreads)
  return all.find((s) => s.id === activeSpreadId) ?? deriveSuggestedSpread(input)
}

export const useBetRampStore = create<BetRampStore>()(
  persist(
    (set) => ({
      input: DEFAULT_INPUT,
      customSpreads: [],
      activeSpreadId: SUGGESTED_SPREAD_ID,

      updateInput: (patch) => {
        set((state) => ({ input: { ...state.input, ...patch } }))
      },

      loadFromPreset: (preset: RulePreset) => {
        set({
          input: {
            bankroll: preset.bankroll ?? DEFAULT_INPUT.bankroll,
            unit: preset.unit ?? DEFAULT_INPUT.unit,
            maxRatio: preset.maxRatio ?? DEFAULT_INPUT.maxRatio,
            wongOutTC: preset.wongOutTC,
          },
        })
      },

      setActiveSpread: (id) => {
        set({ activeSpreadId: id })
      },

      saveCustomSpread: (spread) => {
        set((state) => {
          const exists = state.customSpreads.some((s) => s.id === spread.id)
          return {
            customSpreads: exists
              ? state.customSpreads.map((s) => (s.id === spread.id ? spread : s))
              : [...state.customSpreads, spread],
          }
        })
      },

      deleteCustomSpread: (id) => {
        set((state) => ({
          customSpreads: state.customSpreads.filter((s) => s.id !== id),
          // Si el activo era el borrado, regresar al sugerido.
          activeSpreadId: state.activeSpreadId === id ? SUGGESTED_SPREAD_ID : state.activeSpreadId,
        }))
      },
    }),
    {
      name: 'bj-counter-bet-ramp',
      partialize: (state) => ({
        input: state.input,
        customSpreads: state.customSpreads,
        activeSpreadId: state.activeSpreadId,
      }),
    },
  ),
)
