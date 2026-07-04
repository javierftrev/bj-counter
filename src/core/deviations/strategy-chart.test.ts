import { describe, it, expect } from 'vitest'
import {
  buildStrategyChart,
  dealerLabel,
  pairLabel,
  HARD_PLAYER_TOTALS,
  SOFT_PLAYER_TOTALS,
  PAIR_PLAYER_VALUES,
  DEALER_UPCARDS,
} from './strategy-chart'

describe('buildStrategyChart — estructura', () => {
  it('produce filas para todas las hard hands 5-21', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    expect(chart.hard).toHaveLength(HARD_PLAYER_TOTALS.length)
    expect(chart.hard[0]?.player).toBe(5)
    expect(chart.hard[chart.hard.length - 1]?.player).toBe(21)
  })

  it('produce filas para soft 13-21', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    expect(chart.soft).toHaveLength(SOFT_PLAYER_TOTALS.length)
    expect(chart.soft[0]?.player).toBe(13)
    expect(chart.soft[chart.soft.length - 1]?.player).toBe(21)
  })

  it('produce filas para pares 2-A', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    expect(chart.pair).toHaveLength(PAIR_PLAYER_VALUES.length)
    expect(chart.pair[chart.pair.length - 1]?.player).toBe(11)
  })

  it('cada fila tiene 10 celdas (dealer 2-A)', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    for (const row of [...chart.hard, ...chart.soft, ...chart.pair]) {
      expect(row.cells).toHaveLength(DEALER_UPCARDS.length)
    }
  })
})

describe('buildStrategyChart — basic strategy en TC=0', () => {
  const params = { trueCount: 0, surrenderAllowed: false, doubleAfterSplit: true }

  it('11 vs 5 es Dh (double or hit)', () => {
    const chart = buildStrategyChart(params)
    const row = chart.hard.find((r) => r.player === 11)!
    expect(row.cells[3]?.action).toBe('Dh')
    expect(row.cells[3]?.deviationActive).toBe(false)
  })

  it('soft 18 vs 3 es Ds (double or stand)', () => {
    const chart = buildStrategyChart(params)
    const row = chart.soft.find((r) => r.player === 18)!
    expect(row.cells[1]?.action).toBe('Ds')
  })

  it('par A,A siempre split', () => {
    const chart = buildStrategyChart(params)
    const row = chart.pair.find((r) => r.player === 11)!
    for (const cell of row.cells) {
      expect(cell.action).toBe('P')
    }
  })

  it('hard 17 vs cualquier dealer es S', () => {
    const chart = buildStrategyChart(params)
    const row = chart.hard.find((r) => r.player === 17)!
    for (const cell of row.cells) {
      expect(cell.action).toBe('S')
    }
  })
})

describe('buildStrategyChart — deviations activas', () => {
  it('16 vs 10 en TC=0+ aplica I18 (stand) y marca deviationActive', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    const row = chart.hard.find((r) => r.player === 16)!
    // dealer 10 está en index 8 (cards 2..10 → indexes 0..8). Chart base es R
    // (surrender if allowed, otherwise hit). I18 lo override a Stand.
    expect(row.cells[8]?.action).toBe('S')
    expect(row.cells[8]?.deviationActive).toBe(true)
    expect(row.cells[8]?.baseAction).toBe('R')
  })

  it('12 vs 4 en TC=-1 aplica I18 negativa (hit) y marca deviationActive', () => {
    const chart = buildStrategyChart({
      trueCount: -1,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    const row = chart.hard.find((r) => r.player === 12)!
    expect(row.cells[2]?.action).toBe('H')
    expect(row.cells[2]?.deviationActive).toBe(true)
    expect(row.cells[2]?.baseAction).toBe('S')
  })

  it('15 vs 10 con surrender + TC=0 rinde — coincide con basic R, sin marca de deviation', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: true,
      doubleAfterSplit: true,
    })
    const row = chart.hard.find((r) => r.player === 15)!
    expect(row.cells[8]?.action).toBe('R')
    expect(row.cells[8]?.deviationActive).toBe(false)
  })

  it('15 vs 10 con surrender + TC=-1: el índice Fab 4 anula el R de basic → H con deviation activa', () => {
    const chart = buildStrategyChart({
      trueCount: -1,
      surrenderAllowed: true,
      doubleAfterSplit: true,
    })
    const row = chart.hard.find((r) => r.player === 15)!
    expect(row.cells[8]?.action).toBe('H')
    expect(row.cells[8]?.baseAction).toBe('R')
    expect(row.cells[8]?.deviationActive).toBe(true)
  })

  it('16 vs 10 con surrender rinde a cualquier TC — el I18 stand sólo gobierna sin surrender', () => {
    for (const trueCount of [-2, 0, 5]) {
      const chart = buildStrategyChart({ trueCount, surrenderAllowed: true, doubleAfterSplit: true })
      const row = chart.hard.find((r) => r.player === 16)!
      expect(row.cells[8]?.action).toBe('R')
      expect(row.cells[8]?.deviationActive).toBe(false)
    }
  })

  it('15 vs 10 sin surrender + TC=0 NO marca deviation (baseline hit)', () => {
    const chart = buildStrategyChart({
      trueCount: 0,
      surrenderAllowed: false,
      doubleAfterSplit: true,
    })
    const row = chart.hard.find((r) => r.player === 15)!
    expect(row.cells[8]?.action).toBe('H')
    expect(row.cells[8]?.deviationActive).toBe(false)
  })
})

describe('dealerLabel y pairLabel', () => {
  it('formatea dealer cards correctamente', () => {
    expect(dealerLabel(2)).toBe('2')
    expect(dealerLabel(9)).toBe('9')
    expect(dealerLabel(10)).toBe('T')
    expect(dealerLabel(11)).toBe('A')
  })

  it('formatea pares correctamente', () => {
    expect(pairLabel(2)).toBe('2,2')
    expect(pairLabel(8)).toBe('8,8')
    expect(pairLabel(10)).toBe('T,T')
    expect(pairLabel(11)).toBe('A,A')
  })
})
