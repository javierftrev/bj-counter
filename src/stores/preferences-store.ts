import { create } from 'zustand'
import { DEFAULT_PREFERENCES } from '../types/preferences'
import { preferencesRepository } from '../db/repositories'
import type { PreferencesStore } from './types'

export const usePreferencesStore = create<PreferencesStore>((set) => ({
  preferences: DEFAULT_PREFERENCES,

  update: (patch) => {
    set((state) => {
      const next = { ...state.preferences, ...patch }
      void preferencesRepository.save(next).catch((err) => {
        console.error('Failed to save preferences:', err)
      })
      return { preferences: next }
    })
  },

  hydrate: async () => {
    const prefs = await preferencesRepository.get()
    set({ preferences: prefs })
  },
}))
