import { describe, it, expect } from 'vitest'
import { sessionExpectedValue, playerEdgeAtTC } from './session-ev'
import { defaultRules, houseEdge } from '../edge/house-edge'

describe('playerEdgeAtTC', () => {
  it('TC=0 → player edge equals -houseEdge (jugador pierde la edge de casa)', () => {
    const baseEdge = houseEdge(defaultRules())
    expect(playerEdgeAtTC(baseEdge, 0)).toBeCloseTo(-baseEdge, 6)
  })

  it('TC=2 con houseEdge 0.5% → player tiene aprox +0.5% advantage', () => {
    // 2 * 0.5% = 1.0% raw, menos 0.5% house = +0.5%
    expect(playerEdgeAtTC(0.005, 2)).toBeCloseTo(0.005, 6)
  })

  it('aumenta linealmente con TC', () => {
    const houseEdgeBase = 0.005
    const e1 = playerEdgeAtTC(houseEdgeBase, 1)
    const e2 = playerEdgeAtTC(houseEdgeBase, 2)
    const e3 = playerEdgeAtTC(houseEdgeBase, 3)
    expect(e2 - e1).toBeCloseTo(e3 - e2, 6)
  })
})

describe('sessionExpectedValue', () => {
  const rules = defaultRules()
  const ramp = { bankroll: 10_000, unit: 25, maxRatio: 8, wongOutTC: null }

  it('elapsed 0 → EV 0', () => {
    expect(sessionExpectedValue({ rules, betRamp: ramp, roundsPerHour: 100, elapsedMs: 0 })).toBe(0)
  })

  it('roundsPerHour 0 → EV 0', () => {
    expect(
      sessionExpectedValue({ rules, betRamp: ramp, roundsPerHour: 0, elapsedMs: 3_600_000 }),
    ).toBe(0)
  })

  it('EV es proporcional al tiempo jugado', () => {
    const ev1h = sessionExpectedValue({
      rules,
      betRamp: ramp,
      roundsPerHour: 100,
      elapsedMs: 3_600_000,
    })
    const ev2h = sessionExpectedValue({
      rules,
      betRamp: ramp,
      roundsPerHour: 100,
      elapsedMs: 7_200_000,
    })
    expect(ev2h).toBeCloseTo(ev1h * 2, 4)
  })

  it('EV es proporcional al unit size', () => {
    const evUnit25 = sessionExpectedValue({
      rules,
      betRamp: { ...ramp, unit: 25 },
      roundsPerHour: 100,
      elapsedMs: 3_600_000,
    })
    const evUnit50 = sessionExpectedValue({
      rules,
      betRamp: { ...ramp, unit: 50 },
      roundsPerHour: 100,
      elapsedMs: 3_600_000,
    })
    expect(evUnit50).toBeCloseTo(evUnit25 * 2, 4)
  })

  it('Wong out en TC<=1 mejora la EV vs ramp sin Wong out', () => {
    const evNoWong = sessionExpectedValue({
      rules,
      betRamp: ramp,
      roundsPerHour: 100,
      elapsedMs: 3_600_000,
    })
    const evWong = sessionExpectedValue({
      rules,
      betRamp: { ...ramp, wongOutTC: 1 },
      roundsPerHour: 100,
      elapsedMs: 3_600_000,
    })
    expect(evWong).toBeGreaterThan(evNoWong)
  })
})
