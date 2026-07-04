import { houseEdge, penetrationOf, type TableRules } from '../../core/edge/house-edge'
import { tcDistribution } from '../../core/expected/tc-distribution'
import { analyzeSpread } from '../../core/ramp/spread-analysis'
import type { SpreadDefinition } from '../../core/ramp/bet-spread'

interface RampSummaryProps {
  readonly rules: TableRules
  readonly spread: SpreadDefinition
  readonly bankroll: number
  readonly roundsPerHour: number
}

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toFixed(2)}`
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${(value * 100).toFixed(2)}%`
}

function formatHours(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '—'
  if (value > 99999) return '∞'
  return `${value.toFixed(0)} h`
}

interface KpiProps {
  readonly label: string
  readonly value: string
  readonly tone: 'neutral' | 'positive' | 'negative'
  readonly testId: string
}

function Kpi({ label, value, tone, testId }: KpiProps) {
  const toneClass =
    tone === 'positive'
      ? 'text-positive'
      : tone === 'negative'
        ? 'text-negative'
        : 'text-text'
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-3">
      <span className="text-[10px] uppercase tracking-widest text-muted">{label}</span>
      <span
        className={`text-base font-bold tabular-nums ${toneClass}`}
        data-testid={testId}
      >
        {value}
      </span>
    </div>
  )
}

export function RampSummary({ rules, spread, bankroll, roundsPerHour }: RampSummaryProps) {
  const stats = analyzeSpread({
    spread,
    distribution: tcDistribution(rules.decks, penetrationOf(rules)),
    houseEdgeAtZero: houseEdge(rules),
    bankroll,
    roundsPerHour,
  })

  const evTone = stats.evPerHour > 0 ? 'positive' : stats.evPerHour < 0 ? 'negative' : 'neutral'
  const rorTone = stats.ror > 0.13 ? 'negative' : stats.ror > 0.05 ? 'neutral' : 'positive'

  return (
    <div
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      data-testid="ramp-summary"
      aria-label="Resumen del spread"
    >
      <Kpi
        label="EV por hora"
        value={formatMoney(stats.evPerHour)}
        tone={evTone}
        testId="kpi-ev"
      />
      <Kpi
        label="±1σ por hora"
        value={`± ${formatMoney(stats.stdDevPerHour).replace(/^-/, '')}`}
        tone="neutral"
        testId="kpi-sd"
      />
      <Kpi
        label="Risk of ruin"
        value={formatPercent(stats.ror)}
        tone={rorTone}
        testId="kpi-ror"
      />
      <Kpi
        label="Bet promedio"
        value={formatMoney(stats.avgBet)}
        tone="neutral"
        testId="kpi-avgbet"
      />
      <Kpi label="N0 (long run)" value={formatHours(stats.n0Hours)} tone="neutral" testId="kpi-n0" />
      <Kpi
        label="Horas para doblar"
        value={formatHours(stats.hoursToDouble)}
        tone="neutral"
        testId="kpi-hours"
      />
    </div>
  )
}
