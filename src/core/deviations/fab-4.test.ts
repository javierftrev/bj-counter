import { describe, it, expect } from 'vitest'
import { checkFab4, FAB_4 } from './fab-4'

describe('FAB_4 entries shape', () => {
  it('contains exactly 4 surrender deviations', () => {
    expect(FAB_4.length).toBe(4)
  })

  it('all entries are surrender action', () => {
    for (const entry of FAB_4) {
      expect(entry.action).toBe('R')
    }
  })
})

describe('checkFab4', () => {
  it('15 vs T surrenders at TC ≥ 0', () => {
    expect(checkFab4(15, 10, -1)).toBeNull()
    expect(checkFab4(15, 10, 0)).toBe('R')
    expect(checkFab4(15, 10, 5)).toBe('R')
  })

  it('15 vs 9 surrenders at TC ≥ +2', () => {
    expect(checkFab4(15, 9, 1)).toBeNull()
    expect(checkFab4(15, 9, 2)).toBe('R')
    expect(checkFab4(15, 9, 10)).toBe('R')
  })

  it('15 vs A surrenders at TC ≥ +1', () => {
    expect(checkFab4(15, 11, 0)).toBeNull()
    expect(checkFab4(15, 11, 1)).toBe('R')
  })

  it('14 vs T surrenders at TC ≥ +3', () => {
    expect(checkFab4(14, 10, 2)).toBeNull()
    expect(checkFab4(14, 10, 3)).toBe('R')
  })

  it('returns null for hands not in Fab 4', () => {
    expect(checkFab4(16, 10, 5)).toBeNull()
    expect(checkFab4(15, 7, 5)).toBeNull()
    expect(checkFab4(13, 10, 10)).toBeNull()
  })

  it('returns null for soft 15 (Fab 4 is hard hands only by design)', () => {
    // checkFab4 doesn't take isSoft directly; the lookup composer handles that filter.
    // But the data here is for hard hands, so the lookup composer ensures isSoft check.
    // This test just verifies the data semantics:
    for (const entry of FAB_4) {
      expect(entry.isSoft).toBe(false)
      expect(entry.isPair).toBe(false)
    }
  })
})
