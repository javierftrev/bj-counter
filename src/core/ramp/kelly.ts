export const HI_LO_BLACKJACK_VARIANCE = 1.32

export function kellyFraction(
  edgePerUnit: number,
  variance: number = HI_LO_BLACKJACK_VARIANCE,
): number {
  if (edgePerUnit <= 0) return 0
  if (variance <= 0) return 0
  return edgePerUnit / variance
}

export function kellyBet(
  bankroll: number,
  edgePerUnit: number,
  variance: number = HI_LO_BLACKJACK_VARIANCE,
): number {
  if (bankroll <= 0) return 0
  return bankroll * kellyFraction(edgePerUnit, variance)
}

export function fractionalKellyBet(
  bankroll: number,
  edgePerUnit: number,
  fraction: number = 0.5,
  variance: number = HI_LO_BLACKJACK_VARIANCE,
): number {
  if (fraction < 0) return 0
  return kellyBet(bankroll, edgePerUnit, variance) * fraction
}
