import { describe, it, expect } from 'vitest'
import { startRound, applyAction, takeInsurance } from './round'
import { evaluateDecision, recommendedAction, recommendedBasicAction, evaluateInsurance } from './coach'
import type { Shoe } from '../deck/shoe'
import type { Card, Rank } from '../counting/hi-lo'
import { defaultRules, type TableRules } from '../edge/house-edge'

function rigged(...ranks: Rank[]): Shoe {
  const cards: Card[] = ranks.map((rank) => ({ rank, suit: 'spades' as const }))
  return { cards, cardsDealt: 0, originalDeckCount: 6 }
}

const RULES = defaultRules()
const LS_RULES: TableRules = { ...RULES, surrender: 'late' }

describe('recommendedAction / evaluateDecision', () => {
  it('16 vs T sin surrender: hit bajo TC 0, stand (I18) desde TC 0', () => {
    const state = startRound(rigged('T', 'K', '6', '5'), 25, RULES)
    expect(recommendedAction(state, -1)).toBe('hit')
    expect(recommendedAction(state, 0)).toBe('stand')
  })

  it('16 vs T con surrender: la correcta es surrender a cualquier TC', () => {
    const state = startRound(rigged('T', 'K', '6', '5'), 25, LS_RULES)
    expect(recommendedAction(state, -2)).toBe('surrender')
    expect(recommendedAction(state, 4)).toBe('surrender')
  })

  it('tras pedir carta, R/D colapsan a la acción disponible', () => {
    // 8 + 4 = 12 vs T… hit deja 3 cartas: 16 vs T. Sin double/surrender ya.
    const state = startRound(rigged('8', 'K', '4', '5', '4'), 25, LS_RULES)
    const after = applyAction(state, 'hit') // 12 + 4 = 16, 3 cartas
    expect(recommendedAction(after, 5)).toBe('stand') // I18 16vT ≥0… con 3 cartas sin surrender → stand
    expect(recommendedAction(after, -3)).toBe('hit')
  })

  it('11 vs 6: double si se puede, y evaluateDecision detecta el error', () => {
    const state = startRound(rigged('6', '6', '5', 'T'), 25, RULES)
    const evaluated = evaluateDecision(state, 'hit', 0)
    expect(evaluated.correct).toBe('double')
    expect(evaluated.isCorrect).toBe(false)
    expect(evaluated.deviationApplied).toBe(false)
  })

  it('deviationApplied marca cuando el TC cambia la jugada', () => {
    // 10 vs T a TC +4 → doblar (I18); basic dice hit.
    const state = startRound(rigged('6', 'K', '4', '5'), 25, RULES)
    const evaluated = evaluateDecision(state, 'double', 4)
    expect(evaluated.correct).toBe('double')
    expect(evaluated.basic).toBe('hit')
    expect(evaluated.deviationApplied).toBe(true)
    expect(evaluated.isCorrect).toBe(true)
  })

  it('par de 8s con split disponible se juega como par', () => {
    const state = startRound(rigged('8', '6', '8', 'T'), 25, RULES)
    expect(recommendedBasicAction(state)).toBe('split')
  })

  it('par que ya no puede resplitearse se juega por total', () => {
    const rules: TableRules = { ...RULES, resplitLimit: 2 }
    const state = startRound(rigged('8', '7', '8', 'T', '8', '3'), 25, rules)
    const split = applyAction(state, 'split')
    // La activa es 8,8 otra vez pero el límite impide split → hard 16 vs 7 → hit.
    expect(recommendedBasicAction(split)).toBe('hit')
  })
})

describe('evaluateInsurance', () => {
  it('toma el seguro sólo a TC ≥ +3', () => {
    expect(evaluateInsurance(true, 3).isCorrect).toBe(true)
    expect(evaluateInsurance(true, 2).isCorrect).toBe(false)
    expect(evaluateInsurance(false, 2).isCorrect).toBe(true)
    expect(evaluateInsurance(false, 5).isCorrect).toBe(false)
  })

  it('se integra con el flujo de insurance del round', () => {
    const offered = startRound(rigged('5', 'A', '9', '7'), 20, RULES)
    expect(offered.phase).toBe('insurance')
    const declined = takeInsurance(offered, false)
    expect(declined.insuranceBet).toBe(0)
  })
})
