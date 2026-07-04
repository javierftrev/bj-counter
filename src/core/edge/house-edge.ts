/**
 * House edge math calibrado contra el Wizard of Odds Blackjack House Edge Calculator,
 * métrica "Basic strategy with cut card".
 *
 * Anchor: 8D, S17, DAS yes, double on any 2, resplit to 4 hands, no resplit aces,
 * no hit split aces, dealer peeks (OBO yes), no surrender, BJ 3:2  →  0.44686%
 *
 * Deltas extraídos de https://wizardofodds.com/games/blackjack/basics/ (Effect of Rule
 * Variations) y https://wizardofodds.com/games/blackjack/cut-card-effect/. La métrica
 * destino es la del Wizard's "Basic strategy with cut card" → el cut card es baseline
 * implícito (no se suma como delta).
 *
 * Convención de signo: cada delta es POSITIVO cuando la regla favorece a la casa
 * (aumenta el house edge) y NEGATIVO cuando favorece al jugador.
 */

export type DeckCount = 1 | 2 | 4 | 5 | 6 | 8

export type DealerSoft17 = 'stand' | 'hit'
export type DoublingRestrictions = 'any' | '9-11' | '10-11'
export type ResplitLimit = 2 | 3 | 4
export type BlackjackPayout = '3:2' | '6:5'
export type Surrender = 'none' | 'late'

export interface TableRules {
  readonly decks: DeckCount
  readonly dealerSoft17: DealerSoft17
  readonly doubleAfterSplit: boolean
  readonly doublingRestrictions: DoublingRestrictions
  readonly resplitLimit: ResplitLimit
  readonly resplitAces: boolean
  readonly hitSplitAces: boolean
  readonly blackjackPayout: BlackjackPayout
  readonly surrender: Surrender
  /** Dealer peeks for blackjack so the player loses only the original bet (US-standard). */
  readonly protectionVsDealerBJ: boolean
  /**
   * Fracción del shoe repartida antes del cut card (0.5–0.9). No afecta el
   * house edge base — alimenta la distribución de TC (tcDistribution).
   * Opcional porque snapshots persistidos pre-v2 no la traen; usar
   * penetrationOf() al consumir.
   */
  readonly penetration?: number
}

export function penetrationOf(rules: TableRules): number {
  return rules.penetration ?? 0.75
}

/**
 * Edge baseline para 8D, S17, DAS, double any 2, resplit to 4, no RSA, no HSA, OBO yes,
 * no surrender, 3:2, cut card. Coincide exactamente con el calculator del Wizard:
 * "Basic strategy with cut card: 0.44686%".
 */
const ANCHOR_EDGE = 0.0044686

const DECK_DELTAS: Record<DeckCount, number> = {
  1: -0.0048,
  2: -0.0019,
  4: -0.0006,
  5: -0.0003,
  6: -0.0002,
  8: 0,
}

const DOUBLING_RESTRICTION_DELTAS: Record<DoublingRestrictions, number> = {
  any: 0,
  '9-11': 0.0009,
  '10-11': 0.0018,
}

const RESPLIT_LIMIT_DELTAS: Record<ResplitLimit, number> = {
  4: 0,
  3: 0.0001,
  2: 0.0010,
}

const H17_DELTA = 0.0022
const NO_DAS_DELTA = 0.0014
const NO_SURRENDER_DELTA = 0
const LATE_SURRENDER_DELTA = -0.0008
const RESPLIT_ACES_DELTA = -0.0008
const HIT_SPLIT_ACES_DELTA = -0.0019
const BJ_6_5_DELTA = 0.0139
const NO_PEEK_DELTA = 0.0011

export function houseEdge(rules: TableRules): number {
  let edge = ANCHOR_EDGE

  edge += DECK_DELTAS[rules.decks]
  edge += rules.dealerSoft17 === 'hit' ? H17_DELTA : 0
  edge += rules.doubleAfterSplit ? 0 : NO_DAS_DELTA
  edge += DOUBLING_RESTRICTION_DELTAS[rules.doublingRestrictions]
  edge += RESPLIT_LIMIT_DELTAS[rules.resplitLimit]
  edge += rules.surrender === 'late' ? LATE_SURRENDER_DELTA : NO_SURRENDER_DELTA
  edge += rules.blackjackPayout === '6:5' ? BJ_6_5_DELTA : 0
  edge += rules.resplitAces ? RESPLIT_ACES_DELTA : 0
  edge += rules.hitSplitAces ? HIT_SPLIT_ACES_DELTA : 0
  edge += rules.protectionVsDealerBJ ? 0 : NO_PEEK_DELTA

  return edge
}

export function defaultRules(): TableRules {
  return {
    decks: 6,
    dealerSoft17: 'stand',
    doubleAfterSplit: true,
    doublingRestrictions: 'any',
    resplitLimit: 4,
    resplitAces: false,
    hitSplitAces: false,
    blackjackPayout: '3:2',
    surrender: 'none',
    protectionVsDealerBJ: true,
    penetration: 0.75,
  }
}

/**
 * Configuración exacta del screenshot del calculator del Wizard. Útil para tests
 * que confirman el match con la métrica "Basic strategy with cut card".
 */
export function wizardCalculatorAnchorRules(): TableRules {
  return {
    decks: 8,
    dealerSoft17: 'stand',
    doubleAfterSplit: true,
    doublingRestrictions: 'any',
    resplitLimit: 4,
    resplitAces: false,
    hitSplitAces: false,
    blackjackPayout: '3:2',
    surrender: 'none',
    protectionVsDealerBJ: true,
  }
}
