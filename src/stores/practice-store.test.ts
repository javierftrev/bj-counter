import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { usePracticeStore } from './practice-store'
import { practiceRoundRepository, activeDrillRepository } from '../db/repositories'
import { getDb, resetDb } from '../db/db'
import { createShoe, dealCard } from '../core/deck/shoe'
import { hiLoValue } from '../core/counting/hi-lo'

function expectedRcAfterFirstNCards(seed: number, deckCount: number, n: number): number {
  let shoe = createShoe(deckCount, seed)
  let rc = 0
  for (let i = 0; i < n; i++) {
    const { card, shoe: next } = dealCard(shoe)
    rc += hiLoValue(card)
    shoe = next
  }
  return rc
}

describe('practiceStore', () => {
  beforeEach(() => {
    usePracticeStore.setState({ activeDrill: null, history: [] })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('startDrill creates an activeDrill with given inputs', () => {
    usePracticeStore.getState().startDrill({ deckCount: 6, speed: 'medium', seed: 42 })
    const drill = usePracticeStore.getState().activeDrill
    expect(drill).not.toBeNull()
    expect(drill?.deckCount).toBe(6)
    expect(drill?.speed).toBe('medium')
    expect(drill?.shoeSeed).toBe(42)
    expect(drill?.position).toBe(0)
  })

  it('startDrill generates a random seed when not provided', () => {
    usePracticeStore.getState().startDrill({ deckCount: 6, speed: 'medium' })
    const drill = usePracticeStore.getState().activeDrill
    expect(drill?.shoeSeed).toBeGreaterThanOrEqual(0)
  })

  it('tick advances position and updates lastActionAt', async () => {
    usePracticeStore.getState().startDrill({ deckCount: 6, speed: 'fast', seed: 100 })
    const before = usePracticeStore.getState().activeDrill?.lastActionAt ?? 0
    await new Promise((resolve) => setTimeout(resolve, 5))
    usePracticeStore.getState().tick()
    usePracticeStore.getState().tick()
    usePracticeStore.getState().tick()
    const after = usePracticeStore.getState().activeDrill
    expect(after?.position).toBe(3)
    expect((after?.lastActionAt ?? 0)).toBeGreaterThanOrEqual(before)
  })

  it('tick is no-op when no active drill', () => {
    usePracticeStore.getState().tick()
    expect(usePracticeStore.getState().activeDrill).toBeNull()
  })

  it('tick clamps position at the cut card — never deals past 75% of the shoe', () => {
    usePracticeStore.getState().startDrill({ deckCount: 1, speed: 'casino', seed: 3 })
    // 1 deck → cut card en floor(52 × 0.75) = 39 cartas
    for (let i = 0; i < 60; i++) {
      usePracticeStore.getState().tick()
    }
    expect(usePracticeStore.getState().activeDrill?.position).toBe(39)
  })

  it('resumeDrill returns true when an active drill exists', () => {
    expect(usePracticeStore.getState().resumeDrill()).toBe(false)
    usePracticeStore.getState().startDrill({ deckCount: 6, speed: 'medium', seed: 1 })
    expect(usePracticeStore.getState().resumeDrill()).toBe(true)
  })

  it('abandonDrill clears active and DB record', async () => {
    usePracticeStore.getState().startDrill({ deckCount: 6, speed: 'medium', seed: 1 })
    await new Promise((resolve) => setTimeout(resolve, 30))
    await usePracticeStore.getState().abandonDrill()
    expect(usePracticeStore.getState().activeDrill).toBeNull()
    expect(await activeDrillRepository.get()).toBeUndefined()
  })

  it('completeDrill computes correct RC from seed + position', async () => {
    const seed = 42
    const decks = 1
    usePracticeStore.getState().startDrill({ deckCount: decks, speed: 'casino', seed })
    for (let i = 0; i < 10; i++) {
      usePracticeStore.getState().tick()
    }
    const expected = expectedRcAfterFirstNCards(seed, decks, 10)
    await usePracticeStore.getState().completeDrill(expected)

    const round = usePracticeStore.getState().history[0]
    expect(round?.finalRcCorrect).toBe(expected)
    expect(round?.finalRcUser).toBe(expected)
    expect(round?.accuracy).toBe(1)
  })

  it('completeDrill records accuracy=0 when user count is wrong', async () => {
    usePracticeStore.getState().startDrill({ deckCount: 1, speed: 'fast', seed: 7 })
    for (let i = 0; i < 5; i++) usePracticeStore.getState().tick()
    const correct = expectedRcAfterFirstNCards(7, 1, 5)
    await usePracticeStore.getState().completeDrill(correct + 99)

    const round = usePracticeStore.getState().history[0]
    expect(round?.accuracy).toBe(0)
  })

  it('completeDrill persists to DB and clears active', async () => {
    usePracticeStore.getState().startDrill({ deckCount: 1, speed: 'medium', seed: 1 })
    usePracticeStore.getState().tick()
    await usePracticeStore.getState().completeDrill(0)

    expect(usePracticeStore.getState().activeDrill).toBeNull()
    expect(await activeDrillRepository.get()).toBeUndefined()
    const rounds = await practiceRoundRepository.list()
    expect(rounds.length).toBe(1)
  })

  it('completeDrill is no-op when no active drill', async () => {
    await usePracticeStore.getState().completeDrill(0)
    expect(usePracticeStore.getState().history.length).toBe(0)
  })

  it('hydrate restores activeDrill and history from DB', async () => {
    usePracticeStore.getState().startDrill({ deckCount: 1, speed: 'medium', seed: 5 })
    usePracticeStore.getState().tick()
    usePracticeStore.getState().tick()
    await new Promise((resolve) => setTimeout(resolve, 30))

    const drillId = usePracticeStore.getState().activeDrill?.shoeSeed
    usePracticeStore.setState({ activeDrill: null })

    await usePracticeStore.getState().hydrate()
    expect(usePracticeStore.getState().activeDrill?.shoeSeed).toBe(drillId)
    expect(usePracticeStore.getState().activeDrill?.position).toBe(2)
  })
})
