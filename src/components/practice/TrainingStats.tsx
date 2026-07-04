import { Link } from 'react-router-dom'
import { useTrainingStore } from '../../stores/training-store'
import { usePracticeStore } from '../../stores/practice-store'
import { DRILL_LABELS, type DrillType } from '../../types/training'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

interface DrillStats {
  readonly drillType: DrillType
  readonly sessions: number
  readonly questions: number
  readonly accuracyAll: number | null
  readonly accuracyWeek: number | null
}

function pct(value: number | null): string {
  return value === null ? '—' : `${Math.round(value * 100)}%`
}

export function TrainingStats() {
  const results = useTrainingStore((s) => s.results)
  const countingHistory = usePracticeStore((s) => s.history)
  const now = Date.now()

  const drillTypes: readonly DrillType[] = [
    'basicStrategy',
    'deviations',
    'tcConversion',
    'betSpread',
    'freePlay',
  ]

  const rows: DrillStats[] = drillTypes.map((drillType) => {
    const all = results.filter((r) => r.drillType === drillType)
    const week = all.filter((r) => now - r.timestamp < WEEK_MS)
    const sum = (list: typeof all) =>
      list.reduce(
        (acc, r) => ({ q: acc.q + r.questions, c: acc.c + r.correct }),
        { q: 0, c: 0 },
      )
    const totalAll = sum(all)
    const totalWeek = sum(week)
    return {
      drillType,
      sessions: all.length,
      questions: totalAll.q,
      accuracyAll: totalAll.q > 0 ? totalAll.c / totalAll.q : null,
      accuracyWeek: totalWeek.q > 0 ? totalWeek.c / totalWeek.q : null,
    }
  })

  // El drill de conteo vive en practiceRounds (legacy pre-Fase C).
  const countingAll = countingHistory.length
  const countingPerfect = countingHistory.filter((r) => r.accuracy === 1).length
  const countingWeek = countingHistory.filter((r) => now - r.timestamp < WEEK_MS)
  const countingWeekPerfect = countingWeek.filter((r) => r.accuracy === 1).length

  const recentMisses = results
    .flatMap((r) =>
      r.misses.map((m) => ({ ...m, drillType: r.drillType, timestamp: r.timestamp })),
    )
    .slice(0, 12)

  return (
    <section className="flex flex-col gap-4 px-3 pb-12" aria-label="Training Stats">
      <header className="flex items-center gap-3 pt-3">
        <Link to="/practice" className="text-sm font-bold text-accent">
          ← Drills
        </Link>
        <h1 className="text-lg font-bold">Training Stats</h1>
      </header>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[420px] text-sm" data-testid="stats-table">
          <thead>
            <tr className="text-xs uppercase text-muted">
              <th scope="col" className="px-3 py-2 text-left">
                Drill
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Sesiones
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Preguntas
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                7 días
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Histórico
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border/50" data-testid="stats-row-counting">
              <th scope="row" className="px-3 py-2 text-left">
                {DRILL_LABELS.counting}
              </th>
              <td className="px-3 py-2 text-right tabular-nums text-muted">{countingAll}</td>
              <td className="px-3 py-2 text-right tabular-nums text-muted">{countingAll}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {pct(countingWeek.length > 0 ? countingWeekPerfect / countingWeek.length : null)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {pct(countingAll > 0 ? countingPerfect / countingAll : null)}
              </td>
            </tr>
            {rows.map((row) => (
              <tr
                key={row.drillType}
                className="border-t border-border/50"
                data-testid={`stats-row-${row.drillType}`}
              >
                <th scope="row" className="px-3 py-2 text-left">
                  {DRILL_LABELS[row.drillType]}
                </th>
                <td className="px-3 py-2 text-right tabular-nums text-muted">{row.sessions}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted">{row.questions}</td>
                <td className="px-3 py-2 text-right tabular-nums">{pct(row.accuracyWeek)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{pct(row.accuracyAll)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
          Problem hands recientes
        </h3>
        {recentMisses.length === 0 ? (
          <p className="text-sm text-muted">Sin errores registrados todavía — a entrenar.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-sm" data-testid="misses-list">
            {recentMisses.map((miss, i) => (
              <li key={i} className="flex items-baseline justify-between gap-2">
                <span>
                  {miss.prompt}
                  <span className="text-xs text-muted"> · {DRILL_LABELS[miss.drillType]}</span>
                </span>
                <span className="shrink-0 text-xs tabular-nums">
                  <span className="text-negative">{miss.given}</span>
                  <span className="text-muted"> → </span>
                  <span className="text-positive">{miss.correct}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

    </section>
  )
}
