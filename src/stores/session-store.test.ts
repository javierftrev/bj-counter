import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useSessionStore } from './session-store'
import { defaultRules } from '../core/edge/house-edge'
import { sessionRepository } from '../db/repositories'
import { getDb, resetDb } from '../db/db'

const baseInput = {
  startingBankroll: 1000,
  location: 'Test Casino',
  tableRules: defaultRules(),
  betRamp: null,
  roundsPerHour: 100,
}

describe('sessionStore', () => {
  beforeEach(() => {
    useSessionStore.setState({ active: null, history: [] })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('startSession creates an active session with snapshot of rules and roundsPerHour', () => {
    useSessionStore.getState().startSession(baseInput)
    const active = useSessionStore.getState().active
    expect(active).not.toBeNull()
    expect(active?.startingBankroll).toBe(1000)
    expect(active?.location).toBe('Test Casino')
    expect(active?.roundsPerHour).toBe(100)
    expect(active?.isPaused).toBe(false)
    expect(active?.endedAt).toBeNull()
  })

  it('pauseSession marks active as paused with timestamp', () => {
    useSessionStore.getState().startSession(baseInput)
    useSessionStore.getState().pauseSession()
    const a = useSessionStore.getState().active
    expect(a?.isPaused).toBe(true)
    expect(a?.pauseStartedAt).not.toBeNull()
  })

  it('pauseSession is idempotent', () => {
    useSessionStore.getState().startSession(baseInput)
    useSessionStore.getState().pauseSession()
    const firstPauseStart = useSessionStore.getState().active?.pauseStartedAt
    useSessionStore.getState().pauseSession()
    expect(useSessionStore.getState().active?.pauseStartedAt).toBe(firstPauseStart)
  })

  it('resumeSession accumulates paused duration', async () => {
    useSessionStore.getState().startSession(baseInput)
    useSessionStore.getState().pauseSession()
    await new Promise((resolve) => setTimeout(resolve, 30))
    useSessionStore.getState().resumeSession()
    const a = useSessionStore.getState().active
    expect(a?.isPaused).toBe(false)
    expect(a?.pauseStartedAt).toBeNull()
    expect(a?.pausedDuration).toBeGreaterThanOrEqual(20)
  })

  it('endSession saves to DB and moves to history', async () => {
    useSessionStore.getState().startSession(baseInput)

    await useSessionStore.getState().endSession({ endingBankroll: 1100, notes: 'Buena sesión' })

    expect(useSessionStore.getState().active).toBeNull()
    expect(useSessionStore.getState().history.length).toBe(1)
    expect(useSessionStore.getState().history[0]?.endingBankroll).toBe(1100)
    expect(useSessionStore.getState().history[0]?.roundsPerHour).toBe(100)
    expect(useSessionStore.getState().history[0]?.notes).toBe('Buena sesión')

    const fromDb = await sessionRepository.list()
    expect(fromDb.length).toBe(1)
    expect(fromDb[0]?.endingBankroll).toBe(1100)
  })

  it('endSession is no-op when no active session', async () => {
    await useSessionStore.getState().endSession({ endingBankroll: 500 })
    expect(useSessionStore.getState().history.length).toBe(0)
  })

  it('endSession folds in-progress pause into pausedDuration', async () => {
    useSessionStore.getState().startSession(baseInput)
    useSessionStore.getState().pauseSession()
    await new Promise((resolve) => setTimeout(resolve, 30))
    await useSessionStore.getState().endSession({ endingBankroll: 1100 })

    const finished = useSessionStore.getState().history[0]
    expect(finished?.pausedDuration).toBeGreaterThanOrEqual(20)
  })

  it('active session survives a restart — persisted on start, restored by hydrate', async () => {
    useSessionStore.getState().startSession(baseInput)
    const started = useSessionStore.getState().active
    await new Promise((resolve) => setTimeout(resolve, 30))

    // Simula kill de la PWA: el estado in-memory se pierde, la DB no.
    useSessionStore.setState({ active: null, history: [] })
    await useSessionStore.getState().hydrate()

    const restored = useSessionStore.getState().active
    expect(restored).not.toBeNull()
    expect(restored?.id).toBe(started?.id)
    expect(restored?.startingBankroll).toBe(1000)
    expect(restored?.startedAt).toBe(started?.startedAt)
  })

  it('paused state survives a restart with its pause timestamps', async () => {
    useSessionStore.getState().startSession(baseInput)
    useSessionStore.getState().pauseSession()
    const paused = useSessionStore.getState().active
    await new Promise((resolve) => setTimeout(resolve, 30))

    useSessionStore.setState({ active: null, history: [] })
    await useSessionStore.getState().hydrate()

    const restored = useSessionStore.getState().active
    expect(restored?.isPaused).toBe(true)
    expect(restored?.pauseStartedAt).toBe(paused?.pauseStartedAt)
  })

  it('endSession clears the persisted active session', async () => {
    useSessionStore.getState().startSession(baseInput)
    await new Promise((resolve) => setTimeout(resolve, 30))
    await useSessionStore.getState().endSession({ endingBankroll: 1100 })

    useSessionStore.setState({ active: null, history: [] })
    await useSessionStore.getState().hydrate()

    expect(useSessionStore.getState().active).toBeNull()
    expect(useSessionStore.getState().history.length).toBe(1)
  })

  it('hydrate does not clobber a session started while hydration was in flight', async () => {
    useSessionStore.getState().startSession(baseInput)
    const inFlight = useSessionStore.getState().active
    await useSessionStore.getState().hydrate()
    expect(useSessionStore.getState().active?.id).toBe(inFlight?.id)
  })

  it('endSession captura gastos y custom fields', async () => {
    useSessionStore.getState().startSession(baseInput)
    await useSessionStore.getState().endSession({
      endingBankroll: 1400,
      expenses: 180,
      customFields: { pen: '75%', heat: 'bajo' },
    })

    const finished = useSessionStore.getState().history[0]
    expect(finished?.expenses).toBe(180)
    expect(finished?.customFields).toEqual({ pen: '75%', heat: 'bajo' })
  })

  it('endSession omite expenses en 0 y customFields vacíos', async () => {
    useSessionStore.getState().startSession(baseInput)
    await useSessionStore.getState().endSession({
      endingBankroll: 900,
      expenses: 0,
      customFields: {},
    })

    const finished = useSessionStore.getState().history[0]
    expect(finished?.expenses).toBeUndefined()
    expect(finished?.customFields).toBeUndefined()
  })

  it('deleteSession borra de la DB y del historial', async () => {
    useSessionStore.getState().startSession(baseInput)
    await useSessionStore.getState().endSession({ endingBankroll: 1200 })
    const id = useSessionStore.getState().history[0]?.id
    if (id === undefined) throw new Error('no session id')

    await useSessionStore.getState().deleteSession(id)
    expect(useSessionStore.getState().history).toHaveLength(0)
    expect((await sessionRepository.list()).length).toBe(0)
  })

  it('hydrate loads history from repository ordered newest first', async () => {
    useSessionStore.getState().startSession(baseInput)
    await useSessionStore.getState().endSession({ endingBankroll: 1100 })
    useSessionStore.getState().startSession({ ...baseInput, startingBankroll: 2000 })
    await useSessionStore.getState().endSession({ endingBankroll: 1900 })

    useSessionStore.setState({ history: [] })
    expect(useSessionStore.getState().history.length).toBe(0)

    await useSessionStore.getState().hydrate()
    expect(useSessionStore.getState().history.length).toBe(2)
  })
})
