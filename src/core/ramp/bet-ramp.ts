export type BetRampInput = {
  readonly bankroll: number
  readonly unit: number
  readonly maxRatio: number
  readonly wongOutTC: number | null
}

export type BetRampStop = {
  readonly tc: number
  readonly bet: number
}

export function betAtTC(input: BetRampInput, trueCount: number): number {
  if (input.wongOutTC !== null && trueCount < input.wongOutTC) {
    return 0
  }
  if (trueCount < 1) {
    return input.unit
  }
  const tcFloor = Math.floor(trueCount)
  const ratio = Math.min(tcFloor, input.maxRatio)
  return input.unit * Math.max(1, ratio)
}

export function computeBetRamp(input: BetRampInput): BetRampStop[] {
  const stops: BetRampStop[] = []

  if (input.wongOutTC !== null) {
    stops.push({ tc: input.wongOutTC - 1, bet: 0 })
  }

  for (let tc = 0; tc <= input.maxRatio + 1; tc++) {
    stops.push({ tc, bet: betAtTC(input, tc) })
  }

  return stops
}

export function validateRamp(input: BetRampInput): readonly string[] {
  const warnings: string[] = []

  if (input.bankroll <= 0) warnings.push('Bankroll must be positive')
  if (input.unit <= 0) warnings.push('Unit must be positive')
  if (input.maxRatio < 1) warnings.push('Max ratio must be at least 1')

  if (input.bankroll > 0 && input.unit > 0) {
    const maxBet = input.unit * input.maxRatio
    const ratio = input.bankroll / maxBet
    if (ratio < 50) {
      warnings.push(`Bankroll covers only ${ratio.toFixed(1)}× max bet — risk of ruin will be high`)
    }
  }

  return warnings
}
