import { useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, resolveActiveSpread } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { houseEdge, penetrationOf } from '../../core/edge/house-edge'
import { tcDistribution } from '../../core/expected/tc-distribution'
import { analyzeSpread } from '../../core/ramp/spread-analysis'
import { simulatePaths, MAX_PLAYERS } from '../../core/variance/simulate-paths'

function formatMoney(value: number): string {
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(Math.round(value))}`
}

/** Colores separados por ángulo dorado — distinguibles en dark y light. */
function playerColor(index: number): string {
  return `hsl(${(index * 137.5 + 40) % 360} 65% 55%)`
}

const HOURS_OPTIONS = [50, 100, 250, 500, 1000] as const

/**
 * Variance Visualizer: N players jugando el mismo spread, sus
 * bankrolls hora a hora contra la línea de EV. La lección visual: a pocas
 * horas la varianza domina; con horas suficientes todos convergen al EV.
 */
export function VarianceVisualizer() {
  const rules = useTableSetupStore((s) => s.currentRules)
  const input = useBetRampStore((s) => s.input)
  const customSpreads = useBetRampStore((s) => s.customSpreads)
  const activeSpreadId = useBetRampStore((s) => s.activeSpreadId)
  const roundsPerHour = usePreferencesStore((s) => s.preferences.defaultRoundsPerHour)

  const [players, setPlayers] = useState(5)
  const [hours, setHours] = useState<number>(100)
  const [seed, setSeed] = useState(1)

  const spread = resolveActiveSpread(input, customSpreads, activeSpreadId)
  const stats = analyzeSpread({
    spread,
    distribution: tcDistribution(rules.decks, penetrationOf(rules)),
    houseEdgeAtZero: houseEdge(rules),
    bankroll: input.bankroll,
    roundsPerHour,
  })

  const { data, finals } = useMemo(() => {
    const paths = simulatePaths({
      seed,
      players,
      hours,
      evPerHour: stats.evPerHour,
      stdDevPerHour: stats.stdDevPerHour,
    })
    const points: Array<Record<string, number>> = []
    for (let h = 0; h <= hours; h++) {
      const point: Record<string, number> = { hour: h, ev: h * stats.evPerHour }
      paths.forEach((path, i) => {
        point[`p${i}`] = path[h] ?? 0
      })
      points.push(point)
    }
    return {
      data: points,
      finals: paths.map((path) => path[path.length - 1] ?? 0),
    }
  }, [seed, players, hours, stats.evPerHour, stats.stdDevPerHour])

  const best = Math.max(...finals)
  const worst = Math.min(...finals)
  const expectedFinal = hours * stats.evPerHour

  return (
    <div className="flex flex-col gap-4" data-testid="variance-tab">
      <div className="rounded-xl border border-border bg-surface p-3">
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-widest text-muted">Players</span>
            <select
              aria-label="Número de players"
              className="rounded border border-border bg-surface px-2 py-2 text-text"
              value={players}
              onChange={(e) => setPlayers(Number(e.target.value))}
            >
              {Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-widest text-muted">Horas</span>
            <select
              aria-label="Horas simuladas"
              className="rounded border border-border bg-surface px-2 py-2 text-text"
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            >
              {HOURS_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-bg active:scale-95"
            onClick={() => setSeed((s) => s + 1)}
            data-testid="resimulate"
          >
            Re-simular
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          {players} player{players > 1 ? 's' : ''} con el spread {spread.name} · EV{' '}
          {formatMoney(stats.evPerHour)}/hr · σ {formatMoney(stats.stdDevPerHour)}/hr
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface py-3" data-testid="variance-chart">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              stroke="var(--border)"
              label={{ value: 'horas', position: 'insideBottomRight', fontSize: 10, fill: 'var(--text-muted)' }}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              stroke="var(--border)"
              tickFormatter={(value: number) => `$${value}`}
              width={58}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                fontSize: 12,
              }}
              formatter={(value: number) => `$${Math.round(value)}`}
              labelFormatter={(hour) => `Hora ${hour}`}
            />
            {Array.from({ length: players }, (_, i) => (
              <Line
                key={i}
                type="monotone"
                dataKey={`p${i}`}
                name={`Player ${i + 1}`}
                stroke={playerColor(i)}
                strokeWidth={1.25}
                dot={false}
                isAnimationActive={false}
              />
            ))}
            <Line
              type="monotone"
              dataKey="ev"
              name="EV"
              stroke="var(--accent)"
              strokeWidth={2.5}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3 text-sm" data-testid="variance-summary">
        Tras {hours} horas: EV <span className="font-bold tabular-nums">{formatMoney(expectedFinal)}</span>
        {' · '}mejor player{' '}
        <span className="font-bold tabular-nums text-positive">{formatMoney(best)}</span>
        {' · '}peor player{' '}
        <span className={`font-bold tabular-nums ${worst < 0 ? 'text-negative' : ''}`}>
          {formatMoney(worst)}
        </span>
        . La varianza es parte del juego — el long run se gana con volumen.
      </div>
    </div>
  )
}
