import { describe, it, expect } from 'vitest'
import { normalCdf, tripRuinProbability, recommendedTripBankroll } from './trip-risk'
import { riskOfRuinDollars } from './risk-of-ruin'
import { makeGaussian } from '../random/rng'

describe('normalCdf', () => {
  it('valores canónicos', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 7)
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 4)
    expect(normalCdf(-1.959964)).toBeCloseTo(0.025, 4)
    expect(normalCdf(1)).toBeCloseTo(0.841345, 4)
    expect(normalCdf(6)).toBeCloseTo(1, 6)
  })

  it('simetría: Φ(z) + Φ(−z) = 1', () => {
    for (const z of [0.3, 1.1, 2.5, 4]) {
      expect(normalCdf(z) + normalCdf(-z)).toBeCloseTo(1, 7)
    }
  })
})

describe('tripRuinProbability — casos límite', () => {
  const base = { evPerHand: 0.5, variancePerHand: 3300, hands: 1000 }

  it('bankroll 0 o negativo → ruina segura', () => {
    expect(tripRuinProbability({ ...base, tripBankroll: 0 })).toBe(1)
    expect(tripRuinProbability({ ...base, tripBankroll: -5 })).toBe(1)
  })

  it('cero manos → sin riesgo', () => {
    expect(tripRuinProbability({ ...base, hands: 0, tripBankroll: 1000 })).toBe(0)
  })

  it('varianza cero: ruina sólo si el drift negativo consume el bankroll', () => {
    expect(
      tripRuinProbability({ tripBankroll: 100, evPerHand: -1, variancePerHand: 0, hands: 200 }),
    ).toBe(1)
    expect(
      tripRuinProbability({ tripBankroll: 100, evPerHand: 1, variancePerHand: 0, hands: 200 }),
    ).toBe(0)
  })

  it('drift cero: P = 2Φ(−B/(σ√N)) exacto por reflexión', () => {
    const B = 500
    const variance = 900
    const hands = 400
    const expected = 2 * normalCdf(-B / Math.sqrt(variance * hands))
    expect(
      tripRuinProbability({ tripBankroll: B, evPerHand: 0, variancePerHand: variance, hands }),
    ).toBeCloseTo(expected, 8)
  })

  it('resultado siempre en [0, 1], incluso con drift muy negativo', () => {
    const p = tripRuinProbability({
      tripBankroll: 10000,
      evPerHand: -50,
      variancePerHand: 100,
      hands: 100000,
    })
    expect(p).toBeGreaterThanOrEqual(0)
    expect(p).toBeLessThanOrEqual(1)
    expect(Number.isNaN(p)).toBe(false)
  })
})

describe('tripRuinProbability — propiedades', () => {
  const base = { evPerHand: 0.3, variancePerHand: 2000, hands: 2000 }

  it('más manos → más o igual riesgo (exposición acumulada)', () => {
    const short = tripRuinProbability({ ...base, tripBankroll: 2000, hands: 500 })
    const long = tripRuinProbability({ ...base, tripBankroll: 2000, hands: 5000 })
    expect(long).toBeGreaterThanOrEqual(short)
  })

  it('más bankroll → menos riesgo', () => {
    const thin = tripRuinProbability({ ...base, tripBankroll: 1000 })
    const fat = tripRuinProbability({ ...base, tripBankroll: 5000 })
    expect(fat).toBeLessThan(thin)
  })

  it('con μ > 0 y N → ∞ converge al RoR de horizonte infinito', () => {
    const mu = 0.5
    const variance = 3300
    const B = 8000
    const infinite = riskOfRuinDollars(B, mu, variance)
    const longTrip = tripRuinProbability({
      tripBankroll: B,
      evPerHand: mu,
      variancePerHand: variance,
      hands: 1e9,
    })
    expect(longTrip).toBeCloseTo(infinite, 6)
  })

  it('drift muy negativo con horizonte largo → ruina casi segura', () => {
    const p = tripRuinProbability({
      tripBankroll: 500,
      evPerHand: -2,
      variancePerHand: 1000,
      hands: 10000,
    })
    expect(p).toBeGreaterThan(0.999)
  })
})

describe('tripRuinProbability — verificación Monte Carlo independiente', () => {
  // MC mano a mano. El proceso real es discreto: la barrera sólo se observa
  // al cierre de cada mano, así que un path puede "cruzar y volver" dentro de
  // lo que el browniano continuo contaría como ruina. Por eso la fórmula de
  // reflexión queda LIGERAMENTE por encima del MC discreto (~1-2% absoluto) —
  // conservadora del lado correcto para planear un trip. Los asserts fijan
  // tanto la cercanía como esa dirección del sesgo.
  function monteCarloRuin(
    seed: number,
    paths: number,
    opts: { tripBankroll: number; evPerHand: number; variancePerHand: number; hands: number },
  ): number {
    const gauss = makeGaussian(seed)
    const sd = Math.sqrt(opts.variancePerHand)
    let ruined = 0
    for (let p = 0; p < paths; p++) {
      let bank = opts.tripBankroll
      for (let s = 0; s < opts.hands; s++) {
        bank += opts.evPerHand + sd * gauss()
        if (bank <= 0) {
          ruined++
          break
        }
      }
    }
    return ruined / paths
  }

  it('la fórmula de reflexión coincide con la simulación y queda del lado conservador (μ > 0)', () => {
    const opts = { tripBankroll: 2000, evPerHand: 0.5, variancePerHand: 3300, hands: 2000 }
    const analytic = tripRuinProbability(opts)
    const simulated = monteCarloRuin(777, 8000, opts)
    expect(Math.abs(analytic - simulated)).toBeLessThan(0.03)
    expect(analytic).toBeGreaterThan(simulated - 0.01)
  })

  it('la fórmula coincide con la simulación (μ = 0)', () => {
    const opts = { tripBankroll: 1500, evPerHand: 0, variancePerHand: 2500, hands: 1500 }
    const analytic = tripRuinProbability(opts)
    const simulated = monteCarloRuin(4242, 8000, opts)
    expect(Math.abs(analytic - simulated)).toBeLessThan(0.03)
    expect(analytic).toBeGreaterThan(simulated - 0.01)
  })
})

describe('recommendedTripBankroll', () => {
  const base = { evPerHand: 0.5, variancePerHand: 3300, hands: 1000, maxBankroll: 50000 }

  it('el bankroll recomendado deja el riesgo en o bajo el objetivo', () => {
    const recommended = recommendedTripBankroll({ ...base, targetRisk: 0.05 })
    expect(recommended).not.toBeNull()
    if (recommended !== null) {
      const risk = tripRuinProbability({
        tripBankroll: recommended,
        evPerHand: base.evPerHand,
        variancePerHand: base.variancePerHand,
        hands: base.hands,
      })
      expect(risk).toBeLessThanOrEqual(0.05 + 1e-9)
      // Y es mínimo: un 2% menos de cash ya excede el objetivo.
      const riskBelow = tripRuinProbability({
        tripBankroll: recommended * 0.98,
        evPerHand: base.evPerHand,
        variancePerHand: base.variancePerHand,
        hands: base.hands,
      })
      expect(riskBelow).toBeGreaterThan(0.05)
    }
  })

  it('riesgo objetivo más estricto exige más cash', () => {
    const at10 = recommendedTripBankroll({ ...base, targetRisk: 0.1 })
    const at2 = recommendedTripBankroll({ ...base, targetRisk: 0.02 })
    expect(at10).not.toBeNull()
    expect(at2).not.toBeNull()
    if (at10 !== null && at2 !== null) {
      expect(at2).toBeGreaterThan(at10)
    }
  })

  it('devuelve null cuando ni el bankroll máximo alcanza el objetivo', () => {
    const impossible = recommendedTripBankroll({
      targetRisk: 0.01,
      evPerHand: -1,
      variancePerHand: 5000,
      hands: 10000,
      maxBankroll: 1000,
    })
    expect(impossible).toBeNull()
  })

  it('inputs degenerados devuelven null', () => {
    expect(recommendedTripBankroll({ ...base, targetRisk: 0 })).toBeNull()
    expect(recommendedTripBankroll({ ...base, targetRisk: 1 })).toBeNull()
    expect(recommendedTripBankroll({ ...base, targetRisk: 0.05, maxBankroll: 0 })).toBeNull()
  })
})
