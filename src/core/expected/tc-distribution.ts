import { createShoe } from '../deck/shoe'
import { hiLoValue } from '../counting/hi-lo'

/**
 * Distribución de frecuencias de True Count por ronda, simulada sobre shoes
 * reales — sustituye a la constante estilizada TC_DISTRIBUTION_6_DECK.
 *
 * Método: se barajan SHOES_TO_SIMULATE shoes con el PRNG determinista del
 * proyecto (mulberry32, seeds fijos BASE_SEED+i), se recorren hasta el cut
 * card y al inicio de cada ronda se registra el TC floored que el counter
 * tendría en ese momento (RC acumulado / decks restantes). Determinista →
 * mismo resultado en cada corrida, verificable por tests.
 *
 * Convenciones:
 *  - TC floored (Math.floor, hacia −inf) — la misma convención de índices.
 *  - Divisor mínimo de 0.5 decks (estimación práctica a la media baraja) para
 *    no amplificar el TC al fondo de shoes muy penetrados.
 *  - Buckets −3..+6: el −3 acumula todo TC ≤ −3 y el +6 todo TC ≥ +6, la misma
 *    resolución que usa el bet spread.
 *  - ~5.4 cartas por ronda (heads-up: ~2.7 por mano, player + dealer).
 */

export const SPREAD_TC_MIN = -3
export const SPREAD_TC_MAX = 6

/** Pares [tc, probabilidad] ordenados de SPREAD_TC_MIN a SPREAD_TC_MAX. */
export type TcDistribution = ReadonlyArray<readonly [number, number]>

export const DEFAULT_PENETRATION = 0.75

const CARDS_PER_ROUND = 5.4
const SHOES_TO_SIMULATE = 1500
const BASE_SEED = 20260704
const MIN_DIVISOR_DECKS = 0.5

const cache = new Map<string, TcDistribution>()

export function tcDistribution(
  deckCount: number,
  penetration: number = DEFAULT_PENETRATION,
): TcDistribution {
  const decks = Math.max(1, Math.floor(deckCount))
  const pen = Math.min(0.9, Math.max(0.5, penetration))
  const key = `${decks}:${pen}`
  const cached = cache.get(key)
  if (cached !== undefined) return cached

  const totalCards = decks * 52
  const cutIndex = Math.floor(totalCards * pen)
  const counts = new Map<number, number>()
  let totalRounds = 0

  for (let s = 0; s < SHOES_TO_SIMULATE; s++) {
    const shoe = createShoe(decks, BASE_SEED + s)
    let rc = 0
    let dealt = 0
    let nextRoundBoundary = 0

    while (dealt < cutIndex) {
      const decksRemaining = Math.max(MIN_DIVISOR_DECKS, (totalCards - dealt) / 52)
      const tc = Math.floor(rc / decksRemaining)
      const bucket = Math.min(SPREAD_TC_MAX, Math.max(SPREAD_TC_MIN, tc))
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1)
      totalRounds++

      nextRoundBoundary += CARDS_PER_ROUND
      const target = Math.min(cutIndex, Math.round(nextRoundBoundary))
      while (dealt < target) {
        const card = shoe.cards[dealt]
        if (card === undefined) break
        rc += hiLoValue(card)
        dealt++
      }
    }
  }

  const dist: Array<readonly [number, number]> = []
  for (let tc = SPREAD_TC_MIN; tc <= SPREAD_TC_MAX; tc++) {
    dist.push([tc, (counts.get(tc) ?? 0) / totalRounds] as const)
  }

  cache.set(key, dist)
  return dist
}
