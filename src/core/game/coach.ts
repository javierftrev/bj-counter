import type { Action } from '../deviations/types'
import { lookupCell } from '../deviations/deviation-lookup'
import { basicStrategyRaw } from '../deviations/basic-strategy'
import { shouldTakeInsurance } from '../deviations/illustrious-18'
import type { RoundState, PlayerAction } from './round'
import { availableActions } from './round'
import { handValue, pairValue, cardValue } from './hand'

/**
 * El coach evalúa decisiones del player contra la jugada correcta (basic +
 * deviations por TC), respetando qué acciones están DISPONIBLES en la mano
 * real: si el chart dice doblar pero ya pediste carta, la correcta colapsa a
 * hit/stand (convención Dh/Ds del Wizard).
 */

export interface DecisionEvaluation {
  /** La jugada correcta contando (deviations por TC). */
  readonly correct: PlayerAction
  /** La jugada de basic strategy pura (sin count). */
  readonly basic: PlayerAction
  readonly isCorrect: boolean
  /** true cuando el count cambia la jugada respecto a basic. */
  readonly deviationApplied: boolean
}

function collapseToAvailable(action: Action, actions: readonly PlayerAction[]): PlayerAction {
  switch (action) {
    case 'H':
      return 'hit'
    case 'S':
      return 'stand'
    case 'R':
      return actions.includes('surrender') ? 'surrender' : 'hit'
    case 'P':
      return actions.includes('split') ? 'split' : 'stand'
    case 'D':
    case 'Dh':
      return actions.includes('double') ? 'double' : 'hit'
    case 'Ds':
      return actions.includes('double') ? 'double' : 'stand'
  }
}

function lookupContextFor(state: RoundState) {
  const hand = state.hands[state.activeHandIndex]
  if (hand === undefined) throw new Error('No active hand to evaluate')
  const up = state.dealerCards[0]
  if (up === undefined) throw new Error('No dealer upcard')

  const actions = availableActions(state)
  const { total, isSoft } = handValue(hand.cards)
  const canSplit = actions.includes('split')

  return {
    ctx: {
      // Si el split no está disponible (límite de manos, etc.) la mano se
      // juega por su total, no como par.
      player: canSplit ? pairValue(hand.cards) : total,
      dealer: cardValue(up.rank),
      isSoft: canSplit ? false : isSoft,
      isPair: canSplit,
      surrenderAllowed: actions.includes('surrender'),
      doubleAfterSplit: state.rules.doubleAfterSplit,
    },
    actions,
  }
}

/** Jugada correcta contando: basic + I18/Fab 4 al TC dado. */
export function recommendedAction(state: RoundState, trueCount: number): PlayerAction {
  const { ctx, actions } = lookupContextFor(state)
  const cell = lookupCell({ ...ctx, trueCount })
  return collapseToAvailable(cell.action, actions)
}

/** Jugada de basic strategy pura, sin índices. */
export function recommendedBasicAction(state: RoundState): PlayerAction {
  const { ctx, actions } = lookupContextFor(state)
  const raw = basicStrategyRaw(ctx.player, ctx.dealer, ctx.isSoft, ctx.isPair)
  const withSurrenderCollapsed = raw === 'R' && !ctx.surrenderAllowed ? 'H' : raw
  return collapseToAvailable(withSurrenderCollapsed, actions)
}

export function evaluateDecision(
  state: RoundState,
  chosen: PlayerAction,
  trueCount: number,
): DecisionEvaluation {
  const correct = recommendedAction(state, trueCount)
  const basic = recommendedBasicAction(state)
  return {
    correct,
    basic,
    isCorrect: chosen === correct,
    deviationApplied: correct !== basic,
  }
}

export interface InsuranceEvaluation {
  readonly correctTake: boolean
  readonly isCorrect: boolean
}

export function evaluateInsurance(taken: boolean, trueCount: number): InsuranceEvaluation {
  const correctTake = shouldTakeInsurance(trueCount)
  return { correctTake, isCorrect: taken === correctTake }
}
