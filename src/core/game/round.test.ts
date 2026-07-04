import { describe, it, expect } from 'vitest'
import {
  startRound,
  takeInsurance,
  availableActions,
  applyAction,
  playDealer,
  roundResult,
  visibleRunningCount,
  type RoundState,
} from './round'
import type { Shoe } from '../deck/shoe'
import type { Card, Rank } from '../counting/hi-lo'
import { defaultRules, type TableRules } from '../edge/house-edge'

/** Shoe amañado: reparte exactamente estos ranks en orden (P, D-up, P, D-hole, hits…). */
function rigged(...ranks: Rank[]): Shoe {
  const cards: Card[] = ranks.map((rank) => ({ rank, suit: 'spades' as const }))
  return { cards, cardsDealt: 0, originalDeckCount: 6 }
}

const RULES = defaultRules()
const LS_RULES: TableRules = { ...RULES, surrender: 'late' }

function finish(state: RoundState): RoundState {
  return state.phase === 'dealerTurn' ? playDealer(state) : state
}

describe('startRound — deal y fases iniciales', () => {
  it('reparte P, D-up, P, D-hole en ese orden', () => {
    const state = startRound(rigged('5', '7', '9', '8', 'K'), 25, RULES)
    expect(state.hands[0]?.cards.map((c) => c.rank)).toEqual(['5', '9'])
    expect(state.dealerCards.map((c) => c.rank)).toEqual(['7', '8'])
    expect(state.phase).toBe('playerTurn')
    expect(state.dealerHoleRevealed).toBe(false)
  })

  it('con As arriba ofrece insurance antes de jugar', () => {
    const state = startRound(rigged('5', 'A', '9', '7'), 25, RULES)
    expect(state.phase).toBe('insurance')
  })

  it('rechaza apuestas no positivas', () => {
    expect(() => startRound(rigged('5', '7', '9', '8'), 0, RULES)).toThrow()
  })
})

describe('insurance y peek', () => {
  it('dealer con BJ (A arriba): settled, player pierde, insurance paga 2:1', () => {
    const offered = startRound(rigged('5', 'A', '9', 'K'), 20, RULES)
    const state = takeInsurance(offered, true)
    expect(state.phase).toBe('settled')
    expect(state.dealerHoleRevealed).toBe(true)

    const result = roundResult(state)
    expect(result.hands[0]?.outcome).toBe('lose')
    expect(result.insuranceNet).toBe(20) // bet/2 = 10, paga 2:1
    expect(result.net).toBe(0) // −20 + 20
  })

  it('dealer sin BJ: insurance se pierde y la ronda sigue', () => {
    const offered = startRound(rigged('5', 'A', '9', '7'), 20, RULES)
    const state = takeInsurance(offered, true)
    expect(state.phase).toBe('playerTurn')
    const done = finish(applyAction(state, 'stand'))
    expect(roundResult(done).insuranceNet).toBe(-10)
  })

  it('peek con 10 arriba: dealer BJ settled de inmediato, sin insurance', () => {
    const state = startRound(rigged('5', 'K', '9', 'A'), 25, RULES)
    expect(state.phase).toBe('settled')
    expect(roundResult(state).hands[0]?.outcome).toBe('lose')
  })

  it('player natural contra dealer BJ es push', () => {
    const offered = startRound(rigged('A', 'K', 'Q', 'A'), 25, RULES)
    expect(offered.phase).toBe('settled')
    expect(roundResult(offered).net).toBe(0)
    expect(roundResult(offered).hands[0]?.outcome).toBe('push')
  })
})

describe('blackjack del player', () => {
  it('natural paga 3:2', () => {
    const state = startRound(rigged('A', '5', 'K', '7'), 20, RULES)
    expect(state.phase).toBe('settled')
    const result = roundResult(state)
    expect(result.hands[0]?.outcome).toBe('blackjack')
    expect(result.net).toBe(30)
  })

  it('natural paga 6:5 cuando la mesa es 6:5', () => {
    const state = startRound(rigged('A', '5', 'K', '7'), 25, { ...RULES, blackjackPayout: '6:5' })
    expect(roundResult(state).net).toBe(30) // 25 × 1.2
  })
})

describe('availableActions', () => {
  it('mano inicial: hit/stand/double (any 2) y surrender solo con LS', () => {
    const noLs = startRound(rigged('T', '7', '6', '8'), 25, RULES)
    expect(availableActions(noLs)).toEqual(['hit', 'stand', 'double'])

    const ls = startRound(rigged('T', '7', '6', '8'), 25, LS_RULES)
    expect(availableActions(ls)).toContain('surrender')
  })

  it('double 9-11: total 8 no puede, 9 sí, soft 18 no', () => {
    const rules: TableRules = { ...RULES, doublingRestrictions: '9-11' }
    const eight = startRound(rigged('5', '7', '3', '8'), 25, rules)
    expect(availableActions(eight)).not.toContain('double')

    const nine = startRound(rigged('4', '7', '5', '8'), 25, rules)
    expect(availableActions(nine)).toContain('double')

    const softEighteen = startRound(rigged('A', '7', '7', '8'), 25, rules)
    expect(availableActions(softEighteen)).not.toContain('double')
  })

  it('tras pedir carta ya no hay double ni surrender', () => {
    const state = startRound(rigged('2', '7', '3', '8', '4'), 25, LS_RULES)
    const hit = applyAction(state, 'hit')
    expect(availableActions(hit)).toEqual(['hit', 'stand'])
  })

  it('split disponible con par y respeta el límite de manos', () => {
    const rules: TableRules = { ...RULES, resplitLimit: 2 }
    const state = startRound(rigged('8', '6', '8', 'T', '8', '5'), 25, rules)
    expect(availableActions(state)).toContain('split')

    const split = applyAction(state, 'split')
    // 2 manos = límite; la activa vuelve a ser 8,8 pero ya no puede resplitear.
    expect(split.hands).toHaveLength(2)
    expect(availableActions(split)).not.toContain('split')
  })
})

describe('acciones', () => {
  it('hit que revienta resuelve la mano y pasa al dealer', () => {
    const state = startRound(rigged('T', '7', '6', '8', 'K'), 25, RULES)
    const busted = finish(applyAction(state, 'hit'))
    expect(busted.phase).toBe('settled')
    const result = roundResult(busted)
    expect(result.hands[0]?.outcome).toBe('lose')
    expect(result.net).toBe(-25)
  })

  it('hit a 21 se planta solo', () => {
    const state = startRound(rigged('T', '7', '6', '8', '5', '2'), 25, RULES)
    const at21 = applyAction(state, 'hit')
    expect(at21.hands[0]?.isResolved).toBe(true)
    expect(at21.phase).toBe('dealerTurn')
  })

  it('double: duplica bet, una carta y termina la mano', () => {
    const state = startRound(rigged('5', '9', '6', '7', 'T', '4'), 25, RULES)
    const doubled = applyAction(state, 'double')
    expect(doubled.hands[0]?.bet).toBe(50)
    expect(doubled.hands[0]?.cards).toHaveLength(3)
    expect(doubled.hands[0]?.isDoubled).toBe(true)
    const done = finish(doubled)
    // Player 5+6+T=21, dealer 9+7=16 → pide 4 → 20. Win doblado.
    expect(roundResult(done).net).toBe(50)
  })

  it('surrender pierde media apuesta', () => {
    const state = startRound(rigged('T', 'Q', '6', '8'), 30, LS_RULES)
    const done = finish(applyAction(state, 'surrender'))
    const result = roundResult(done)
    expect(result.hands[0]?.outcome).toBe('surrender')
    expect(result.net).toBe(-15)
  })
})

describe('splits', () => {
  it('split reparte segunda carta a cada mano al activarse', () => {
    // P 8,8 vs 6; tras split: mano A recibe 3 (11), mano B recibe T (18).
    const state = startRound(rigged('8', '6', '8', 'T', '3', 'T', '2', '9'), 25, RULES)
    const split = applyAction(state, 'split')
    expect(split.hands).toHaveLength(2)
    expect(split.hands[0]?.cards.map((c) => c.rank)).toEqual(['8', '3'])
    expect(split.activeHandIndex).toBe(0)
    expect(split.hands[0]?.isFromSplit).toBe(true)

    const standFirst = applyAction(split, 'stand')
    expect(standFirst.hands[1]?.cards.map((c) => c.rank)).toEqual(['8', 'T'])
    expect(standFirst.activeHandIndex).toBe(1)
  })

  it('21 de dos cartas tras split NO es blackjack (paga 1:1)', () => {
    // P A,A vs 9 con HSA off: cada as recibe UNA carta y queda resuelto.
    const state = startRound(rigged('A', '9', 'A', '5', 'K', 'Q', '4', '3'), 25, RULES)
    const split = applyAction(state, 'split')
    expect(split.hands[0]?.cards.map((c) => c.rank)).toEqual(['A', 'K'])
    expect(split.hands[0]?.isResolved).toBe(true)
    expect(split.hands[1]?.isResolved).toBe(true)
    expect(split.phase).toBe('dealerTurn')

    const done = playDealer(split)
    // Dealer 9,5 → pide 4 → 18. Ambas manos 21 ganan 1:1 (no 1.5).
    expect(roundResult(done).net).toBe(50)
  })

  it('DAS off: no hay double tras split', () => {
    const rules: TableRules = { ...RULES, doubleAfterSplit: false }
    const state = startRound(rigged('8', '6', '8', 'T', '3', '2'), 25, rules)
    const split = applyAction(state, 'split')
    expect(availableActions(split)).not.toContain('double')
  })

  it('resplit de ases requiere resplitAces', () => {
    const noRsa = startRound(rigged('A', '9', 'A', '5', 'A', '7', 'K'), 25, RULES)
    const splitNoRsa = applyAction(noRsa, 'split')
    // Mano activa quedó A,A de nuevo pero con HSA off se auto-resolvió con 1 carta…
    // así que el resplit ni se pregunta. Verificamos con hitSplitAces=true.
    expect(splitNoRsa.hands.every((h) => h.isResolved)).toBe(true)

    const rsaRules: TableRules = { ...RULES, resplitAces: true, hitSplitAces: true }
    const rsa = startRound(rigged('A', '9', 'A', '5', 'A', '7', 'K', '2', '3'), 25, rsaRules)
    const splitRsa = applyAction(rsa, 'split')
    expect(splitRsa.hands[0]?.cards.map((c) => c.rank)).toEqual(['A', 'A'])
    expect(availableActions(splitRsa)).toContain('split')
  })
})

describe('playDealer', () => {
  it('S17: el dealer se planta en soft 17', () => {
    const state = startRound(rigged('T', 'A', '9', '6'), 25, { ...RULES, protectionVsDealerBJ: true })
    // A arriba → insurance; no tomamos.
    const playing = takeInsurance(state, false)
    const done = finish(applyAction(playing, 'stand'))
    expect(done.dealerCards).toHaveLength(2)
    // Player 19 vs soft 17 → win.
    expect(roundResult(done).net).toBe(25)
  })

  it('H17: el dealer pide en soft 17', () => {
    const rules: TableRules = { ...RULES, dealerSoft17: 'hit' }
    const state = takeInsurance(startRound(rigged('T', 'A', '9', '6', 'K'), 25, rules), false)
    const done = finish(applyAction(state, 'stand'))
    expect(done.dealerCards).toHaveLength(3)
    // Dealer A,6 → K → 17 duro. Player 19 win.
    expect(roundResult(done).net).toBe(25)
  })

  it('si todas las manos murieron, revela el hole sin pedir cartas', () => {
    const state = startRound(rigged('T', '7', '6', '2', 'K'), 25, RULES)
    const done = finish(applyAction(state, 'hit')) // 16 + K = bust
    expect(done.dealerCards).toHaveLength(2)
    expect(done.dealerHoleRevealed).toBe(true)
  })

  it('dealer bust paga a todas las manos vivas', () => {
    // Player 12 stand; dealer T,6 → pide K → 26 bust.
    const state = startRound(rigged('T', 'T', '2', '6', 'K'), 25, RULES)
    const done = finish(applyAction(state, 'stand'))
    expect(roundResult(done).hands[0]?.outcome).toBe('win')
  })

  it('empate exacto es push', () => {
    const state = startRound(rigged('T', 'T', '9', '9'), 25, RULES)
    const done = finish(applyAction(state, 'stand'))
    expect(roundResult(done).hands[0]?.outcome).toBe('push')
    expect(roundResult(done).net).toBe(0)
  })
})

describe('visibleRunningCount', () => {
  it('excluye el hole hasta que se revela', () => {
    // P 5,9 (+1, 0) · D-up K (−1) · hole 2 (+1 oculto) · dealer pide 8 (0)
    const state = startRound(rigged('5', 'K', '9', '2', '8', 'T'), 25, RULES)
    expect(visibleRunningCount(state)).toBe(0)

    const done = finish(applyAction(state, 'stand'))
    expect(done.dealerHoleRevealed).toBe(true)
    // Hole 2 (+1) y hit 8 (0) ahora cuentan: 0 + 1 + 0 = 1.
    expect(visibleRunningCount(done)).toBe(1)
  })
})
