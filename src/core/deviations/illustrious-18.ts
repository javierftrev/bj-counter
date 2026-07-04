import type { Action, DeviationEntry } from './types'

export const INSURANCE_THRESHOLD = 3

export const I18: readonly DeviationEntry[] = [
  { player: 16, dealer: 10, isPair: false, isSoft: false, threshold:  0, direction: 'gte', action: 'S' },
  { player: 15, dealer: 10, isPair: false, isSoft: false, threshold:  4, direction: 'gte', action: 'S' },
  { player: 12, dealer:  3, isPair: false, isSoft: false, threshold:  2, direction: 'gte', action: 'S' },
  { player: 12, dealer:  2, isPair: false, isSoft: false, threshold:  3, direction: 'gte', action: 'S' },
  { player: 16, dealer:  9, isPair: false, isSoft: false, threshold:  5, direction: 'gte', action: 'S' },

  { player: 10, dealer: 10, isPair: false, isSoft: false, threshold:  4, direction: 'gte', action: 'D' },
  { player: 11, dealer: 11, isPair: false, isSoft: false, threshold:  1, direction: 'gte', action: 'D' },
  { player:  9, dealer:  2, isPair: false, isSoft: false, threshold:  1, direction: 'gte', action: 'D' },
  { player: 10, dealer: 11, isPair: false, isSoft: false, threshold:  4, direction: 'gte', action: 'D' },
  { player:  9, dealer:  7, isPair: false, isSoft: false, threshold:  3, direction: 'gte', action: 'D' },

  { player: 10, dealer:  5, isPair: true,  isSoft: false, threshold:  5, direction: 'gte', action: 'P' },
  { player: 10, dealer:  6, isPair: true,  isSoft: false, threshold:  4, direction: 'gte', action: 'P' },

  { player: 13, dealer:  2, isPair: false, isSoft: false, threshold: -2, direction: 'lte', action: 'H' },
  { player: 12, dealer:  4, isPair: false, isSoft: false, threshold: -1, direction: 'lte', action: 'H' },
  { player: 12, dealer:  5, isPair: false, isSoft: false, threshold: -3, direction: 'lte', action: 'H' },
  { player: 12, dealer:  6, isPair: false, isSoft: false, threshold: -2, direction: 'lte', action: 'H' },
  { player: 13, dealer:  3, isPair: false, isSoft: false, threshold: -3, direction: 'lte', action: 'H' },
] as const

export function checkI18(
  player: number,
  dealer: number,
  isSoft: boolean,
  isPair: boolean,
  trueCount: number,
): Action | null {
  // Convención floor (Schlesinger): el TC se trunca hacia abajo antes de
  // compararse con el índice. Con TCs fraccionales, truncar hacia cero en vez
  // de floor equivoca la banda (idx−1, idx) de los índices negativos.
  const tc = Math.floor(trueCount)
  for (const entry of I18) {
    if (entry.player !== player) continue
    if (entry.dealer !== dealer) continue
    if (entry.isPair !== isPair) continue
    if (entry.isSoft !== isSoft) continue

    const matches = entry.direction === 'gte'
      ? tc >= entry.threshold
      : tc <= entry.threshold

    if (matches) return entry.action
  }
  return null
}

export function shouldTakeInsurance(trueCount: number): boolean {
  return trueCount >= INSURANCE_THRESHOLD
}
