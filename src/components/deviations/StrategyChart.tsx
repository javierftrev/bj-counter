import { useMemo } from 'react'
import {
  buildStrategyChart,
  dealerLabel,
  pairLabel,
  type DealerUpCard,
  DEALER_UPCARDS,
  type StrategyChartRow,
} from '../../core/deviations/strategy-chart'
import type { Action } from '../../core/deviations/types'
import type { TableRules } from '../../core/edge/house-edge'

interface StrategyChartProps {
  readonly trueCount: number
  readonly rules: TableRules
}

const ACTION_COLORS: Record<Action, { bg: string; fg: string }> = {
  H:  { bg: 'bg-action-hit',     fg: 'text-white' },
  S:  { bg: 'bg-action-stand',   fg: 'text-black' },
  P:  { bg: 'bg-action-split',   fg: 'text-black' },
  Dh: { bg: 'bg-action-double',  fg: 'text-white' },
  Ds: { bg: 'bg-action-double',  fg: 'text-white' },
  D:  { bg: 'bg-action-double',  fg: 'text-white' },
  R:  { bg: 'bg-action-surrender', fg: 'text-white' },
}

const ACTION_LEGEND: ReadonlyArray<{ action: Action; label: string }> = [
  { action: 'H',  label: 'Hit' },
  { action: 'S',  label: 'Stand' },
  { action: 'P',  label: 'Split' },
  { action: 'Dh', label: 'Double if possible, otherwise Hit' },
  { action: 'Ds', label: 'Double if possible, otherwise Stand' },
  { action: 'R',  label: 'Surrender if possible, otherwise Hit' },
]

function ruleSummary(rules: TableRules): string {
  const parts: string[] = [`${rules.decks}D`]
  parts.push(rules.dealerSoft17 === 'hit' ? 'H17' : 'S17')
  parts.push(rules.doubleAfterSplit ? 'DAS' : 'NoDAS')
  parts.push(rules.surrender === 'late' ? 'LS' : 'NS')
  parts.push(rules.blackjackPayout)
  return parts.join(' · ')
}

interface SectionProps {
  readonly title: string
  readonly rows: readonly StrategyChartRow[]
  readonly rowLabel: (player: number) => string
}

function Section({ title, rows, rowLabel }: SectionProps) {
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-bold uppercase tracking-widest text-muted">{title}</h3>
      <table
        className="w-full border-separate border-spacing-px text-center text-[10px] sm:text-xs"
        role="table"
      >
        <thead>
          <tr>
            <th className="bg-surface px-1 py-1 text-muted" scope="col">
              {title === 'Pair' ? 'Pair' : 'Player'}
            </th>
            {DEALER_UPCARDS.map((d) => (
              <th key={d} className="bg-surface px-1 py-1 font-bold text-muted" scope="col">
                {dealerLabel(d as DealerUpCard)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.player}>
              <th scope="row" className="bg-surface px-1 py-1 font-semibold text-text">
                {rowLabel(row.player)}
              </th>
              {row.cells.map((cell, i) => {
                const c = ACTION_COLORS[cell.action]
                const dealer = DEALER_UPCARDS[i]
                return (
                  <td
                    key={i}
                    data-testid={`cell-${title.toLowerCase()}-${row.player}-${dealer}`}
                    data-action={cell.action}
                    data-deviation={cell.deviationActive ? 'true' : 'false'}
                    className={`${c.bg} ${c.fg} px-1 py-1 font-bold ${
                      cell.deviationActive ? 'ring-2 ring-accent ring-inset' : ''
                    }`}
                    title={
                      cell.deviationActive
                        ? `Deviation activa (base: ${cell.baseAction})`
                        : undefined
                    }
                  >
                    {cell.action}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function StrategyChart({ trueCount, rules }: StrategyChartProps) {
  const surrenderAllowed = rules.surrender !== 'none'
  const chart = useMemo(
    () =>
      buildStrategyChart({
        trueCount,
        surrenderAllowed,
        doubleAfterSplit: rules.doubleAfterSplit,
      }),
    [trueCount, surrenderAllowed, rules.doubleAfterSplit],
  )

  return (
    <article className="space-y-4 px-4" aria-label="Blackjack Basic Strategy Chart">
      <header className="space-y-1 text-center">
        <h2 className="text-base font-bold">Blackjack Basic Strategy</h2>
        <p className="text-xs text-muted">{ruleSummary(rules)}</p>
        <p className="text-[10px] uppercase tracking-widest text-muted">
          True count <span className="font-bold text-text">{trueCount.toFixed(1)}</span> ·
          deviations resaltadas con borde
        </p>
      </header>

      <Section title="Hard" rows={chart.hard} rowLabel={(p) => String(p)} />
      <Section title="Soft" rows={chart.soft} rowLabel={(p) => `A,${p - 11}`} />
      <Section title="Pair" rows={chart.pair} rowLabel={pairLabel} />

      <footer className="space-y-1 rounded-xl border border-border bg-surface px-3 py-2 text-[11px]">
        <h4 className="text-xs font-bold uppercase tracking-widest text-muted">Leyenda</h4>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {ACTION_LEGEND.map(({ action, label }) => {
            const c = ACTION_COLORS[action]
            return (
              <li key={action} className="flex items-center gap-2">
                <span
                  className={`${c.bg} ${c.fg} inline-flex h-5 w-6 items-center justify-center rounded font-bold`}
                >
                  {action}
                </span>
                <span className="text-text">{label}</span>
              </li>
            )
          })}
        </ul>
      </footer>
    </article>
  )
}
