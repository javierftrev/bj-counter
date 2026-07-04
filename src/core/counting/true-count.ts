export function trueCount(runningCount: number, decksRemaining: number): number | null {
  if (decksRemaining <= 0) return null
  if (!Number.isFinite(decksRemaining)) return null
  if (!Number.isFinite(runningCount)) return null
  return runningCount / decksRemaining
}

export function formatTrueCount(tc: number | null, fractionDigits = 1): string {
  if (tc === null) return '—'
  return tc.toFixed(fractionDigits)
}
