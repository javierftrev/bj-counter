import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useTrainingStore } from './training-store'
import { drillResultRepository } from '../db/repositories'
import { getDb, resetDb } from '../db/db'
import type { DrillResult } from '../types/training'

function result(id: string, timestamp: number, correct = 8): DrillResult {
  return {
    id,
    timestamp,
    drillType: 'basicStrategy',
    questions: 10,
    correct,
    misses: [{ prompt: '16 vs T', given: 'Stand', correct: 'Hit' }],
  }
}

describe('trainingStore', () => {
  beforeEach(() => {
    useTrainingStore.setState({ results: [], hydrated: false })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('recordResult antepone y persiste', async () => {
    useTrainingStore.getState().recordResult(result('r1', 1000))
    useTrainingStore.getState().recordResult(result('r2', 2000))
    expect(useTrainingStore.getState().results.map((r) => r.id)).toEqual(['r2', 'r1'])

    await new Promise((resolve) => setTimeout(resolve, 30))
    const persisted = await drillResultRepository.list()
    expect(persisted).toHaveLength(2)
  })

  it('hydrate restaura del repo ordenado por timestamp descendente', async () => {
    await drillResultRepository.save(result('old', 1000))
    await drillResultRepository.save(result('new', 5000))

    await useTrainingStore.getState().hydrate()
    const state = useTrainingStore.getState()
    expect(state.hydrated).toBe(true)
    expect(state.results.map((r) => r.id)).toEqual(['new', 'old'])
    expect(state.results[0]?.misses[0]?.prompt).toBe('16 vs T')
  })
})
