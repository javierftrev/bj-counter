import { describe, it, expect } from 'vitest'
import {
  tcDistribution,
  SPREAD_TC_MIN,
  SPREAD_TC_MAX,
  DEFAULT_PENETRATION,
} from './tc-distribution'

function probOf(dist: ReturnType<typeof tcDistribution>, tc: number): number {
  const entry = dist.find(([t]) => t === tc)
  return entry?.[1] ?? 0
}

function tailProb(dist: ReturnType<typeof tcDistribution>, fromTc: number): number {
  return dist.filter(([t]) => t >= fromTc).reduce((sum, [, p]) => sum + p, 0)
}

describe('tcDistribution — estructura', () => {
  it('produce todos los buckets de −3 a +6 en orden', () => {
    const dist = tcDistribution(6, 0.75)
    expect(dist.map(([tc]) => tc)).toEqual([-3, -2, -1, 0, 1, 2, 3, 4, 5, 6])
    expect(SPREAD_TC_MIN).toBe(-3)
    expect(SPREAD_TC_MAX).toBe(6)
  })

  it('las probabilidades suman exactamente 1', () => {
    const dist = tcDistribution(6, 0.75)
    const total = dist.reduce((sum, [, p]) => sum + p, 0)
    expect(total).toBeCloseTo(1, 10)
  })

  it('todas las probabilidades son no-negativas', () => {
    for (const [, p] of tcDistribution(2, 0.7)) {
      expect(p).toBeGreaterThanOrEqual(0)
    }
  })

  it('es determinista y memoizada: misma referencia y mismos valores', () => {
    const a = tcDistribution(6, 0.75)
    const b = tcDistribution(6, 0.75)
    expect(b).toBe(a)
  })
})

describe('tcDistribution — propiedades del proceso real', () => {
  it('TC 0 es el bucket más frecuente en 6 decks', () => {
    const dist = tcDistribution(6, 0.75)
    const p0 = probOf(dist, 0)
    for (const [tc, p] of dist) {
      if (tc !== 0) expect(p0).toBeGreaterThan(p)
    }
  })

  it('el floor sesga hacia negativos: p(−1) > p(+1)', () => {
    // floor(−0.3) = −1 pero floor(+0.3) = 0 — la banda (−1, 0) cae al bucket
    // −1 mientras (0, 1) cae al 0. Asimetría inherente a la convención.
    const dist = tcDistribution(6, 0.75)
    expect(probOf(dist, -1)).toBeGreaterThan(probOf(dist, 1))
  })

  it('más penetración → más masa en counts altos (la razón de buscar pen profunda)', () => {
    const shallow = tailProb(tcDistribution(6, 0.65), 3)
    const deep = tailProb(tcDistribution(6, 0.85), 3)
    expect(deep).toBeGreaterThan(shallow)
  })

  it('menos decks → TC más volátil: 1D concentra menos masa en 0 que 8D', () => {
    const single = probOf(tcDistribution(1, 0.65), 0)
    const eight = probOf(tcDistribution(8, 0.65), 0)
    expect(single).toBeLessThan(eight)
  })

  it('la cola TC ≥ +4 queda bajo el 6% plano de la constante estilizada y cae fuerte con pen corta', () => {
    // La constante vieja asignaba un 6% plano (4%+2%) a TC ≥ +4 sin importar
    // la penetración. La simulación real la pone debajo a 75% y muestra el
    // colapso de la cola cuando el cut card no deja llegar al fondo del shoe.
    const at75 = tailProb(tcDistribution(6, 0.75), 4)
    const at65 = tailProb(tcDistribution(6, 0.65), 4)
    expect(at75).toBeLessThan(0.06)
    expect(at65).toBeLessThan(at75 * 0.7)
  })

  it('penetración fuera de rango se clampa en vez de lanzar', () => {
    expect(() => tcDistribution(6, 0.99)).not.toThrow()
    expect(() => tcDistribution(6, 0.1)).not.toThrow()
    expect(tcDistribution(6, 0.99)).toBe(tcDistribution(6, 0.9))
  })

  it('default penetration es 0.75', () => {
    expect(DEFAULT_PENETRATION).toBe(0.75)
    expect(tcDistribution(6)).toBe(tcDistribution(6, 0.75))
  })
})
