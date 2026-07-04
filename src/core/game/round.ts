import type { Card } from '../counting/hi-lo'
import { hiLoValue } from '../counting/hi-lo'
import type { Shoe } from '../deck/shoe'
import { dealCard } from '../deck/shoe'
import type { TableRules } from '../edge/house-edge'
import { handValue, isBlackjack, isBust, isPair, cardValue } from './hand'

/**
 * Máquina de estados inmutable de UNA ronda de blackjack. Cada transición
 * devuelve un RoundState nuevo; el shoe avanza dentro del estado.
 *
 * Convenciones (documentadas, estilo US):
 *  - El deal es P, dealer-up, P, dealer-hole. El hole vive en dealerCards[1]
 *    desde el inicio pero `dealerHoleRevealed` controla su visibilidad — el
 *    running count visible (visibleRunningCount) lo excluye hasta revelarse.
 *  - El engine juega SIEMPRE con peek US-style: con As o 10 arriba, el dealer
 *    checa blackjack antes del turno del player. `protectionVsDealerBJ=false`
 *    (ENHC) afecta el house edge del modelo, no el flujo del trainer.
 *  - Insurance se ofrece con As arriba, cuesta bet/2 y paga 2:1.
 *  - 21 de dos cartas tras split NO es blackjack (paga 1:1).
 *  - Split de ases sin hitSplitAces: una carta por mano y quedan resueltas.
 *  - Restricción de double (9-11 / 10-11) sobre el total de las 2 cartas.
 *  - Surrender: late, solo con la mano inicial de 2 cartas y sin splits.
 */

export type RoundPhase = 'insurance' | 'playerTurn' | 'dealerTurn' | 'settled'
export type PlayerAction = 'hit' | 'stand' | 'double' | 'split' | 'surrender'

export interface PlayerHandState {
  readonly cards: readonly Card[]
  readonly bet: number
  readonly isDoubled: boolean
  readonly isSurrendered: boolean
  readonly isFromSplit: boolean
  readonly isSplitAces: boolean
  readonly isResolved: boolean
}

export interface RoundState {
  readonly shoe: Shoe
  readonly rules: TableRules
  readonly phase: RoundPhase
  readonly dealerCards: readonly Card[]
  readonly dealerHoleRevealed: boolean
  readonly hands: readonly PlayerHandState[]
  readonly activeHandIndex: number
  readonly insuranceBet: number
}

export interface HandResult {
  readonly outcome: 'blackjack' | 'win' | 'push' | 'lose' | 'surrender'
  readonly net: number
}

export interface RoundResult {
  readonly hands: readonly HandResult[]
  readonly insuranceNet: number
  readonly net: number
}

function makeHand(cards: readonly Card[], bet: number): PlayerHandState {
  return {
    cards,
    bet,
    isDoubled: false,
    isSurrendered: false,
    isFromSplit: false,
    isSplitAces: false,
    isResolved: false,
  }
}

function dealerUp(state: RoundState): Card {
  const up = state.dealerCards[0]
  if (up === undefined) throw new Error('Round has no dealer upcard')
  return up
}

function dealerHasBlackjack(state: RoundState): boolean {
  return isBlackjack(state.dealerCards.slice(0, 2))
}

export function startRound(shoe: Shoe, bet: number, rules: TableRules): RoundState {
  if (bet <= 0) throw new Error('Bet must be positive')

  const d1 = dealCard(shoe)
  const d2 = dealCard(d1.shoe)
  const d3 = dealCard(d2.shoe)
  const d4 = dealCard(d3.shoe)

  const state: RoundState = {
    shoe: d4.shoe,
    rules,
    phase: 'playerTurn',
    dealerCards: [d2.card, d4.card],
    dealerHoleRevealed: false,
    hands: [makeHand([d1.card, d3.card], bet)],
    activeHandIndex: 0,
    insuranceBet: 0,
  }

  if (d2.card.rank === 'A') {
    return { ...state, phase: 'insurance' }
  }
  return resolvePeek(state)
}

export function takeInsurance(state: RoundState, take: boolean): RoundState {
  if (state.phase !== 'insurance') throw new Error('Insurance is not being offered')
  const baseBet = state.hands[0]?.bet ?? 0
  return resolvePeek({
    ...state,
    phase: 'playerTurn',
    insuranceBet: take ? baseBet / 2 : 0,
  })
}

function resolvePeek(state: RoundState): RoundState {
  const upValue = cardValue(dealerUp(state).rank)
  const peeks = upValue === 10 || upValue === 11

  if (peeks && dealerHasBlackjack(state)) {
    return {
      ...state,
      phase: 'settled',
      dealerHoleRevealed: true,
      hands: state.hands.map((h) => ({ ...h, isResolved: true })),
    }
  }

  const only = state.hands[0]
  if (only !== undefined && state.hands.length === 1 && isBlackjack(only.cards)) {
    // Natural del player, dealer sin BJ: se paga de inmediato.
    return {
      ...state,
      phase: 'settled',
      dealerHoleRevealed: true,
      hands: [{ ...only, isResolved: true }],
    }
  }

  return { ...state, phase: 'playerTurn' }
}

function activeHand(state: RoundState): PlayerHandState {
  const hand = state.hands[state.activeHandIndex]
  if (hand === undefined) throw new Error('No active hand')
  return hand
}

export function availableActions(state: RoundState): readonly PlayerAction[] {
  if (state.phase !== 'playerTurn') return []
  const hand = activeHand(state)
  if (hand.isResolved) return []

  const actions: PlayerAction[] = ['hit', 'stand']
  const twoCards = hand.cards.length === 2
  const { total } = handValue(hand.cards)

  const doubleAllowedByTotal =
    state.rules.doublingRestrictions === 'any'
      ? true
      : state.rules.doublingRestrictions === '9-11'
        ? total >= 9 && total <= 11
        : total >= 10 && total <= 11
  const doubleAllowedBySplit = hand.isFromSplit ? state.rules.doubleAfterSplit : true
  if (twoCards && !hand.isSplitAces && doubleAllowedByTotal && doubleAllowedBySplit) {
    actions.push('double')
  }

  if (twoCards && isPair(hand.cards) && state.hands.length < state.rules.resplitLimit) {
    const isAces = hand.cards[0]?.rank === 'A'
    const acesAllowed = !isAces || !hand.isFromSplit || state.rules.resplitAces
    if (acesAllowed) actions.push('split')
  }

  if (
    state.rules.surrender === 'late' &&
    twoCards &&
    !hand.isFromSplit &&
    state.hands.length === 1
  ) {
    actions.push('surrender')
  }

  return actions
}

/** Marca la mano activa como resuelta y avanza a la siguiente (o al dealer). */
function resolveActive(state: RoundState, patch: Partial<PlayerHandState>): RoundState {
  const hands = state.hands.map((h, i) =>
    i === state.activeHandIndex ? { ...h, ...patch, isResolved: true } : h,
  )
  return advance({ ...state, hands })
}

/**
 * Avanza al siguiente índice pendiente. Las manos recién creadas por split
 * tienen 1 carta: reciben la segunda al activarse (y se auto-resuelven si son
 * split de ases sin hit, o si llegan a 21).
 */
function advance(state: RoundState): RoundState {
  let current = state
  for (let i = 0; i < current.hands.length; i++) {
    const hand = current.hands[i]
    if (hand === undefined || hand.isResolved) continue

    if (hand.cards.length === 1) {
      const dealt = dealCard(current.shoe)
      const cards = [...hand.cards, dealt.card]
      const autoResolve =
        (hand.isSplitAces && !current.rules.hitSplitAces) || handValue(cards).total === 21
      const hands = current.hands.map((h, j) =>
        j === i ? { ...h, cards, isResolved: autoResolve } : h,
      )
      current = { ...current, shoe: dealt.shoe, hands }
      if (!autoResolve) {
        return { ...current, activeHandIndex: i, phase: 'playerTurn' }
      }
      continue
    }

    return { ...current, activeHandIndex: i, phase: 'playerTurn' }
  }
  return { ...current, phase: 'dealerTurn' }
}

export function applyAction(state: RoundState, action: PlayerAction): RoundState {
  if (state.phase !== 'playerTurn') throw new Error(`Cannot act during phase ${state.phase}`)
  if (!availableActions(state).includes(action)) {
    throw new Error(`Action ${action} is not available`)
  }
  const hand = activeHand(state)

  switch (action) {
    case 'hit': {
      const dealt = dealCard(state.shoe)
      const cards = [...hand.cards, dealt.card]
      const { total } = handValue(cards)
      const hands = state.hands.map((h, i) =>
        i === state.activeHandIndex ? { ...h, cards } : h,
      )
      const next = { ...state, shoe: dealt.shoe, hands }
      if (total >= 21) {
        return resolveActive(next, {})
      }
      return next
    }

    case 'stand':
      return resolveActive(state, {})

    case 'double': {
      const dealt = dealCard(state.shoe)
      const cards = [...hand.cards, dealt.card]
      return resolveActive(
        { ...state, shoe: dealt.shoe },
        { cards, bet: hand.bet * 2, isDoubled: true },
      )
    }

    case 'surrender':
      return resolveActive(state, { isSurrendered: true })

    case 'split': {
      const [c1, c2] = hand.cards
      if (c1 === undefined || c2 === undefined) throw new Error('Split requires two cards')
      const isAces = c1.rank === 'A'
      const splitBase: PlayerHandState = {
        ...hand,
        isFromSplit: true,
        isSplitAces: isAces,
        isResolved: false,
      }
      const hands: PlayerHandState[] = []
      state.hands.forEach((h, i) => {
        if (i !== state.activeHandIndex) {
          hands.push(h)
          return
        }
        hands.push({ ...splitBase, cards: [c1] })
        hands.push({ ...splitBase, cards: [c2] })
      })
      return advance({ ...state, hands, activeHandIndex: state.activeHandIndex })
    }
  }
}

/**
 * Turno del dealer: revela el hole siempre (cuenta para el RC) y pide solo si
 * queda al menos una mano viva que cobrar/pagar.
 */
export function playDealer(state: RoundState): RoundState {
  if (state.phase !== 'dealerTurn') throw new Error(`Cannot play dealer during ${state.phase}`)

  const anyLive = state.hands.some(
    (h) => !h.isSurrendered && !isBust(h.cards),
  )

  let shoe = state.shoe
  let dealerCards = state.dealerCards
  if (anyLive) {
    for (;;) {
      const { total, isSoft } = handValue(dealerCards)
      const mustHit =
        total < 17 || (total === 17 && isSoft && state.rules.dealerSoft17 === 'hit')
      if (!mustHit) break
      const dealt = dealCard(shoe)
      shoe = dealt.shoe
      dealerCards = [...dealerCards, dealt.card]
    }
  }

  return {
    ...state,
    shoe,
    dealerCards,
    dealerHoleRevealed: true,
    phase: 'settled',
  }
}

export function roundResult(state: RoundState): RoundResult {
  if (state.phase !== 'settled') throw new Error('Round is not settled yet')

  const dealerBJ = dealerHasBlackjack(state)
  const dealerTotal = handValue(state.dealerCards).total
  const dealerBusted = dealerTotal > 21
  const bjMultiplier = state.rules.blackjackPayout === '3:2' ? 1.5 : 1.2

  const hands: HandResult[] = state.hands.map((hand) => {
    if (hand.isSurrendered) {
      return { outcome: 'surrender', net: -hand.bet / 2 }
    }
    const playerNatural =
      !hand.isFromSplit && state.hands.length === 1 && isBlackjack(hand.cards)
    if (dealerBJ) {
      return playerNatural ? { outcome: 'push', net: 0 } : { outcome: 'lose', net: -hand.bet }
    }
    if (playerNatural) {
      return { outcome: 'blackjack', net: hand.bet * bjMultiplier }
    }
    const total = handValue(hand.cards).total
    if (total > 21) return { outcome: 'lose', net: -hand.bet }
    if (dealerBusted) return { outcome: 'win', net: hand.bet }
    if (total > dealerTotal) return { outcome: 'win', net: hand.bet }
    if (total < dealerTotal) return { outcome: 'lose', net: -hand.bet }
    return { outcome: 'push', net: 0 }
  })

  const insuranceNet =
    state.insuranceBet > 0 ? (dealerBJ ? state.insuranceBet * 2 : -state.insuranceBet) : 0

  const net = hands.reduce((sum, h) => sum + h.net, 0) + insuranceNet
  return { hands, insuranceNet, net }
}

/** RC Hi-Lo de las cartas VISIBLES de la ronda (el hole cuenta al revelarse). */
export function visibleRunningCount(state: RoundState): number {
  let rc = 0
  for (const hand of state.hands) {
    for (const card of hand.cards) rc += hiLoValue(card)
  }
  state.dealerCards.forEach((card, i) => {
    if (i === 1 && !state.dealerHoleRevealed) return
    rc += hiLoValue(card)
  })
  return rc
}
