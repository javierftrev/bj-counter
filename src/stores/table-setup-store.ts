import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { TableSetupStore } from './types'
import type { RulePreset } from '../types/preset'
import { defaultRules } from '../core/edge/house-edge'
import { rulePresetRepository } from '../db/repositories'

export const useTableSetupStore = create<TableSetupStore>((set, get) => ({
  currentRules: defaultRules(),
  presets: [],
  currentPresetId: null,

  updateRules: (patch) => {
    set((state) => ({
      currentRules: { ...state.currentRules, ...patch },
      currentPresetId: null,
    }))
  },

  loadPreset: (id) => {
    const preset = get().presets.find((p) => p.id === id)
    if (preset !== undefined) {
      set({ currentRules: preset.tableRules, currentPresetId: id })
    }
  },

  savePreset: async (name, ramp) => {
    const preset: RulePreset = {
      id: nanoid(),
      name,
      tableRules: get().currentRules,
      bankroll: ramp?.bankroll ?? null,
      unit: ramp?.unit ?? null,
      maxRatio: ramp?.maxRatio ?? null,
      wongOutTC: ramp?.wongOutTC ?? null,
      createdAt: Date.now(),
    }
    await rulePresetRepository.save(preset)
    set((state) => ({
      presets: [...state.presets, preset],
      currentPresetId: preset.id,
    }))
    return preset
  },

  deletePreset: async (id) => {
    await rulePresetRepository.delete(id)
    set((state) => ({
      presets: state.presets.filter((p) => p.id !== id),
      currentPresetId: state.currentPresetId === id ? null : state.currentPresetId,
    }))
  },

  hydrate: async () => {
    const presets = await rulePresetRepository.list()
    set({ presets })
  },
}))
