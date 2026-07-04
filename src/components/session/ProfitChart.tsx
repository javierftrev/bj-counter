import { useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { Session } from '../../types/session'
import { sessionExpectedValue } from '../../core/expected/session-ev'

interface ProfitChartProps {
  readonly sessions: readonly Session[]
}

interface ChartPoint {
  readonly index: number
  readonly label: string
  readonly profit: number
  readonly ev: number
}

function sessionDuration(s: Session): number {
  if (s.endedAt === null) return 0
  return s.endedAt - s.startedAt - s.pausedDuration
}

function sessionProfit(s: Session): number {
  if (s.endingBankroll === null) return 0
  return s.endingBankroll - s.startingBankroll
}

function sessionEv(s: Session): number {
  if (s.betRampSnapshot === null) return 0
  return sessionExpectedValue({
    rules: s.tableRulesSnapshot,
    betRamp: s.betRampSnapshot,
    roundsPerHour: s.roundsPerHour,
    elapsedMs: sessionDuration(s),
  })
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function ProfitChart({ sessions }: ProfitChartProps) {
  const data = useMemo<ChartPoint[]>(() => {
    // Sessions vienen newest-first del store. Para chart cronológico necesitamos
    // oldest-first.
    const chrono = [...sessions].reverse()
    let cumulativeProfit = 0
    let cumulativeEv = 0
    return chrono.map((s, i) => {
      cumulativeProfit += sessionProfit(s)
      cumulativeEv += sessionEv(s)
      return {
        index: i + 1,
        label: formatDate(s.startedAt),
        profit: Math.round(cumulativeProfit),
        ev: Math.round(cumulativeEv),
      }
    })
  }, [sessions])

  if (data.length === 0) {
    return (
      <div className="px-6 py-4 text-sm text-muted" data-testid="empty-chart">
        Aún no hay sesiones para graficar.
      </div>
    )
  }

  return (
    <div className="px-2" aria-label="Profit vs EV chart" data-testid="profit-chart">
      <h3 className="px-4 text-xs uppercase tracking-widest text-muted">Profit vs EV</h3>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data as ChartPoint[]} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
            stroke="var(--border)"
          />
          <YAxis
            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
            stroke="var(--border)"
            tickFormatter={(value: number) => `$${value}`}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              fontSize: 12,
            }}
            formatter={(value: number) => `$${value}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line
            type="monotone"
            dataKey="profit"
            name="Profit real"
            stroke="var(--positive)"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="ev"
            name="EV esperado"
            stroke="var(--accent)"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
