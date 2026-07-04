import { create } from 'zustand'
import type { TrainingStore } from './types'
import { drillResultRepository } from '../db/repositories'

export const useTrainingStore = create<TrainingStore>((set) => ({
  results: [],
  hydrated: false,

  recordResult: (result) => {
    set((state) => ({ results: [result, ...state.results] }))
    void drillResultRepository.save(result).catch((err) => {
      console.error('Failed to persist drill result:', err)
    })
  },

  hydrate: async () => {
    const results = await drillResultRepository.list()
    set({ results, hydrated: true })
  },
}))
