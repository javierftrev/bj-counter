import { lazy, Suspense } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { sessionsToCsv } from '../../core/export/sessions-csv'
import { NewSessionForm } from './NewSessionForm'
import { ActiveSessionPanel } from './ActiveSessionPanel'
import { SessionList } from './SessionList'

// Recharts pesa ~100 kB gzip — fuera del bundle principal.
const ProfitChart = lazy(() =>
  import('./ProfitChart').then((m) => ({ default: m.ProfitChart })),
)

function downloadCsv(content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `bj-counter-sesiones-${new Date().toISOString().slice(0, 10)}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function SessionsScreen() {
  const active = useSessionStore((s) => s.active)
  const history = useSessionStore((s) => s.history)

  return (
    <section className="flex flex-col gap-2 pb-8" aria-label="Sessions">
      {active === null ? <NewSessionForm /> : <ActiveSessionPanel />}
      <Suspense fallback={<div className="px-6 py-4 text-sm text-muted">Cargando chart…</div>}>
        <ProfitChart sessions={history} />
      </Suspense>
      <SessionList />
      {history.length > 0 ? (
        <div className="px-6 pb-2">
          <button
            type="button"
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-text active:scale-95"
            onClick={() => downloadCsv(sessionsToCsv(history))}
            data-testid="export-csv"
          >
            Exportar sesiones (CSV)
          </button>
        </div>
      ) : null}
    </section>
  )
}
