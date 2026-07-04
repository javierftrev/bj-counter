import { describe, it, expect } from 'vitest'
import {
  riskOfRuin,
  riskOfRuinDollars,
  riskOfRuinToGoal,
  score,
  HI_LO_VARIANCE_PER_UNIT,
} from './risk-of-ruin'

describe('riskOfRuin — degenerate inputs', () => {
  it('returns 1.0 when edge is zero or negative (certain ruin)', () => {
    expect(riskOfRuin(10000, 25, 0)).toBe(1.0)
    expect(riskOfRuin(10000, 25, -0.01)).toBe(1.0)
  })

  it('returns 1.0 when bankroll is zero or negative', () => {
    expect(riskOfRuin(0, 25, 0.01)).toBe(1.0)
    expect(riskOfRuin(-100, 25, 0.01)).toBe(1.0)
  })

  it('returns 1.0 when avgBet is zero or negative', () => {
    expect(riskOfRuin(10000, 0, 0.01)).toBe(1.0)
    expect(riskOfRuin(10000, -10, 0.01)).toBe(1.0)
  })

  it('returns 1.0 when variance is zero or negative', () => {
    expect(riskOfRuin(10000, 25, 0.01, 0)).toBe(1.0)
    expect(riskOfRuin(10000, 25, 0.01, -1)).toBe(1.0)
  })
})

describe('riskOfRuin — sensible behavior', () => {
  it('returns a probability in [0, 1] for normal inputs', () => {
    const ror = riskOfRuin(10000, 25, 0.01)
    expect(ror).toBeGreaterThan(0)
    expect(ror).toBeLessThan(1)
  })

  it('decreases as bankroll increases (more cushion = less risk)', () => {
    const small = riskOfRuin(1000, 25, 0.01)
    const medium = riskOfRuin(5000, 25, 0.01)
    const large = riskOfRuin(20000, 25, 0.01)
    expect(medium).toBeLessThan(small)
    expect(large).toBeLessThan(medium)
  })

  it('decreases as edge increases (more advantage = less risk)', () => {
    const lowEdge = riskOfRuin(10000, 25, 0.005)
    const highEdge = riskOfRuin(10000, 25, 0.02)
    expect(highEdge).toBeLessThan(lowEdge)
  })

  it('increases as average bet increases (bigger bets relative to bankroll = more risk)', () => {
    const smallBet = riskOfRuin(10000, 10, 0.01)
    const bigBet = riskOfRuin(10000, 100, 0.01)
    expect(bigBet).toBeGreaterThan(smallBet)
  })

  it('matches diffusion approximation: bankroll 10000, avgBet 50, edge 1%, var 1.32', () => {
    const expected = Math.exp((-2 * 0.01 * 200) / 1.32)
    expect(riskOfRuin(10000, 50, 0.01)).toBeCloseTo(expected, 6)
  })
})

describe('riskOfRuinDollars — parametrización en dólares para spreads', () => {
  it('returns 1.0 on degenerate inputs', () => {
    expect(riskOfRuinDollars(0, 0.5, 800)).toBe(1.0)
    expect(riskOfRuinDollars(-100, 0.5, 800)).toBe(1.0)
    expect(riskOfRuinDollars(10000, 0, 800)).toBe(1.0)
    expect(riskOfRuinDollars(10000, -0.5, 800)).toBe(1.0)
    expect(riskOfRuinDollars(10000, 0.5, 0)).toBe(1.0)
  })

  it('equals riskOfRuin when the bet is flat (variance = 1.32·bet²)', () => {
    const bankroll = 10000
    const bet = 50
    const edge = 0.01
    const viaUnits = riskOfRuin(bankroll, bet, edge)
    const viaDollars = riskOfRuinDollars(bankroll, edge * bet, HI_LO_VARIANCE_PER_UNIT * bet * bet)
    expect(viaDollars).toBeCloseTo(viaUnits, 10)
  })

  it('a spread with the same avg bet but fatter E[bet²] carries MORE ruin risk', () => {
    // Mitad de las manos a $10, mitad a $90: avg bet $50 igual que flat, pero
    // E[bet²] = (100+8100)/2 = 4100 > 2500 = avgBet². El RoR real del spread es
    // mayor que el que estimaría riskOfRuin con avg bet plano.
    const bankroll = 10000
    const evPerHand = 0.01 * 50
    const flatVariance = HI_LO_VARIANCE_PER_UNIT * 50 * 50
    const spreadVariance = HI_LO_VARIANCE_PER_UNIT * 4100
    const flat = riskOfRuinDollars(bankroll, evPerHand, flatVariance)
    const spread = riskOfRuinDollars(bankroll, evPerHand, spreadVariance)
    expect(spread).toBeGreaterThan(flat)
  })

  it('matches the diffusion formula exp(−2·μ·B/σ²) exactly', () => {
    const expected = Math.exp((-2 * 0.5 * 10000) / 3300)
    expect(riskOfRuinDollars(10000, 0.5, 3300)).toBeCloseTo(expected, 10)
  })
})

describe('riskOfRuinToGoal', () => {
  it('returns 0 when bankroll already meets goal', () => {
    expect(riskOfRuinToGoal(10000, 10000, 25, 0.01)).toBe(0)
    expect(riskOfRuinToGoal(20000, 10000, 25, 0.01)).toBe(0)
  })

  it('returns 1 when edge is zero (no chance to reach goal)', () => {
    expect(riskOfRuinToGoal(5000, 10000, 25, 0)).toBe(1.0)
  })

  it('returns a probability in [0, 1] for normal inputs', () => {
    const ror = riskOfRuinToGoal(5000, 10000, 25, 0.01)
    expect(ror).toBeGreaterThan(0)
    expect(ror).toBeLessThan(1)
  })

  it('to-goal RoR is at most for-life RoR (stopping at goal limits exposure)', () => {
    const forLife = riskOfRuin(5000, 25, 0.01)
    const toGoal = riskOfRuinToGoal(5000, 10000, 25, 0.01)
    expect(toGoal).toBeLessThanOrEqual(forLife)
  })
})

describe('score (Standard Comparison Of Risk and Expectation)', () => {
  it('squares the ratio of edge over std dev, scaled by 10000', () => {
    const result = score({ edgePerHour: 50, stdDevPerHour: 500 })
    expect(result).toBeCloseTo((50 / 500) ** 2 * 10000, 4)
  })

  it('returns 0 when std dev is zero or negative', () => {
    expect(score({ edgePerHour: 50, stdDevPerHour: 0 })).toBe(0)
    expect(score({ edgePerHour: 50, stdDevPerHour: -100 })).toBe(0)
  })

  it('higher edge for the same variance produces higher SCORE', () => {
    const low = score({ edgePerHour: 25, stdDevPerHour: 500 })
    const high = score({ edgePerHour: 50, stdDevPerHour: 500 })
    expect(high).toBeGreaterThan(low)
  })
})

describe('HI_LO_VARIANCE_PER_UNIT', () => {
  it('canonical Hi-Lo blackjack variance ≈ 1.32', () => {
    expect(HI_LO_VARIANCE_PER_UNIT).toBeCloseTo(1.32, 2)
  })
})
