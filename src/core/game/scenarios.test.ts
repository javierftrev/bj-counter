import { describe, it, expect } from 'vitest'
import {
  basicStrategyQuestion,
  deviationQuestion,
  tcQuestion,
  betQuestion,
  drillRng,
  actionLabel,
  collapseForFreshHand,
} from './scenarios'
import { handValue, isPair } from './hand'
import { lookupAction } from '../deviations/deviation-lookup'
import { predefinedSpreads } from '../ramp/bet-spread'

describe('basicStrategyQuestion', () => {
  it('es determinista por seed', () => {
    const rng1 = drillRng(7)
    const rng2 = drillRng(7)
    for (let i = 0; i < 20; i++) {
      const q1 = basicStrategyQuestion(rng1)
      const q2 = basicStrategyQuestion(rng2)
      expect(q1).toEqual(q2)
    }
  })

  it('las cartas generadas cuadran con el contexto declarado', () => {
    const rng = drillRng(42)
    for (let i = 0; i < 200; i++) {
      const q = basicStrategyQuestion(rng)
      const value = handValue(q.playerCards)
      if (q.isPair) {
        expect(isPair(q.playerCards)).toBe(true)
      } else {
        expect(value.total).toBe(q.player)
        expect(value.isSoft).toBe(q.isSoft)
        // Los escenarios hard nunca traen pares accidentales (cambiarían la jugada).
        if (!q.isSoft) expect(isPair(q.playerCards)).toBe(false)
      }
      expect(q.dealer).toBeGreaterThanOrEqual(2)
      expect(q.dealer).toBeLessThanOrEqual(11)
    }
  })

  it('la respuesta correcta es la del lookup a TC 0 sin surrender', () => {
    const rng = drillRng(99)
    for (let i = 0; i < 100; i++) {
      const q = basicStrategyQuestion(rng)
      const expected = lookupAction({
        player: q.player,
        dealer: q.dealer,
        isSoft: q.isSoft,
        isPair: q.isPair,
        trueCount: 0,
        surrenderAllowed: false,
        doubleAfterSplit: true,
      })
      expect(q.correct).toBe(expected)
    }
  })
})

describe('deviationQuestion', () => {
  it('genera escenarios de índices con TC alrededor del threshold', () => {
    const rng = drillRng(5)
    let plays = 0
    let insurances = 0
    for (let i = 0; i < 300; i++) {
      const q = deviationQuestion(rng)
      if (q.kind === 'insurance') {
        insurances++
        expect(q.dealerUp.rank).toBe('A')
        expect(q.correctTake).toBe(q.trueCount >= 3)
      } else {
        plays++
        const expected = lookupAction({
          player: q.player,
          dealer: q.dealer,
          isSoft: q.isSoft,
          isPair: q.isPair,
          trueCount: q.trueCount,
          surrenderAllowed: q.surrenderAllowed,
          doubleAfterSplit: true,
        })
        expect(q.correct).toBe(expected)
      }
    }
    expect(plays).toBeGreaterThan(0)
    expect(insurances).toBeGreaterThan(0)
  })
})

describe('tcQuestion', () => {
  it('la respuesta es floor(RC/decks) — hacia −inf', () => {
    const rng = drillRng(11)
    for (let i = 0; i < 200; i++) {
      const q = tcQuestion(rng)
      expect(q.correct).toBe(Math.floor(q.runningCount / q.decksRemaining))
      expect(q.decksRemaining).toBeGreaterThan(0)
    }
  })
})

describe('betQuestion', () => {
  it('la respuesta es la apuesta del spread al TC sorteado', () => {
    const spread = predefinedSpreads(25).find((s) => s.id === 'preset-1-8')
    if (spread === undefined) throw new Error('missing spread')
    const rng = drillRng(3)
    for (let i = 0; i < 100; i++) {
      const q = betQuestion(rng, spread)
      expect(q.options).toContain(q.correctBet)
      expect(q.trueCount).toBeGreaterThanOrEqual(-3)
      expect(q.trueCount).toBeLessThanOrEqual(6)
    }
  })

  it('el sampling favorece la escalera: mayoría de preguntas en TC ≥ +1, sin perder los negativos', () => {
    const spread = predefinedSpreads(25).find((s) => s.id === 'preset-1-8')
    if (spread === undefined) throw new Error('missing spread')
    const rng = drillRng(77)
    let positive = 0
    let nonPositive = 0
    for (let i = 0; i < 500; i++) {
      const q = betQuestion(rng, spread)
      if (q.trueCount >= 1) positive++
      else nonPositive++
    }
    expect(positive / 500).toBeGreaterThan(0.6)
    expect(nonPositive).toBeGreaterThan(50)
  })
})

describe('labels', () => {
  it('actionLabel y collapseForFreshHand', () => {
    expect(actionLabel('H')).toBe('Hit')
    expect(actionLabel('Dh')).toBe('Double')
    expect(collapseForFreshHand('Ds')).toBe('D')
    expect(collapseForFreshHand('R')).toBe('R')
  })
})
