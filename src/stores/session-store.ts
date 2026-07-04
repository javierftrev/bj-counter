import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { SessionStore } from './types'
import type { Session, ActiveSession } from '../types/session'
import { sessionRepository, activeSessionRepository } from '../db/repositories'

// La sesión activa persiste en cada transición (start/pause/resume): en móvil
// el OS mata la PWA en background sin aviso y un log de horas no puede
// depender de llegar vivo a endSession. Patrón: mutación in-memory inmediata +
// write async, como activeDrill.
function persistActive(active: ActiveSession): void {
  void activeSessionRepository.save(active).catch((err) => {
    console.error('Failed to persist active session:', err)
  })
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  active: null,
  history: [],

  startSession: (input) => {
    const now = Date.now()
    const active: ActiveSession = {
      id: nanoid(),
      startedAt: now,
      endedAt: null,
      endingBankroll: null,
      pausedDuration: 0,
      location: input.location,
      startingBankroll: input.startingBankroll,
      roundsPerHour: input.roundsPerHour,
      tableRulesSnapshot: input.tableRules,
      betRampSnapshot: input.betRamp,
      notes: null,
      isPaused: false,
      pauseStartedAt: null,
    }
    set({ active })
    persistActive(active)
  },

  pauseSession: () => {
    const current = get().active
    if (current === null || current.isPaused) return
    const active: ActiveSession = {
      ...current,
      isPaused: true,
      pauseStartedAt: Date.now(),
    }
    set({ active })
    persistActive(active)
  },

  resumeSession: () => {
    const current = get().active
    if (current === null || !current.isPaused || current.pauseStartedAt === null) return
    const additionalPaused = Date.now() - current.pauseStartedAt
    const active: ActiveSession = {
      ...current,
      isPaused: false,
      pauseStartedAt: null,
      pausedDuration: current.pausedDuration + additionalPaused,
    }
    set({ active })
    persistActive(active)
  },

  endSession: async (input) => {
    const active = get().active
    if (active === null) return

    let pausedDuration = active.pausedDuration
    if (active.isPaused && active.pauseStartedAt !== null) {
      pausedDuration += Date.now() - active.pauseStartedAt
    }

    const customFields =
      input.customFields !== undefined && Object.keys(input.customFields).length > 0
        ? input.customFields
        : undefined

    const finished: Session = {
      id: active.id,
      startedAt: active.startedAt,
      endedAt: Date.now(),
      pausedDuration,
      location: active.location,
      startingBankroll: active.startingBankroll,
      endingBankroll: input.endingBankroll,
      roundsPerHour: active.roundsPerHour,
      tableRulesSnapshot: active.tableRulesSnapshot,
      betRampSnapshot: active.betRampSnapshot,
      notes: input.notes ?? null,
      ...(input.expenses !== undefined && input.expenses > 0
        ? { expenses: input.expenses }
        : {}),
      ...(customFields !== undefined ? { customFields } : {}),
    }
    await sessionRepository.save(finished)
    await activeSessionRepository.clear()
    set((state) => ({
      active: null,
      history: [finished, ...state.history],
    }))
  },

  deleteSession: async (id) => {
    await sessionRepository.delete(id)
    set((state) => ({ history: state.history.filter((s) => s.id !== id) }))
  },

  hydrate: async () => {
    const [active, history] = await Promise.all([
      activeSessionRepository.get(),
      sessionRepository.list(),
    ])
    // Una sesión iniciada mientras la hidratación estaba en vuelo gana sobre
    // el registro de la DB.
    set((state) => ({
      active: state.active ?? active ?? null,
      history,
    }))
  },
}))
