import { describe, it, expect } from 'vitest'
import { lookupAction, lookupCell } from './deviation-lookup'
import type { LookupContext } from './types'

function ctx(overrides: Partial<LookupContext>): LookupContext {
  return {
    player: 16,
    dealer: 10,
    isSoft: false,
    isPair: false,
    trueCount: 0,
    surrenderAllowed: false,
    doubleAfterSplit: true,
    ...overrides,
  }
}

// Prioridad correcta (Wizard of Odds, "Illustrious 18 with Surrender"):
// "go by the Fab Four table if surrender is an option. Otherwise, go by the
// ILL-18". Surrender es la primera decisión de la mano; los índices de stand
// del I18 sólo gobiernan cuando surrender no está disponible.
describe('lookupAction — surrender se decide antes que I18', () => {
  it('16vT con surrender rinde a cualquier TC (basic R, sin stop-index)', () => {
    expect(lookupAction(ctx({ player: 16, dealer: 10, trueCount: -1, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 16, dealer: 10, trueCount: 0, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 16, dealer: 10, trueCount: 5, surrenderAllowed: true }))).toBe('R')
  })

  it('16v9 con surrender rinde a cualquier TC — el I18 stand@+5 no lo pisa', () => {
    expect(lookupAction(ctx({ player: 16, dealer: 9, trueCount: 0, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 16, dealer: 9, trueCount: 5, surrenderAllowed: true }))).toBe('R')
  })

  it('15vT con surrender: índice Fab 4 two-sided — R a TC ≥ 0, HIT debajo de 0', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: 0, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: 4, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: -1, surrenderAllowed: true }))).toBe('H')
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: -3, surrenderAllowed: true }))).toBe('H')
  })

  it('16vT sin surrender: I18 stand a TC ≥ 0, hit debajo', () => {
    expect(lookupAction(ctx({ player: 16, dealer: 10, trueCount: 0 }))).toBe('S')
    expect(lookupAction(ctx({ player: 16, dealer: 10, trueCount: 5 }))).toBe('S')
    expect(lookupAction(ctx({ player: 16, dealer: 10, trueCount: -1 }))).toBe('H')
  })

  it('16v9 sin surrender: I18 stand a TC ≥ +5', () => {
    expect(lookupAction(ctx({ player: 16, dealer: 9, trueCount: 5 }))).toBe('S')
    expect(lookupAction(ctx({ player: 16, dealer: 9, trueCount: 4 }))).toBe('H')
  })

  it('15vT sin surrender: I18 stand a TC ≥ +4, hit debajo', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: 4 }))).toBe('S')
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: 0 }))).toBe('H')
  })
})

describe('lookupAction — Fab 4 sólo con surrender disponible y mano hard', () => {
  it('14vT rinde a TC ≥ +3 con surrender, hit sin surrender', () => {
    expect(lookupAction(ctx({ player: 14, dealer: 10, trueCount: 3, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 14, dealer: 10, trueCount: 2, surrenderAllowed: true }))).toBe('H')
    expect(lookupAction(ctx({ player: 14, dealer: 10, trueCount: 5, surrenderAllowed: false }))).toBe('H')
  })

  it('15v9 rinde a TC ≥ +2, si no basic hit', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 9, trueCount: 2, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 15, dealer: 9, trueCount: 1, surrenderAllowed: true }))).toBe('H')
  })

  it('15vA rinde a TC ≥ +1', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 11, trueCount: 1, surrenderAllowed: true }))).toBe('R')
    expect(lookupAction(ctx({ player: 15, dealer: 11, trueCount: 0, surrenderAllowed: true }))).toBe('H')
  })

  it('no invoca Fab 4 en manos soft', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 10, trueCount: 5, surrenderAllowed: true, isSoft: true }))).not.toBe('R')
  })
})

describe('lookupAction — basic strategy passthrough', () => {
  it('17 vs T siempre se planta a cualquier TC', () => {
    expect(lookupAction(ctx({ player: 17, dealer: 10, trueCount: -10 }))).toBe('S')
    expect(lookupAction(ctx({ player: 17, dealer: 10, trueCount: 10 }))).toBe('S')
  })

  it('11 vs 5 dobla por basic strategy', () => {
    expect(lookupAction(ctx({ player: 11, dealer: 5, trueCount: 0 }))).toBe('D')
  })

  it('A,7 (soft 18) vs 9 pide por basic strategy', () => {
    expect(lookupAction(ctx({ player: 18, dealer: 9, trueCount: 0, isSoft: true }))).toBe('H')
  })
})

describe('lookupAction — índices negativos I18', () => {
  it('12 vs 4 pide a TC ≤ -1 (deviation negativa sobre basic stand)', () => {
    expect(lookupAction(ctx({ player: 12, dealer: 4, trueCount: -1 }))).toBe('H')
  })

  it('12 vs 4 se planta a TC ≥ 0 (basic)', () => {
    expect(lookupAction(ctx({ player: 12, dealer: 4, trueCount: 0 }))).toBe('S')
    expect(lookupAction(ctx({ player: 12, dealer: 4, trueCount: 5 }))).toBe('S')
  })
})

// Convención floor (Schlesinger): el TC se trunca hacia abajo antes de compararse con
// el índice. Con TCs fraccionales la diferencia vive en la banda (idx−1, idx)
// de los índices negativos: floor(−0.5) = −1, no 0.
describe('lookupAction — floor del TC en índices', () => {
  it('12 vs 4 a TC −0.5 pide (floor → −1 dispara el índice)', () => {
    expect(lookupAction(ctx({ player: 12, dealer: 4, trueCount: -0.5 }))).toBe('H')
  })

  it('13 vs 2 a TC −1.5 pide (floor → −2 dispara el índice)', () => {
    expect(lookupAction(ctx({ player: 13, dealer: 2, trueCount: -1.5 }))).toBe('H')
  })

  it('13 vs 2 a TC −0.5 se planta (floor → −1, índice es ≤ −2)', () => {
    expect(lookupAction(ctx({ player: 13, dealer: 2, trueCount: -0.5 }))).toBe('S')
  })

  it('15v9 a TC +1.5 no rinde (floor → +1 < índice +2)', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 9, trueCount: 1.5, surrenderAllowed: true }))).toBe('H')
  })

  it('15v9 a TC +2.5 rinde (floor → +2 dispara)', () => {
    expect(lookupAction(ctx({ player: 15, dealer: 9, trueCount: 2.5, surrenderAllowed: true }))).toBe('R')
  })
})

describe('lookupCell — chart con surrender', () => {
  it('16vT con surrender a TC 0: R de basic, NO marcada como deviation', () => {
    const cell = lookupCell(ctx({ player: 16, dealer: 10, trueCount: 0, surrenderAllowed: true }))
    expect(cell.action).toBe('R')
    expect(cell.baseAction).toBe('R')
    expect(cell.deviationActive).toBe(false)
  })

  it('14vT con surrender a TC +3: R por índice sobre celda H — deviation activa', () => {
    const cell = lookupCell(ctx({ player: 14, dealer: 10, trueCount: 3, surrenderAllowed: true }))
    expect(cell.action).toBe('R')
    expect(cell.baseAction).toBe('H')
    expect(cell.deviationActive).toBe(true)
  })

  it('15vT con surrender a TC −1: el índice anula el R de basic → H, deviation activa', () => {
    const cell = lookupCell(ctx({ player: 15, dealer: 10, trueCount: -1, surrenderAllowed: true }))
    expect(cell.action).toBe('H')
    expect(cell.baseAction).toBe('R')
    expect(cell.deviationActive).toBe(true)
  })

  it('15vT con surrender a TC +4: R gana al I18 stand', () => {
    const cell = lookupCell(ctx({ player: 15, dealer: 10, trueCount: 4, surrenderAllowed: true }))
    expect(cell.action).toBe('R')
    expect(cell.deviationActive).toBe(false)
  })

  it('16vT sin surrender a TC 0: I18 stand, deviation activa', () => {
    const cell = lookupCell(ctx({ player: 16, dealer: 10, trueCount: 0, surrenderAllowed: false }))
    expect(cell.action).toBe('S')
    expect(cell.deviationActive).toBe(true)
  })

  it('15vT sin surrender a TC −1: colapso baseline R→H, NO deviation', () => {
    const cell = lookupCell(ctx({ player: 15, dealer: 10, trueCount: -1, surrenderAllowed: false }))
    expect(cell.action).toBe('H')
    expect(cell.baseAction).toBe('R')
    expect(cell.deviationActive).toBe(false)
  })

  it('celda sin deviation preserva Dh de basic', () => {
    const cell = lookupCell(ctx({ player: 11, dealer: 6, trueCount: 0 }))
    expect(cell.action).toBe('Dh')
    expect(cell.deviationActive).toBe(false)
  })
})
