export type ExpectedHourlyInput = {
  readonly edgePerUnit: number
  readonly handsPerHour: number
  readonly avgBetUnits: number
  readonly unitDollars: number
}

export function expectedHourly(input: ExpectedHourlyInput): number {
  return (
    input.edgePerUnit *
    input.handsPerHour *
    input.avgBetUnits *
    input.unitDollars
  )
}

export const TC_DISTRIBUTION_6_DECK: ReadonlyMap<number, number> = new Map([
  [-5, 0.02],
  [-4, 0.04],
  [-3, 0.06],
  [-2, 0.10],
  [-1, 0.14],
  [0,  0.28],
  [1,  0.14],
  [2,  0.10],
  [3,  0.06],
  [4,  0.04],
  [5,  0.02],
])

export function avgBetGivenRamp(
  betFunc: (tc: number) => number,
  distribution: ReadonlyMap<number, number> = TC_DISTRIBUTION_6_DECK,
): number {
  let total = 0
  for (const [tc, prob] of distribution) {
    total += prob * betFunc(tc)
  }
  return total
}

export function distributionTotal(distribution: ReadonlyMap<number, number>): number {
  let total = 0
  for (const prob of distribution.values()) {
    total += prob
  }
  return total
}
