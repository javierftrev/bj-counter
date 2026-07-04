import { describe, it, expect } from 'vitest'
import {
  expectedHourly,
  avgBetGivenRamp,
  distributionTotal,
  TC_DISTRIBUTION_6_DECK,
} from './expected-hourly'

describe('expectedHourly', () => {
  it('multiplies edge × hands × avgBetUnits × unitDollars', () => {
    const result = expectedHourly({
      edgePerUnit: 0.01,
      handsPerHour: 100,
      avgBetUnits: 2,
      unitDollars: 25,
    })
    expect(result).toBeCloseTo(50, 4)
  })

  it('returns negative when edge is negative (house advantage)', () => {
    const result = expectedHourly({
      edgePerUnit: -0.005,
      handsPerHour: 100,
      avgBetUnits: 1,
      unitDollars: 25,
    })
    expect(result).toBeLessThan(0)
  })

  it('returns 0 when edge is 0', () => {
    const result = expectedHourly({
      edgePerUnit: 0,
      handsPerHour: 100,
      avgBetUnits: 2,
      unitDollars: 25,
    })
    expect(result).toBe(0)
  })

  it('scales linearly with bet size', () => {
    const small = expectedHourly({ edgePerUnit: 0.01, handsPerHour: 100, avgBetUnits: 1, unitDollars: 25 })
    const big = expectedHourly({ edgePerUnit: 0.01, handsPerHour: 100, avgBetUnits: 4, unitDollars: 25 })
    expect(big).toBeCloseTo(small * 4, 4)
  })
})

describe('TC_DISTRIBUTION_6_DECK', () => {
  it('sums to approximately 1.0', () => {
    expect(distributionTotal(TC_DISTRIBUTION_6_DECK)).toBeCloseTo(1.0, 2)
  })

  it('is symmetric or near-symmetric around 0', () => {
    const positives = [...TC_DISTRIBUTION_6_DECK.entries()].filter(([tc]) => tc > 0)
    const negatives = [...TC_DISTRIBUTION_6_DECK.entries()].filter(([tc]) => tc < 0)
    const sumPos = positives.reduce((s, [, p]) => s + p, 0)
    const sumNeg = negatives.reduce((s, [, p]) => s + p, 0)
    expect(Math.abs(sumPos - sumNeg)).toBeLessThan(0.05)
  })

  it('peaks at TC=0', () => {
    const probAtZero = TC_DISTRIBUTION_6_DECK.get(0) ?? 0
    for (const [tc, prob] of TC_DISTRIBUTION_6_DECK) {
      if (tc !== 0) {
        expect(probAtZero).toBeGreaterThanOrEqual(prob)
      }
    }
  })
})

describe('avgBetGivenRamp', () => {
  it('computes weighted average over TC distribution', () => {
    const flatBet = (_tc: number) => 25
    expect(avgBetGivenRamp(flatBet)).toBeCloseTo(25, 2)
  })

  it('weights by TC probability', () => {
    const ramp = (tc: number) => (tc >= 1 ? 50 : 25)
    const result = avgBetGivenRamp(ramp)
    expect(result).toBeGreaterThan(25)
    expect(result).toBeLessThan(50)
  })

  it('uses provided distribution when given', () => {
    const customDist = new Map([
      [0, 0.5],
      [3, 0.5],
    ])
    const ramp = (tc: number) => (tc >= 3 ? 100 : 25)
    const result = avgBetGivenRamp(ramp, customDist)
    expect(result).toBe(0.5 * 25 + 0.5 * 100)
  })
})
