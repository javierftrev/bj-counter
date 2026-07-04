import { describe, it, expect } from 'vitest'
import { betAtTC, computeBetRamp, validateRamp, type BetRampInput } from './bet-ramp'

const baseInput: BetRampInput = {
  bankroll: 10000,
  unit: 25,
  maxRatio: 8,
  wongOutTC: null,
}

describe('betAtTC — without Wong out', () => {
  it('returns flat 1u below TC=1', () => {
    expect(betAtTC(baseInput, -3)).toBe(25)
    expect(betAtTC(baseInput, 0)).toBe(25)
    expect(betAtTC(baseInput, 0.99)).toBe(25)
  })

  it('returns ratio × unit at integer TCs from 1 up to maxRatio', () => {
    expect(betAtTC(baseInput, 1)).toBe(25)
    expect(betAtTC(baseInput, 2)).toBe(50)
    expect(betAtTC(baseInput, 5)).toBe(125)
    expect(betAtTC(baseInput, 8)).toBe(200)
  })

  it('caps at maxRatio × unit beyond TC=maxRatio', () => {
    expect(betAtTC(baseInput, 9)).toBe(200)
    expect(betAtTC(baseInput, 20)).toBe(200)
  })

  it('floors fractional TCs (TC=2.5 still bets 2u)', () => {
    expect(betAtTC(baseInput, 2.5)).toBe(50)
    expect(betAtTC(baseInput, 2.99)).toBe(50)
    expect(betAtTC(baseInput, 3)).toBe(75)
  })
})

describe('betAtTC — with Wong out', () => {
  const wongInput: BetRampInput = { ...baseInput, wongOutTC: 1 }

  it('bets 0 below the Wong out threshold', () => {
    expect(betAtTC(wongInput, -2)).toBe(0)
    expect(betAtTC(wongInput, 0)).toBe(0)
    expect(betAtTC(wongInput, 0.99)).toBe(0)
  })

  it('bets 1u at the Wong out threshold and TC < 1', () => {
    const wongInputAtZero: BetRampInput = { ...baseInput, wongOutTC: 0 }
    expect(betAtTC(wongInputAtZero, 0)).toBe(25)
  })

  it('ramps up above TC=1 same as no-Wong case', () => {
    expect(betAtTC(wongInput, 1)).toBe(25)
    expect(betAtTC(wongInput, 3)).toBe(75)
    expect(betAtTC(wongInput, 8)).toBe(200)
  })
})

describe('computeBetRamp', () => {
  it('returns ascending TC stops', () => {
    const stops = computeBetRamp(baseInput)
    for (let i = 1; i < stops.length; i++) {
      const prev = stops[i - 1]
      const curr = stops[i]
      if (prev !== undefined && curr !== undefined) {
        expect(curr.tc).toBeGreaterThan(prev.tc)
      }
    }
  })

  it('includes a 0-bet stop when Wong out is enabled', () => {
    const stops = computeBetRamp({ ...baseInput, wongOutTC: 1 })
    expect(stops.some((s) => s.bet === 0)).toBe(true)
  })

  it('caps the maximum bet at unit × maxRatio', () => {
    const stops = computeBetRamp(baseInput)
    const maxBet = Math.max(...stops.map((s) => s.bet))
    expect(maxBet).toBe(baseInput.unit * baseInput.maxRatio)
  })
})

describe('validateRamp', () => {
  it('warns when bankroll covers fewer than 50× max bet', () => {
    const tightBankroll: BetRampInput = { bankroll: 500, unit: 25, maxRatio: 8, wongOutTC: null }
    const warnings = validateRamp(tightBankroll)
    expect(warnings.some((w) => w.includes('max bet'))).toBe(true)
  })

  it('returns no warnings on well-funded standard ramp', () => {
    const wellFunded: BetRampInput = { bankroll: 50000, unit: 25, maxRatio: 8, wongOutTC: null }
    expect(validateRamp(wellFunded)).toEqual([])
  })

  it('flags negative or zero inputs', () => {
    expect(validateRamp({ bankroll: 0, unit: 25, maxRatio: 8, wongOutTC: null })).toContain('Bankroll must be positive')
    expect(validateRamp({ bankroll: 1000, unit: 0, maxRatio: 8, wongOutTC: null })).toContain('Unit must be positive')
    expect(validateRamp({ bankroll: 1000, unit: 25, maxRatio: 0, wongOutTC: null })).toContain('Max ratio must be at least 1')
  })
})
