import { describe, it, expect } from 'vitest'
import {
  kellyFraction,
  kellyBet,
  fractionalKellyBet,
  HI_LO_BLACKJACK_VARIANCE,
} from './kelly'

describe('kellyFraction', () => {
  it('returns 0 when edge is zero or negative', () => {
    expect(kellyFraction(0)).toBe(0)
    expect(kellyFraction(-0.01)).toBe(0)
  })

  it('returns edge / variance for positive edge', () => {
    expect(kellyFraction(0.01)).toBeCloseTo(0.01 / 1.32, 6)
    expect(kellyFraction(0.02, 2)).toBeCloseTo(0.01, 6)
  })

  it('scales linearly with edge', () => {
    const k1 = kellyFraction(0.01)
    const k2 = kellyFraction(0.02)
    expect(k2 / k1).toBeCloseTo(2, 4)
  })

  it('returns 0 when variance is zero or negative (degenerate)', () => {
    expect(kellyFraction(0.01, 0)).toBe(0)
    expect(kellyFraction(0.01, -1)).toBe(0)
  })
})

describe('kellyBet', () => {
  it('returns bankroll × kelly fraction', () => {
    const expected = 1000 * (0.01 / 1.32)
    expect(kellyBet(1000, 0.01)).toBeCloseTo(expected, 4)
  })

  it('returns 0 when bankroll is zero or negative', () => {
    expect(kellyBet(0, 0.01)).toBe(0)
    expect(kellyBet(-100, 0.01)).toBe(0)
  })

  it('returns 0 when edge is non-positive', () => {
    expect(kellyBet(1000, 0)).toBe(0)
    expect(kellyBet(1000, -0.01)).toBe(0)
  })
})

describe('fractionalKellyBet', () => {
  it('half Kelly is half of full Kelly', () => {
    const full = kellyBet(1000, 0.01)
    const half = fractionalKellyBet(1000, 0.01, 0.5)
    expect(half).toBeCloseTo(full / 2, 4)
  })

  it('quarter Kelly is quarter of full Kelly', () => {
    const full = kellyBet(1000, 0.01)
    const quarter = fractionalKellyBet(1000, 0.01, 0.25)
    expect(quarter).toBeCloseTo(full / 4, 4)
  })

  it('default fraction is 0.5 (half Kelly is the prudent default)', () => {
    const half = fractionalKellyBet(1000, 0.01)
    const halfExplicit = fractionalKellyBet(1000, 0.01, 0.5)
    expect(half).toBe(halfExplicit)
  })

  it('returns 0 when fraction is negative', () => {
    expect(fractionalKellyBet(1000, 0.01, -0.5)).toBe(0)
  })
})

describe('HI_LO_BLACKJACK_VARIANCE constant', () => {
  it('is approximately 1.32 per unit² (canonical empirical value)', () => {
    expect(HI_LO_BLACKJACK_VARIANCE).toBeCloseTo(1.32, 2)
  })
})
