import { useState } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { formatElapsed } from '../../hooks/useTimestampTimer'
import {
  estimatedHandsPlayed,
  sessionDurationMs,
  sessionProfit,
  sessionExpenses,
  sessionNetProfit,
  sessionDollarsPerHour,
  type Session,
} from '../../types/session'

function profitClass(p: number): string {
  if (p > 0) return 'text-positive'
  if (p < 0) return 'text-negative'
  return 'text-muted'
}

function formatSigned(p: number): string {
  const abs = Math.abs(p).toFixed(0)
  if (p < 0) return `-$${abs}`
  if (p > 0) return `+$${abs}`
  return `$${abs}`
}

function formatDateShort(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function SessionItem({ session }: { readonly session: Session }) {
  const deleteSession = useSessionStore((s) => s.deleteSession)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const p = sessionProfit(session)
  const expenses = sessionExpenses(session)
  const net = sessionNetProfit(session)
  const perHour = sessionDollarsPerHour(session)
  const duration = sessionDurationMs(session)
  const fields = session.customFields ?? {}

  return (
    <li
      className="rounded-xl border border-border bg-surface"
      data-testid="session-item"
    >
      <details>
        <summary className="flex cursor-pointer items-center justify-between px-4 py-3">
          <div className="flex flex-col gap-0.5">
            <div className="text-sm font-semibold">
              {session.location ?? formatDateShort(session.startedAt)}
              <span className="ml-2 text-xs font-normal text-muted">
                {formatDateShort(session.startedAt)}
              </span>
            </div>
            <div className="text-xs text-muted tabular-nums">
              {formatElapsed(duration)} ·{' '}
              {estimatedHandsPlayed(duration, session.roundsPerHour)} manos
              {perHour !== null ? ` · ${formatSigned(Math.round(perHour))}/hr` : ''}
            </div>
          </div>
          <div className={`text-base font-bold tabular-nums ${profitClass(p)}`}>
            {formatSigned(p)}
          </div>
        </summary>

        <div className="space-y-2 border-t border-border/50 px-4 py-3 text-sm" data-testid="session-detail">
          {expenses > 0 ? (
            <div className="flex justify-between tabular-nums">
              <span className="text-muted">Gastos</span>
              <span className="text-negative">-${expenses.toFixed(0)}</span>
            </div>
          ) : null}
          {expenses > 0 ? (
            <div className="flex justify-between font-bold tabular-nums">
              <span className="text-muted">Neto del viaje</span>
              <span className={profitClass(net)}>{formatSigned(net)}</span>
            </div>
          ) : null}
          {session.notes !== null && session.notes !== '' ? (
            <p className="whitespace-pre-wrap text-muted" data-testid="session-notes">
              {session.notes}
            </p>
          ) : null}
          {Object.keys(fields).length > 0 ? (
            <div className="flex flex-wrap gap-1.5" data-testid="session-fields">
              {Object.entries(fields).map(([key, value]) => (
                <span
                  key={key}
                  className="rounded-lg bg-accent/10 px-2 py-0.5 text-xs text-accent"
                >
                  {key}
                  {value !== '' ? `: ${value}` : ''}
                </span>
              ))}
            </div>
          ) : null}
          <div className="pt-1">
            {confirmingDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">¿Borrar esta sesión?</span>
                <button
                  type="button"
                  className="rounded-lg bg-negative px-3 py-1.5 text-xs font-bold text-bg"
                  onClick={() => void deleteSession(session.id)}
                  data-testid="confirm-delete"
                >
                  Sí, borrar
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-border px-3 py-1.5 text-xs"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="text-xs text-negative"
                onClick={() => setConfirmingDelete(true)}
                data-testid="delete-session"
              >
                Eliminar sesión
              </button>
            )}
          </div>
        </div>
      </details>
    </li>
  )
}

export function SessionList() {
  const history = useSessionStore((s) => s.history)

  if (history.length === 0) {
    return (
      <div className="px-6 py-4 text-sm text-muted" data-testid="empty-history">
        No hay sesiones registradas todavía.
      </div>
    )
  }

  const totalProfit = history.reduce((sum, s) => sum + sessionProfit(s), 0)
  const totalExpenses = history.reduce((sum, s) => sum + sessionExpenses(s), 0)
  const totalNet = totalProfit - totalExpenses
  const totalHours = history.reduce((sum, s) => sum + sessionDurationMs(s), 0) / 3_600_000
  const globalPerHour = totalHours > 0 ? totalProfit / totalHours : null

  return (
    <section className="flex flex-col gap-3 px-6 py-4" aria-label="Historial de sesiones">
      <header className="flex flex-col gap-1">
        <h3 className="text-xs uppercase tracking-widest text-muted">Historial</h3>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums">
          <span className={profitClass(totalProfit)} data-testid="total-profit">
            Juego: {formatSigned(totalProfit)}
          </span>
          {totalExpenses > 0 ? (
            <>
              <span className="text-negative" data-testid="total-expenses">
                Gastos: -${totalExpenses.toFixed(0)}
              </span>
              <span className={profitClass(totalNet)} data-testid="total-net">
                Neto: {formatSigned(totalNet)}
              </span>
            </>
          ) : null}
          <span className="text-muted" data-testid="total-hours">
            {totalHours.toFixed(1)}h
          </span>
          {globalPerHour !== null ? (
            <span className="text-muted" data-testid="total-per-hour">
              {formatSigned(Math.round(globalPerHour))}/hr
            </span>
          ) : null}
        </div>
      </header>

      <ul className="flex flex-col gap-2">
        {history.map((session) => (
          <SessionItem key={session.id} session={session} />
        ))}
      </ul>
    </section>
  )
}
