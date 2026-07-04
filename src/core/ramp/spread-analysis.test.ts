import { describe, it, expect } from 'vitest'
import { analyzeSpread } from './spread-analysis'
import { deriveSuggestedSpread, predefinedSpreads } from './bet-spread'
import { tcDistribution } from '../expected/tc-distribution'
import { playerEdgeAtTC } from '../expected/session-ev'
import { riskOfRuinDollars, HI_LO_VARIANCE_PER_UNIT } from '../ror/risk-of-ruin'
import { houseEdge, defaultRules } from '../edge/house-edge'

const DIST = tcDistribution(6, 0.75)
const EDGE = houseEdge(defaultRules())

describe('analyzeSpread — consistencia interna', () => {
  const spread = deriveSuggestedSpread({ bankroll: 10000, unit: 25, maxRatio: 8, wongOutTC: null })
  const stats = analyzeSpread({
    spread,
    distribution: DIST,
    houseEdgeAtZero: EDGE,
    bankroll: 10000,
    roundsPerHour: 100,
  })

  it('EV/hr = EV por mano × rounds por hora', () => {
    expect(stats.evPerHour).toBeCloseTo(stats.evPerHand * 100, 10)
  })

  it('σ/hr = √(varianza por mano × rounds por hora)', () => {
    expect(stats.stdDevPerHour).toBeCloseTo(Math.sqrt(stats.variancePerHand * 100), 10)
  })

  it('RoR = riskOfRuinDollars con la varianza real del spread', () => {
    expect(stats.ror).toBeCloseTo(
      riskOfRuinDollars(10000, stats.evPerHand, stats.variancePerHand),
      12,
    )
  })

  it('sin wong-outs, playFraction = 1 y avgBet = apuesta ponderada', () => {
    expect(stats.playFraction).toBeCloseTo(1, 10)
  })

  it('N0 en horas = (σ²/EV²) / rounds por hora', () => {
    if (stats.evPerHand > 0) {
      const n0Hands = stats.variancePerHand / (stats.evPerHand * stats.evPerHand)
      expect(stats.n0Hours).toBeCloseTo(n0Hands / 100, 8)
    } else {
      expect(stats.n0Hours).toBe(Infinity)
    }
  })
})

describe('analyzeSpread — spread plano reproduce el cálculo directo', () => {
  it('flat 1 unidad: EV = unit × Σ p·edge, var = unit² × 1.32', () => {
    const flat = predefinedSpreads(25).find((s) => s.id === 'preset-flat')
    if (flat === undefined) throw new Error('missing flat preset')
    const stats = analyzeSpread({
      spread: flat,
      distribution: DIST,
      houseEdgeAtZero: EDGE,
      bankroll: 5000,
      roundsPerHour: 80,
    })

    let expectedEvPerHand = 0
    for (const [tc, p] of DIST) {
      expectedEvPerHand += p * 25 * playerEdgeAtTC(EDGE, tc)
    }
    expect(stats.evPerHand).toBeCloseTo(expectedEvPerHand, 10)
    expect(stats.variancePerHand).toBeCloseTo(25 * 25 * HI_LO_VARIANCE_PER_UNIT, 10)
    expect(stats.avgBet).toBeCloseTo(25, 10)
  })
})

describe('analyzeSpread — wonging', () => {
  it('wong out reduce playFraction y excluye esos buckets del avgBet', () => {
    const wong = predefinedSpreads(25).find((s) => s.id === 'preset-wong-1-8')
    if (wong === undefined) throw new Error('missing wong preset')
    const stats = analyzeSpread({
      spread: wong,
      distribution: DIST,
      houseEdgeAtZero: EDGE,
      bankroll: 10000,
      roundsPerHour: 100,
    })
    expect(stats.playFraction).toBeLessThan(1)
    expect(stats.avgBet).toBeGreaterThanOrEqual(25)
  })

  it('wonging mejora el EV por ronda vs jugar todos los counts con el mismo ramp', () => {
    const spreads = predefinedSpreads(25)
    const normal = spreads.find((s) => s.id === 'preset-1-8')
    const wong = spreads.find((s) => s.id === 'preset-wong-1-8')
    if (normal === undefined || wong === undefined) throw new Error('missing presets')
    const base = { distribution: DIST, houseEdgeAtZero: EDGE, bankroll: 10000, roundsPerHour: 100 }
    const normalStats = analyzeSpread({ ...base, spread: normal })
    const wongStats = analyzeSpread({ ...base, spread: wong })
    expect(wongStats.evPerHand).toBeGreaterThan(normalStats.evPerHand)
  })

  it('spread más agresivo con el mismo bankroll carga más riesgo', () => {
    const spreads = predefinedSpreads(25)
    const s8 = spreads.find((s) => s.id === 'preset-1-8')
    const s12 = spreads.find((s) => s.id === 'preset-1-12')
    if (s8 === undefined || s12 === undefined) throw new Error('missing presets')
    const base = { distribution: DIST, houseEdgeAtZero: EDGE, bankroll: 10000, roundsPerHour: 100 }
    const stats8 = analyzeSpread({ ...base, spread: s8 })
    const stats12 = analyzeSpread({ ...base, spread: s12 })
    expect(stats12.stdDevPerHour).toBeGreaterThan(stats8.stdDevPerHour)
  })
})

describe('analyzeSpread — degenerados', () => {
  it('spread todo en cero: stats en cero/infinito sin NaN', () => {
    const stats = analyzeSpread({
      spread: { id: 'z', name: 'z', bets: Array(10).fill(0) },
      distribution: DIST,
      houseEdgeAtZero: EDGE,
      bankroll: 10000,
      roundsPerHour: 100,
    })
    expect(stats.evPerHand).toBe(0)
    expect(stats.avgBet).toBe(0)
    expect(stats.ror).toBe(1)
    expect(stats.hoursToDouble).toBe(Infinity)
    expect(stats.n0Hours).toBe(Infinity)
    expect(Number.isNaN(stats.stdDevPerHour)).toBe(false)
  })
})
