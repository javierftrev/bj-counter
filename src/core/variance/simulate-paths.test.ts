import { describe, it, expect } from 'vitest'
import { simulatePaths, expectedLine, MAX_PLAYERS, MAX_HOURS } from './simulate-paths'

const base = { seed: 42, players: 5, hours: 100, evPerHour: 3, stdDevPerHour: 480 }

describe('simulatePaths — estructura', () => {
  it('produce players × (hours+1) puntos, todos arrancando en 0', () => {
    const paths = simulatePaths(base)
    expect(paths).toHaveLength(5)
    for (const path of paths) {
      expect(path).toHaveLength(101)
      expect(path[0]).toBe(0)
    }
  })

  it('es determinista por seed y diverge con otro seed', () => {
    const a = simulatePaths(base)
    const b = simulatePaths(base)
    const c = simulatePaths({ ...base, seed: 43 })
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
  })

  it('los players son independientes entre sí (paths distintos)', () => {
    const paths = simulatePaths(base)
    expect(paths[0]).not.toEqual(paths[1])
  })

  it('clampa players y hours a los máximos', () => {
    const paths = simulatePaths({ ...base, players: 99, hours: 99999 })
    expect(paths).toHaveLength(MAX_PLAYERS)
    expect(paths[0]).toHaveLength(MAX_HOURS + 1)
  })
})

describe('simulatePaths — estadística', () => {
  it('el promedio de muchos paths converge a la línea de EV', () => {
    // 10 players × 50 seeds = 500 paths a 100 horas: SE ≈ σ√H/√500 ≈ 215.
    const hours = 100
    const evPerHour = 3
    const sd = 480
    let sumFinal = 0
    const totalPaths = 500
    for (let s = 0; s < 50; s++) {
      const paths = simulatePaths({ seed: 1000 + s, players: 10, hours, evPerHour, stdDevPerHour: sd })
      for (const path of paths) {
        sumFinal += path[hours] ?? 0
      }
    }
    const meanFinal = sumFinal / totalPaths
    const expected = evPerHour * hours
    const standardError = (sd * Math.sqrt(hours)) / Math.sqrt(totalPaths)
    expect(Math.abs(meanFinal - expected)).toBeLessThan(4 * standardError)
  })

  it('la dispersión final crece como σ√H', () => {
    const hours = 400
    const sd = 100
    const finals: number[] = []
    for (let s = 0; s < 40; s++) {
      const paths = simulatePaths({ seed: 2000 + s, players: 10, hours, evPerHour: 0, stdDevPerHour: sd })
      for (const path of paths) finals.push(path[hours] ?? 0)
    }
    const mean = finals.reduce((a, b) => a + b, 0) / finals.length
    const variance = finals.reduce((a, b) => a + (b - mean) ** 2, 0) / finals.length
    const empiricalSd = Math.sqrt(variance)
    const theoretical = sd * Math.sqrt(hours)
    expect(empiricalSd).toBeGreaterThan(theoretical * 0.85)
    expect(empiricalSd).toBeLessThan(theoretical * 1.15)
  })
})

describe('expectedLine', () => {
  it('profit esperado lineal por hora, arrancando en 0', () => {
    const line = expectedLine(10, 2.5)
    expect(line).toHaveLength(11)
    expect(line[0]).toBe(0)
    expect(line[10]).toBeCloseTo(25, 10)
  })
})
