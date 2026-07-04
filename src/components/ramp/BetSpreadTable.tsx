import type { TcDistribution } from '../../core/expected/tc-distribution'
import { betForTC, SPREAD_BUCKETS, type SpreadDefinition } from '../../core/ramp/bet-spread'
import { SPREAD_TC_MIN, SPREAD_TC_MAX } from '../../core/expected/tc-distribution'

interface BetSpreadTableProps {
  readonly spread: SpreadDefinition
  readonly distribution: TcDistribution
  readonly unit: number
  readonly roundsPerHour: number
}

export function tcBucketLabel(tc: number): string {
  if (tc === SPREAD_TC_MIN) return `≤${tc}`
  if (tc === SPREAD_TC_MAX) return `≥+${tc}`
  return tc <= 0 ? `${tc}` : `+${tc}`
}

export function BetSpreadTable({ spread, distribution, unit, roundsPerHour }: BetSpreadTableProps) {
  const probByTc = new Map(distribution.map(([tc, p]) => [tc, p]))

  const rows = SPREAD_BUCKETS.map((tc) => {
    const bet = betForTC(spread, tc)
    return {
      tc,
      bet,
      units: unit > 0 ? bet / unit : 0,
      hands: Math.round((probByTc.get(tc) ?? 0) * roundsPerHour),
    }
  })

  return (
    <div
      className="rounded-xl border border-border bg-surface"
      data-testid="bet-spread-table"
      aria-label="Bet spread por True Count"
    >
      <header className="flex items-baseline justify-between border-b border-border px-3 py-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted">Bet spread</h3>
        <span className="text-xs text-muted" data-testid="spread-table-name">
          {spread.name}
        </span>
      </header>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs uppercase text-muted">
            <th scope="col" className="px-3 py-1.5 text-left">
              TC
            </th>
            <th scope="col" className="px-3 py-1.5 text-right">
              Apuesta
            </th>
            <th scope="col" className="px-3 py-1.5 text-right">
              Unidades
            </th>
            <th scope="col" className="px-3 py-1.5 text-right">
              Manos/hr
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.tc}
              className={`border-t border-border/50 ${
                row.bet === 0 ? 'opacity-50' : ''
              } ${row.tc >= 1 && row.bet > 0 ? 'text-positive' : ''}`}
              data-testid={`spread-row-${row.tc}`}
            >
              <th
                scope="row"
                className={`px-3 py-1.5 text-left tabular-nums ${
                  row.tc >= 1 ? 'font-bold' : ''
                }`}
              >
                {tcBucketLabel(row.tc)}
              </th>
              <td className="px-3 py-1.5 text-right tabular-nums">
                {row.bet === 0 ? 'fuera' : `$${row.bet}`}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-muted">
                {row.bet === 0 ? '—' : `${row.units.toFixed(1)}×`}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-muted">{row.hands}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
