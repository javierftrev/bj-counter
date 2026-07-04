import { describe, it, expect } from 'vitest'
import { checkI18, shouldTakeInsurance, I18, INSURANCE_THRESHOLD } from './illustrious-18'

describe('I18 entries shape', () => {
  it('contains 17 deviation entries (insurance counted separately)', () => {
    expect(I18.length).toBe(17)
  })
})

describe('checkI18 — HIT-to-STAND deviations', () => {
  it('16 vs T stands at TC ≥ 0', () => {
    expect(checkI18(16, 10, false, false, 0)).toBe('S')
    expect(checkI18(16, 10, false, false, 5)).toBe('S')
  })

  it('16 vs T returns null at TC < 0 (basic kicks in)', () => {
    expect(checkI18(16, 10, false, false, -0.1)).toBeNull()
    expect(checkI18(16, 10, false, false, -3)).toBeNull()
  })

  it('15 vs T stands only at TC ≥ +4', () => {
    expect(checkI18(15, 10, false, false, 3)).toBeNull()
    expect(checkI18(15, 10, false, false, 4)).toBe('S')
    expect(checkI18(15, 10, false, false, 10)).toBe('S')
  })

  it('12 vs 3 stands at TC ≥ +2', () => {
    expect(checkI18(12, 3, false, false, 1)).toBeNull()
    expect(checkI18(12, 3, false, false, 2)).toBe('S')
  })

  it('12 vs 2 stands at TC ≥ +3', () => {
    expect(checkI18(12, 2, false, false, 2)).toBeNull()
    expect(checkI18(12, 2, false, false, 3)).toBe('S')
  })

  it('16 vs 9 stands at TC ≥ +5', () => {
    expect(checkI18(16, 9, false, false, 4)).toBeNull()
    expect(checkI18(16, 9, false, false, 5)).toBe('S')
  })
})

describe('checkI18 — HIT-to-DOUBLE deviations', () => {
  it('11 vs A doubles at TC ≥ +1', () => {
    expect(checkI18(11, 11, false, false, 0)).toBeNull()
    expect(checkI18(11, 11, false, false, 1)).toBe('D')
  })

  it('9 vs 2 doubles at TC ≥ +1', () => {
    expect(checkI18(9, 2, false, false, 0)).toBeNull()
    expect(checkI18(9, 2, false, false, 1)).toBe('D')
  })

  it('10 vs T doubles at TC ≥ +4', () => {
    expect(checkI18(10, 10, false, false, 3)).toBeNull()
    expect(checkI18(10, 10, false, false, 4)).toBe('D')
  })

  it('10 vs A doubles at TC ≥ +4', () => {
    expect(checkI18(10, 11, false, false, 3)).toBeNull()
    expect(checkI18(10, 11, false, false, 4)).toBe('D')
  })

  it('9 vs 7 doubles at TC ≥ +3', () => {
    expect(checkI18(9, 7, false, false, 2)).toBeNull()
    expect(checkI18(9, 7, false, false, 3)).toBe('D')
  })
})

describe('checkI18 — pair splits', () => {
  it('T,T vs 5 splits at TC ≥ +5', () => {
    expect(checkI18(10, 5, false, true, 4)).toBeNull()
    expect(checkI18(10, 5, false, true, 5)).toBe('P')
  })

  it('T,T vs 6 splits at TC ≥ +4', () => {
    expect(checkI18(10, 6, false, true, 3)).toBeNull()
    expect(checkI18(10, 6, false, true, 4)).toBe('P')
  })
})

describe('checkI18 — STAND-to-HIT deviations (negative direction)', () => {
  it('13 vs 2 hits at TC ≤ -2', () => {
    expect(checkI18(13, 2, false, false, -1)).toBeNull()
    expect(checkI18(13, 2, false, false, -2)).toBe('H')
    expect(checkI18(13, 2, false, false, -5)).toBe('H')
  })

  it('12 vs 4 hits at TC ≤ -1', () => {
    expect(checkI18(12, 4, false, false, 0)).toBeNull()
    expect(checkI18(12, 4, false, false, -1)).toBe('H')
  })

  it('12 vs 5 hits at TC ≤ -3', () => {
    expect(checkI18(12, 5, false, false, -2)).toBeNull()
    expect(checkI18(12, 5, false, false, -3)).toBe('H')
  })

  it('12 vs 6 hits at TC ≤ -2', () => {
    expect(checkI18(12, 6, false, false, -1)).toBeNull()
    expect(checkI18(12, 6, false, false, -2)).toBe('H')
  })

  it('13 vs 3 hits at TC ≤ -3', () => {
    expect(checkI18(13, 3, false, false, -2)).toBeNull()
    expect(checkI18(13, 3, false, false, -3)).toBe('H')
  })
})

describe('checkI18 — non-matching hands', () => {
  it('returns null for hands not in I18', () => {
    expect(checkI18(17, 5, false, false, 5)).toBeNull()
    expect(checkI18(20, 11, false, false, 10)).toBeNull()
    expect(checkI18(8, 8, false, true, 10)).toBeNull()
  })

  it('does not match if isPair differs', () => {
    expect(checkI18(10, 5, false, false, 5)).toBeNull()
    expect(checkI18(10, 6, false, false, 4)).toBeNull()
  })

  it('does not match if isSoft differs', () => {
    expect(checkI18(16, 10, true, false, 0)).toBeNull()
  })
})

describe('shouldTakeInsurance', () => {
  it('returns true at TC ≥ +3', () => {
    expect(shouldTakeInsurance(3)).toBe(true)
    expect(shouldTakeInsurance(5)).toBe(true)
  })

  it('returns false below threshold', () => {
    expect(shouldTakeInsurance(2.9)).toBe(false)
    expect(shouldTakeInsurance(0)).toBe(false)
    expect(shouldTakeInsurance(-3)).toBe(false)
  })

  it('exposes the threshold constant', () => {
    expect(INSURANCE_THRESHOLD).toBe(3)
  })
})
