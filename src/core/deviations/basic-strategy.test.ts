import { describe, it, expect } from 'vitest'
import { basicStrategy } from './basic-strategy'

describe('basicStrategy — hard hands', () => {
  it('always hits totals 5-8', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(8, dealer, false, false)).toBe('H')
    }
  })

  it('always stands on 17+', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(17, dealer, false, false)).toBe('S')
      expect(basicStrategy(20, dealer, false, false)).toBe('S')
    }
  })

  it('doubles 11 vs 2-T but hits vs A', () => {
    for (let dealer = 2; dealer <= 10; dealer++) {
      expect(basicStrategy(11, dealer, false, false)).toBe('D')
    }
    expect(basicStrategy(11, 11, false, false)).toBe('H')
  })

  it('doubles 10 vs 2-9 but hits vs T/A', () => {
    for (let dealer = 2; dealer <= 9; dealer++) {
      expect(basicStrategy(10, dealer, false, false)).toBe('D')
    }
    expect(basicStrategy(10, 10, false, false)).toBe('H')
    expect(basicStrategy(10, 11, false, false)).toBe('H')
  })

  it('stands on 12 vs 4-6, hits vs 2-3 and 7+', () => {
    expect(basicStrategy(12, 2, false, false)).toBe('H')
    expect(basicStrategy(12, 3, false, false)).toBe('H')
    expect(basicStrategy(12, 4, false, false)).toBe('S')
    expect(basicStrategy(12, 5, false, false)).toBe('S')
    expect(basicStrategy(12, 6, false, false)).toBe('S')
    expect(basicStrategy(12, 7, false, false)).toBe('H')
    expect(basicStrategy(12, 10, false, false)).toBe('H')
  })

  it('surrenders 16 vs 9/T/A when surrender allowed, otherwise hits', () => {
    expect(basicStrategy(16, 9, false, false, true)).toBe('R')
    expect(basicStrategy(16, 10, false, false, true)).toBe('R')
    expect(basicStrategy(16, 11, false, false, true)).toBe('R')

    expect(basicStrategy(16, 9, false, false, false)).toBe('H')
    expect(basicStrategy(16, 10, false, false, false)).toBe('H')
    expect(basicStrategy(16, 11, false, false, false)).toBe('H')
  })

  it('surrenders 15 vs T when surrender allowed, otherwise hits', () => {
    expect(basicStrategy(15, 10, false, false, true)).toBe('R')
    expect(basicStrategy(15, 10, false, false, false)).toBe('H')
  })
})

describe('basicStrategy — soft hands', () => {
  it('A,7 (soft 18) stands vs 2/7/8, doubles vs 3-6, hits vs 9/T/A', () => {
    expect(basicStrategy(18, 2, true, false)).toBe('S')
    expect(basicStrategy(18, 3, true, false)).toBe('D')
    expect(basicStrategy(18, 6, true, false)).toBe('D')
    expect(basicStrategy(18, 7, true, false)).toBe('S')
    expect(basicStrategy(18, 8, true, false)).toBe('S')
    expect(basicStrategy(18, 9, true, false)).toBe('H')
    expect(basicStrategy(18, 10, true, false)).toBe('H')
    expect(basicStrategy(18, 11, true, false)).toBe('H')
  })

  it('A,8 (soft 19) always stands in S17 (Ds vs 6 is the H17 play)', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(19, dealer, true, false)).toBe('S')
    }
  })

  it('A,9 (soft 20) always stands', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(20, dealer, true, false)).toBe('S')
    }
  })

  it('A,2 (soft 13) doubles vs 5-6, hits otherwise', () => {
    expect(basicStrategy(13, 4, true, false)).toBe('H')
    expect(basicStrategy(13, 5, true, false)).toBe('D')
    expect(basicStrategy(13, 6, true, false)).toBe('D')
    expect(basicStrategy(13, 7, true, false)).toBe('H')
  })
})

describe('basicStrategy — pairs', () => {
  it('A,A (pair 11) always splits', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(11, dealer, false, true)).toBe('P')
    }
  })

  it('8,8 (pair 8) always splits', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(8, dealer, false, true)).toBe('P')
    }
  })

  it('T,T (pair 10) never splits, always stands', () => {
    for (let dealer = 2; dealer <= 11; dealer++) {
      expect(basicStrategy(10, dealer, false, true)).toBe('S')
    }
  })

  it('5,5 treats as 10 (double vs 2-9, hit vs T/A)', () => {
    expect(basicStrategy(5, 6, false, true)).toBe('D')
    expect(basicStrategy(5, 9, false, true)).toBe('D')
    expect(basicStrategy(5, 10, false, true)).toBe('H')
    expect(basicStrategy(5, 11, false, true)).toBe('H')
  })

  it('9,9 splits vs 2-9 except 7, stands vs 7/T/A', () => {
    expect(basicStrategy(9, 2, false, true)).toBe('P')
    expect(basicStrategy(9, 6, false, true)).toBe('P')
    expect(basicStrategy(9, 7, false, true)).toBe('S')
    expect(basicStrategy(9, 8, false, true)).toBe('P')
    expect(basicStrategy(9, 9, false, true)).toBe('P')
    expect(basicStrategy(9, 10, false, true)).toBe('S')
    expect(basicStrategy(9, 11, false, true)).toBe('S')
  })
})

describe('basicStrategy — error handling', () => {
  it('throws on invalid dealer up-card', () => {
    expect(() => basicStrategy(17, 1, false, false)).toThrow(/Invalid dealer/)
    expect(() => basicStrategy(17, 12, false, false)).toThrow(/Invalid dealer/)
  })

  it('throws on out-of-range player total', () => {
    expect(() => basicStrategy(3, 5, false, false)).toThrow(/No basic strategy entry/)
    expect(() => basicStrategy(22, 5, false, false)).toThrow(/No basic strategy entry/)
  })
})
