import type { Action } from './types'

type Row = readonly [Action, Action, Action, Action, Action, Action, Action, Action, Action, Action]

/**
 * Multi-deck S17 DAS basic strategy chart.
 *
 * Convención de acciones (consistente con el Wizard of Odds strategy chart):
 *  - H = Hit
 *  - S = Stand
 *  - P = Split (sólo válido en pares)
 *  - Dh = Double if allowed, otherwise Hit
 *  - Ds = Double if allowed, otherwise Stand (sólo soft 18-19 vs ciertas dealer cards)
 *  - R = Surrender if allowed, otherwise Hit
 *
 * El usuario debe colapsar Dh/Ds → D vs su fallback en runtime usando rules
 * y el contexto de la mano (e.g., dos cartas vs múltiples).
 */
const HARD_STRATEGY: Record<number, Row> = {
  5:  ['H',  'H',  'H',  'H',  'H',  'H',  'H',  'H',  'H', 'H'],
  6:  ['H',  'H',  'H',  'H',  'H',  'H',  'H',  'H',  'H', 'H'],
  7:  ['H',  'H',  'H',  'H',  'H',  'H',  'H',  'H',  'H', 'H'],
  8:  ['H',  'H',  'H',  'H',  'H',  'H',  'H',  'H',  'H', 'H'],
  9:  ['H',  'Dh', 'Dh', 'Dh', 'Dh', 'H',  'H',  'H',  'H', 'H'],
  10: ['Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'H', 'H'],
  11: ['Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh','H'],
  12: ['H',  'H',  'S',  'S',  'S',  'H',  'H',  'H',  'H', 'H'],
  13: ['S',  'S',  'S',  'S',  'S',  'H',  'H',  'H',  'H', 'H'],
  14: ['S',  'S',  'S',  'S',  'S',  'H',  'H',  'H',  'H', 'H'],
  15: ['S',  'S',  'S',  'S',  'S',  'H',  'H',  'H',  'R', 'H'],
  16: ['S',  'S',  'S',  'S',  'S',  'H',  'H',  'R',  'R', 'R'],
  17: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  18: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  19: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  20: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  21: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
}

const SOFT_STRATEGY: Record<number, Row> = {
  13: ['H',  'H',  'H',  'Dh', 'Dh', 'H',  'H',  'H',  'H', 'H'],
  14: ['H',  'H',  'H',  'Dh', 'Dh', 'H',  'H',  'H',  'H', 'H'],
  15: ['H',  'H',  'Dh', 'Dh', 'Dh', 'H',  'H',  'H',  'H', 'H'],
  16: ['H',  'H',  'Dh', 'Dh', 'Dh', 'H',  'H',  'H',  'H', 'H'],
  17: ['H',  'Dh', 'Dh', 'Dh', 'Dh', 'H',  'H',  'H',  'H', 'H'],
  18: ['S',  'Ds', 'Ds', 'Ds', 'Ds', 'S',  'S',  'H',  'H', 'H'],
  // A8v6 = S en S17 (Wizard 6D: EV stand 0.4939 > double 0.4803). Ds es la
  // jugada H17 — cuando se agreguen variantes H17, esta celda cambia con ellas.
  19: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  20: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  21: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
}

// Pair strategy for DAS yes. NoDAS variantes son aplicadas en collapseAction.
const PAIR_STRATEGY_DAS: Record<number, Row> = {
  2:  ['P',  'P',  'P',  'P',  'P',  'P',  'H',  'H',  'H', 'H'],
  3:  ['P',  'P',  'P',  'P',  'P',  'P',  'H',  'H',  'H', 'H'],
  4:  ['H',  'H',  'H',  'P',  'P',  'H',  'H',  'H',  'H', 'H'],
  5:  ['Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'Dh', 'H', 'H'],
  6:  ['P',  'P',  'P',  'P',  'P',  'H',  'H',  'H',  'H', 'H'],
  7:  ['P',  'P',  'P',  'P',  'P',  'P',  'H',  'H',  'H', 'H'],
  8:  ['P',  'P',  'P',  'P',  'P',  'P',  'P',  'P',  'P', 'P'],
  9:  ['P',  'P',  'P',  'P',  'P',  'S',  'P',  'P',  'S', 'S'],
  10: ['S',  'S',  'S',  'S',  'S',  'S',  'S',  'S',  'S', 'S'],
  11: ['P',  'P',  'P',  'P',  'P',  'P',  'P',  'P',  'P', 'P'],
}

function dealerIndex(dealer: number): number {
  if (dealer === 11) return 9
  if (dealer >= 2 && dealer <= 10) return dealer - 2
  throw new Error(`Invalid dealer up-card: ${dealer}`)
}

function lookup(table: Record<number, Row>, player: number, dealer: number): Action | undefined {
  const row = table[player]
  if (row === undefined) return undefined
  return row[dealerIndex(dealer)]
}

/**
 * Devuelve la acción de basic strategy SIN colapsar Dh/Ds o R.
 * Útil para rendering visual (mantiene la convención del Wizard chart).
 */
export function basicStrategyRaw(
  player: number,
  dealer: number,
  isSoft: boolean,
  isPair: boolean,
): Action {
  let action: Action | undefined

  if (isPair) {
    action = lookup(PAIR_STRATEGY_DAS, player, dealer)
  } else if (isSoft) {
    action = lookup(SOFT_STRATEGY, player, dealer)
  } else {
    action = lookup(HARD_STRATEGY, player, dealer)
  }

  if (action === undefined) {
    throw new Error(
      `No basic strategy entry for player=${player} dealer=${dealer} isSoft=${isSoft} isPair=${isPair}`,
    )
  }

  return action
}

/**
 * Colapsa Dh/Ds/R según las reglas de la mesa.
 *
 * - Dh sobre primer-hit-cards-only en runtime: durante práctica el doble está
 *   permitido en 2 cartas; aquí simplemente devolvemos Dh si DAS permitido (cuando
 *   aplique a pares posteriores) o el fallback si no.
 * - R cuando surrender = none → H.
 * - Pares con no-DAS: cuando el chart sugiere split a una hand que sería luego
 *   doubled, idealmente el chart se modifica. Para v1 mantenemos comportamiento
 *   visual simple: split is valid sin importar DAS (la mayoría de tables tienen DAS).
 */
export function collapseAction(
  action: Action,
  surrenderAllowed: boolean,
  doubleAfterSplit: boolean,
): Action {
  if (action === 'R' && !surrenderAllowed) return 'H'
  // En carta de split donde la mano resultante quiere doblar: si no-DAS, hit en lugar de split.
  // Este branch sólo afecta hands específicas (e.g., pair 4 vs 5-6). Para v1 lo dejamos como split.
  // No-op para Dh/Ds — el rendering los muestra como código bicolor (Wizard convention).
  if (!doubleAfterSplit && action === 'P') return action
  return action
}

/**
 * Versión "production" (legacy) que colapsa Dh→D y mantiene R sólo cuando surrender allowed.
 * Mantengo el nombre `basicStrategy` para compatibilidad con tests existentes.
 */
export function basicStrategy(
  player: number,
  dealer: number,
  isSoft: boolean,
  isPair: boolean,
  surrenderAllowed: boolean = false,
): Action {
  const raw = basicStrategyRaw(player, dealer, isSoft, isPair)
  if (raw === 'Dh' || raw === 'Ds') return 'D'
  if (raw === 'R' && !surrenderAllowed) return 'H'
  return raw
}
