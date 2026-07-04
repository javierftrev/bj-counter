import type { Action, DeviationEntry } from './types'

export const FAB_4: readonly DeviationEntry[] = [
  { player: 15, dealer: 10, isPair: false, isSoft: false, threshold: 0, direction: 'gte', action: 'R' },
  { player: 15, dealer:  9, isPair: false, isSoft: false, threshold: 2, direction: 'gte', action: 'R' },
  { player: 15, dealer: 11, isPair: false, isSoft: false, threshold: 1, direction: 'gte', action: 'R' },
  { player: 14, dealer: 10, isPair: false, isSoft: false, threshold: 3, direction: 'gte', action: 'R' },
] as const

export function checkFab4(player: number, dealer: number, trueCount: number): Action | null {
  // Misma convención floor que checkI18.
  const tc = Math.floor(trueCount)
  for (const entry of FAB_4) {
    if (entry.player !== player) continue
    if (entry.dealer !== dealer) continue
    if (tc >= entry.threshold) return entry.action
  }
  return null
}
