import { Link } from 'react-router-dom'
import { usePracticeStore } from '../../stores/practice-store'
import { useTrainingStore } from '../../stores/training-store'
import { accuracyOf, type DrillType } from '../../types/training'

interface DrillCard {
  readonly to: string
  readonly title: string
  readonly description: string
  readonly drillType: DrillType | null
}

const DRILLS: readonly DrillCard[] = [
  {
    to: '/practice/counting',
    title: 'Conteo',
    description: 'Cartas pasando — mantén el running count',
    drillType: 'counting',
  },
  {
    to: '/practice/basic',
    title: 'Basic Strategy',
    description: 'La jugada correcta de cada mano, sin count',
    drillType: 'basicStrategy',
  },
  {
    to: '/practice/deviations',
    title: 'Deviations',
    description: 'I18 + Fab 4 + insurance según el TC',
    drillType: 'deviations',
  },
  {
    to: '/practice/tc',
    title: 'True Count',
    description: 'RC y decks restantes → TC floored',
    drillType: 'tcConversion',
  },
  {
    to: '/practice/bets',
    title: 'Bet Spread',
    description: 'Qué apuesta va con cada TC según tu spread',
    drillType: 'betSpread',
  },
  {
    to: '/practice/free',
    title: 'Free Play',
    description: 'Juego completo: count + strategy + bets con coach',
    drillType: 'freePlay',
  },
]

function lastAccuracy(drillType: DrillType, results: ReturnType<typeof useTrainingStore.getState>['results']): string | null {
  const latest = results.find((r) => r.drillType === drillType)
  if (latest === undefined) return null
  return `${Math.round(accuracyOf(latest) * 100)}%`
}

export function PracticeHub() {
  const activeDrill = usePracticeStore((s) => s.activeDrill)
  const hydrated = usePracticeStore((s) => s.hydrated)
  const results = useTrainingStore((s) => s.results)
  const countingHistory = usePracticeStore((s) => s.history)

  return (
    <section className="flex flex-col gap-4 px-3 pb-12" aria-label="Training Suite">
      <header className="pt-3">
        <h1 className="text-xl font-bold">Training Suite</h1>
        <p className="text-sm text-muted">Precisión al 100% — así se le gana al casino.</p>
      </header>

      {hydrated && activeDrill !== null ? (
        <Link
          to="/practice/counting"
          className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-bold text-accent"
          data-testid="hub-resume-banner"
        >
          Tienes un drill de conteo interrumpido — continúalo →
        </Link>
      ) : null}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {DRILLS.map((drill) => {
          const accuracy =
            drill.drillType === 'counting'
              ? countingHistory.length > 0
                ? `${Math.round(
                    (countingHistory.slice(0, 10).filter((r) => r.accuracy === 1).length /
                      Math.min(10, countingHistory.length)) *
                      100,
                  )}%`
                : null
              : drill.drillType !== null
                ? lastAccuracy(drill.drillType, results)
                : null
          return (
            <Link
              key={drill.to}
              to={drill.to}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-4 active:scale-[0.98]"
              data-testid={`hub-${drill.to.split('/').pop() ?? ''}`}
            >
              <div>
                <div className="text-base font-bold">{drill.title}</div>
                <div className="text-xs text-muted">{drill.description}</div>
              </div>
              {accuracy !== null ? (
                <span className="shrink-0 rounded-lg bg-accent/10 px-2 py-1 text-xs font-bold tabular-nums text-accent">
                  {accuracy}
                </span>
              ) : null}
            </Link>
          )
        })}
      </div>

      <Link
        to="/practice/stats"
        className="rounded-xl border border-border bg-surface px-4 py-3 text-center text-sm font-bold text-text active:scale-[0.98]"
        data-testid="hub-stats-link"
      >
        Ver Training Stats
      </Link>
    </section>
  )
}
