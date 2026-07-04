import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { PracticeStore } from './types'
import type { ActiveDrill, PracticeRound } from '../types/practice'
import { drillTotalCards } from '../types/practice'
import { activeDrillRepository, practiceRoundRepository } from '../db/repositories'
import { createShoe, dealCard } from '../core/deck/shoe'
import { hiLoValue } from '../core/counting/hi-lo'

function computeCorrectRC(seed: number, deckCount: number, position: number): number {
  let shoe = createShoe(deckCount, seed)
  let rc = 0
  for (let i = 0; i < position; i++) {
    const { card, shoe: nextShoe } = dealCard(shoe)
    rc += hiLoValue(card)
    shoe = nextShoe
  }
  return rc
}

export const usePracticeStore = create<PracticeStore>((set, get) => ({
  activeDrill: null,
  history: [],
  hydrated: false,

  startDrill: (input) => {
    const seed = input.seed ?? Math.floor(Math.random() * 0x7fffffff)
    const now = Date.now()
    const drill: ActiveDrill = {
      id: 'current',
      shoeSeed: seed,
      deckCount: input.deckCount,
      speed: input.speed,
      position: 0,
      startedAt: now,
      lastActionAt: now,
    }
    void activeDrillRepository.save(drill).catch((err) => {
      console.error('Failed to save drill:', err)
    })
    set({ activeDrill: drill })
  },

  resumeDrill: () => {
    return get().activeDrill !== null
  },

  abandonDrill: async () => {
    await activeDrillRepository.clear()
    set({ activeDrill: null })
  },

  completeDrill: async (userFinalRC) => {
    const drill = get().activeDrill
    if (drill === null) return

    const correctRC = computeCorrectRC(drill.shoeSeed, drill.deckCount, drill.position)

    const now = Date.now()
    const round: PracticeRound = {
      id: nanoid(),
      timestamp: now,
      deckCount: drill.deckCount,
      speed: drill.speed,
      cardsShown: drill.position,
      finalRcCorrect: correctRC,
      finalRcUser: userFinalRC,
      durationMs: now - drill.startedAt,
      accuracy: userFinalRC === correctRC ? 1 : 0,
    }
    await practiceRoundRepository.save(round)
    await activeDrillRepository.clear()

    set((state) => ({
      activeDrill: null,
      history: [round, ...state.history],
    }))
  },

  tick: () => {
    set((state) => {
      if (state.activeDrill === null) return state
      // Clamp al cut card: nunca reparte más allá del 75% del shoe (además de
      // que dealCard lanzaría con el shoe vacío). El Runner auto-termina al
      // llegar; esto es el cinturón contra ticks de interval en carrera.
      if (state.activeDrill.position >= drillTotalCards(state.activeDrill.deckCount)) {
        return state
      }
      const updated: ActiveDrill = {
        ...state.activeDrill,
        position: state.activeDrill.position + 1,
        lastActionAt: Date.now(),
      }
      void activeDrillRepository.save(updated).catch((err) => {
        console.error('Failed to persist drill tick:', err)
      })
      return { activeDrill: updated }
    })
  },

  hydrate: async () => {
    const [activeDrill, history] = await Promise.all([
      activeDrillRepository.get(),
      practiceRoundRepository.list(),
    ])
    // Un drill iniciado mientras la hidratación estaba en vuelo gana sobre el
    // registro de la DB (que en ese caso ya está stale).
    set((state) => ({
      activeDrill: state.activeDrill ?? activeDrill ?? null,
      history,
      hydrated: true,
    }))
  },
}))
