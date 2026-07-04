import { describe, it, expect } from 'vitest'
import {
  SPREAD_BUCKETS,
  SPREAD_BUCKET_COUNT,
  spreadBucketIndex,
  betForTC,
  deriveSuggestedSpread,
  predefinedSpreads,
  spreadRatio,
  type SpreadDefinition,
} from './bet-spread'
import { betAtTC } from './bet-ramp'

const sampleSpread: SpreadDefinition = {
  id: 'test',
  name: 'Test',
  //     ≤-3 -2 -1  0   1   2   3    4    5   ≥6
  bets: [0, 0, 25, 25, 25, 50, 75, 100, 125, 150],
}

describe('spreadBucketIndex', () => {
  it('mapea el rango −3..+6 a índices 0..9', () => {
    expect(spreadBucketIndex(-3)).toBe(0)
    expect(spreadBucketIndex(0)).toBe(3)
    expect(spreadBucketIndex(6)).toBe(9)
  })

  it('clampa TCs fuera del rango a los extremos', () => {
    expect(spreadBucketIndex(-10)).toBe(0)
    expect(spreadBucketIndex(12)).toBe(9)
  })

  it('aplica floor a TCs fraccionales (convención de índices)', () => {
    expect(spreadBucketIndex(1.9)).toBe(spreadBucketIndex(1))
    expect(spreadBucketIndex(-0.5)).toBe(spreadBucketIndex(-1))
  })
})

describe('betForTC', () => {
  it('devuelve la apuesta del bucket correspondiente', () => {
    expect(betForTC(sampleSpread, 0)).toBe(25)
    expect(betForTC(sampleSpread, 3)).toBe(75)
    expect(betForTC(sampleSpread, 9)).toBe(150)
  })

  it('bet 0 significa wong out', () => {
    expect(betForTC(sampleSpread, -3)).toBe(0)
    expect(betForTC(sampleSpread, -8)).toBe(0)
  })
})

describe('deriveSuggestedSpread', () => {
  it('replica exactamente el ramp lineal clásico bucket por bucket', () => {
    const input = { bankroll: 10000, unit: 25, maxRatio: 8, wongOutTC: null }
    const spread = deriveSuggestedSpread(input)
    expect(spread.bets).toHaveLength(SPREAD_BUCKET_COUNT)
    for (const tc of SPREAD_BUCKETS) {
      expect(betForTC(spread, tc)).toBe(betAtTC(input, tc))
    }
  })

  it('respeta el wong out del input', () => {
    const input = { bankroll: 10000, unit: 25, maxRatio: 8, wongOutTC: -1 }
    const spread = deriveSuggestedSpread(input)
    expect(betForTC(spread, -2)).toBe(0)
    expect(betForTC(spread, -1)).toBe(25)
  })
})

describe('predefinedSpreads', () => {
  it('todos tienen el número correcto de buckets y escalan con la unidad', () => {
    for (const spread of predefinedSpreads(25)) {
      expect(spread.bets).toHaveLength(SPREAD_BUCKET_COUNT)
    }
    const at25 = predefinedSpreads(25).find((s) => s.id === 'preset-1-8')
    const at50 = predefinedSpreads(50).find((s) => s.id === 'preset-1-8')
    expect(at50?.bets.map((b) => b / 2)).toEqual(at25?.bets)
  })

  it('el spread 1-8 apuesta 8 unidades en el tope', () => {
    const spread = predefinedSpreads(25).find((s) => s.id === 'preset-1-8')
    expect(spread ? Math.max(...spread.bets) : 0).toBe(200)
    expect(spread ? spreadRatio(spread) : 0).toBe(8)
  })

  it('el wonging sale en counts negativos', () => {
    const spread = predefinedSpreads(25).find((s) => s.id === 'preset-wong-1-8')
    expect(spread ? betForTC(spread, -1) : -1).toBe(0)
    expect(spread ? betForTC(spread, 0) : -1).toBe(25)
  })
})

describe('spreadRatio', () => {
  it('ignora wong-outs para el ratio', () => {
    expect(spreadRatio(sampleSpread)).toBe(6)
  })

  it('spread plano tiene ratio 1 y spread vacío 0', () => {
    expect(spreadRatio({ id: 'f', name: 'f', bets: [10, 10, 10] })).toBe(1)
    expect(spreadRatio({ id: 'z', name: 'z', bets: [0, 0] })).toBe(0)
  })
})
