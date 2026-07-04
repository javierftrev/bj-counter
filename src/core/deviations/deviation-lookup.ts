import type { Action, LookupContext } from './types'
import { basicStrategy, basicStrategyRaw } from './basic-strategy'
import { checkI18 } from './illustrious-18'
import { checkFab4, FAB_4 } from './fab-4'

/**
 * Decisión de surrender — se toma ANTES que cualquier índice de juego, porque
 * en la mano real surrender es la primera opción disponible. Wizard of Odds:
 * "go by the Fab Four table if surrender is an option. Otherwise, go by the
 * ILL-18" — los índices de stand del I18 sólo gobiernan sin surrender.
 *
 *  - Manos con índice Fab 4 (15vT/15v9/15vA/14vT): el índice gobierna en ambos
 *    sentidos — R al threshold o arriba, y NO se rinde debajo aunque basic diga
 *    R (15vT pide bajo TC 0).
 *  - Manos con R de basic sin índice Fab 4 (16 v 9/T/A): R a cualquier TC.
 *    Convención Fab 4 estándar: sin stop-surrender indices a TCs extremos.
 *
 * Retorna 'R' para rendir, o null para jugar la mano (el R de basic queda
 * anulado y el resto del lookup continúa como si no hubiera surrender).
 */
function surrenderDecision(player: number, dealer: number, trueCount: number): Action | null {
  const hasFab4Index = FAB_4.some((e) => e.player === player && e.dealer === dealer)
  if (hasFab4Index) return checkFab4(player, dealer, trueCount)
  return basicStrategyRaw(player, dealer, false, false) === 'R' ? 'R' : null
}

/**
 * Lookup colapsado: devuelve la acción final (sin Dh/Ds) considerando deviations,
 * surrender allowed y DAS. Es la API para decisión binaria de una mano.
 */
export function lookupAction(ctx: LookupContext): Action {
  const surrenderPhase = ctx.surrenderAllowed && !ctx.isSoft && !ctx.isPair

  if (surrenderPhase) {
    const surrender = surrenderDecision(ctx.player, ctx.dealer, ctx.trueCount)
    if (surrender !== null) return surrender
  }

  const i18 = checkI18(ctx.player, ctx.dealer, ctx.isSoft, ctx.isPair, ctx.trueCount)
  if (i18 !== null) return i18

  // Si la fase de surrender ya corrió (y decidió no rendir), el basic se
  // resuelve sin R; soft/pairs no tienen R en este chart, el flag da igual ahí.
  return basicStrategy(
    ctx.player,
    ctx.dealer,
    ctx.isSoft,
    ctx.isPair,
    ctx.surrenderAllowed && !surrenderPhase,
  )
}

/**
 * Resultado de una celda del strategy chart.
 *  - `action` ya tiene aplicado el deviation cuando aplica
 *  - `baseAction` es la acción de basic strategy raw (con Dh/Ds intactos)
 *  - `deviationActive` indica si un índice (I18/Fab4) cambió la acción base
 */
export interface StrategyCell {
  readonly action: Action
  readonly baseAction: Action
  readonly deviationActive: boolean
}

/**
 * Lookup para rendering visual del strategy chart. Preserva Dh/Ds en `action` y
 * marca explícitamente si una deviation (I18/Fab4) está activa al TC actual.
 */
export function lookupCell(ctx: LookupContext): StrategyCell {
  const baseAction = basicStrategyRaw(ctx.player, ctx.dealer, ctx.isSoft, ctx.isPair)
  const surrenderPhase = ctx.surrenderAllowed && !ctx.isSoft && !ctx.isPair

  if (surrenderPhase) {
    const surrender = surrenderDecision(ctx.player, ctx.dealer, ctx.trueCount)
    if (surrender !== null) {
      // R que ya era basic (16v9/T/A, 15vT al índice o arriba) no es deviation;
      // R por índice sobre una celda no-R (14vT, 15v9, 15vA) sí lo es.
      return { action: surrender, baseAction, deviationActive: baseAction !== 'R' }
    }
  }

  const i18 = checkI18(ctx.player, ctx.dealer, ctx.isSoft, ctx.isPair, ctx.trueCount)
  if (i18 !== null) {
    return { action: i18, baseAction, deviationActive: true }
  }

  if (baseAction === 'R') {
    // Sin surrender permitido: colapso baseline R→H (no es deviation). Con
    // surrender permitido: la fase de arriba decidió NO rendir (índice Fab 4
    // two-sided, p.ej. 15vT bajo TC 0) — esa anulación sí es deviation visible.
    return { action: 'H', baseAction, deviationActive: surrenderPhase }
  }

  return { action: baseAction, baseAction, deviationActive: false }
}
