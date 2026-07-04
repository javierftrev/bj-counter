import { makeGaussian } from '../random/rng'

/**
 * Simulador del Variance Visualizer: N players jugando el mismo spread,
 * profit acumulado hora a hora. Cada hora es un draw N(μ_hr, σ_hr) — la
 * agregación horaria es válida por CLT (≥ ~75 manos/hora) y mantiene la
 * simulación instantánea y determinista por seed (sin Web Worker: ~10³-10⁴
 * draws por click, no las 10⁶ de un RoR Monte Carlo).
 */

export const MAX_PLAYERS = 10
export const MAX_HOURS = 2000

export interface SimulatePathsInput {
  readonly seed: number
  readonly players: number
  readonly hours: number
  readonly evPerHour: number
  readonly stdDevPerHour: number
}

/** paths[jugador][hora] = profit acumulado en $; toda serie arranca en 0. */
export function simulatePaths(input: SimulatePathsInput): ReadonlyArray<readonly number[]> {
  const players = Math.min(MAX_PLAYERS, Math.max(1, Math.floor(input.players)))
  const hours = Math.min(MAX_HOURS, Math.max(1, Math.floor(input.hours)))
  const gauss = makeGaussian(input.seed)

  const paths: number[][] = []
  for (let p = 0; p < players; p++) {
    const path: number[] = [0]
    let bank = 0
    for (let h = 0; h < hours; h++) {
      bank += input.evPerHour + input.stdDevPerHour * gauss()
      path.push(bank)
    }
    paths.push(path)
  }
  return paths
}

/** La línea de EV teórica: profit esperado acumulado por hora. */
export function expectedLine(hours: number, evPerHour: number): readonly number[] {
  const n = Math.min(MAX_HOURS, Math.max(1, Math.floor(hours)))
  return Array.from({ length: n + 1 }, (_, h) => h * evPerHour)
}
