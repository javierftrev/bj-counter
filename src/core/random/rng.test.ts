import { describe, it, expect } from 'vitest'
import { mulberry32, makeGaussian } from './rng'

describe('mulberry32', () => {
  it('es determinista por seed', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    for (let i = 0; i < 100; i++) {
      expect(a()).toBe(b())
    }
  })

  it('valores en [0, 1)', () => {
    const rng = mulberry32(7)
    for (let i = 0; i < 1000; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('seeds distintos divergen', () => {
    const a = mulberry32(1)()
    const b = mulberry32(2)()
    expect(a).not.toBe(b)
  })
})

describe('makeGaussian', () => {
  it('es determinista por seed', () => {
    const a = makeGaussian(99)
    const b = makeGaussian(99)
    for (let i = 0; i < 50; i++) {
      expect(a()).toBe(b())
    }
  })

  it('media ≈ 0 y desviación ≈ 1 sobre 100k draws', () => {
    const gauss = makeGaussian(20260704)
    const n = 100_000
    let sum = 0
    let sumSq = 0
    for (let i = 0; i < n; i++) {
      const v = gauss()
      sum += v
      sumSq += v * v
    }
    const mean = sum / n
    const sd = Math.sqrt(sumSq / n - mean * mean)
    expect(Math.abs(mean)).toBeLessThan(0.01)
    expect(sd).toBeGreaterThan(0.99)
    expect(sd).toBeLessThan(1.01)
  })

  it('produce valores fuera de ±2σ con la frecuencia esperada (~4.6%)', () => {
    const gauss = makeGaussian(1234)
    const n = 50_000
    let outliers = 0
    for (let i = 0; i < n; i++) {
      if (Math.abs(gauss()) > 2) outliers++
    }
    const rate = outliers / n
    expect(rate).toBeGreaterThan(0.035)
    expect(rate).toBeLessThan(0.056)
  })
})
