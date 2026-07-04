import { useState } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { useTimestampTimer } from '../../hooks/useTimestampTimer'
import { SessionTimer } from './SessionTimer'
import { estimatedHandsPlayed } from '../../types/session'

export function ActiveSessionPanel() {
  const active = useSessionStore((s) => s.active)
  const pauseSession = useSessionStore((s) => s.pauseSession)
  const resumeSession = useSessionStore((s) => s.resumeSession)
  const endSession = useSessionStore((s) => s.endSession)

  const [endingBankroll, setEndingBankroll] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [expenses, setExpenses] = useState<string>('')
  const [fieldKey, setFieldKey] = useState<string>('')
  const [fieldValue, setFieldValue] = useState<string>('')
  const [customFields, setCustomFields] = useState<Record<string, string>>({})

  const elapsed = useTimestampTimer(
    active?.startedAt ?? null,
    active?.pausedDuration ?? 0,
    active?.isPaused ?? false,
    active?.pauseStartedAt ?? null,
  )

  if (active === null) return null

  const estimatedHands = estimatedHandsPlayed(elapsed, active.roundsPerHour)

  const addField = () => {
    const key = fieldKey.trim()
    if (key === '') return
    setCustomFields((fields) => ({ ...fields, [key]: fieldValue.trim() }))
    setFieldKey('')
    setFieldValue('')
  }

  const removeField = (key: string) => {
    setCustomFields((fields) => {
      const { [key]: _removed, ...rest } = fields
      return rest
    })
  }

  const handleEnd = async () => {
    const value = Number(endingBankroll)
    if (!Number.isFinite(value)) return
    const expensesValue = Number(expenses)
    await endSession({
      endingBankroll: value,
      notes: notes.trim() === '' ? undefined : notes.trim(),
      expenses: Number.isFinite(expensesValue) && expensesValue > 0 ? expensesValue : undefined,
      customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
    })
    setEndingBankroll('')
    setNotes('')
    setExpenses('')
    setCustomFields({})
  }

  return (
    <section className="flex flex-col gap-5 p-6" aria-label="Active session">
      <SessionTimer elapsedMs={elapsed} isPaused={active.isPaused} />

      <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-muted">Hands (est.)</span>
          <span className="text-2xl font-bold tabular-nums" data-testid="hands-count">
            {estimatedHands}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs uppercase tracking-widest text-muted">Rounds/hr</span>
          <span className="text-base font-semibold tabular-nums">{active.roundsPerHour}</span>
        </div>
      </div>

      <button
        type="button"
        className="w-full rounded-xl border border-border bg-surface py-3 text-base text-text active:scale-95"
        onClick={active.isPaused ? resumeSession : pauseSession}
      >
        {active.isPaused ? 'Reanudar' : 'Pausar'}
      </button>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <label htmlFor="endingBankroll" className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Bankroll final</span>
          <input
            id="endingBankroll"
            type="number"
            inputMode="decimal"
            value={endingBankroll}
            onChange={(e) => setEndingBankroll(e.target.value)}
            placeholder={`${active.startingBankroll}`}
            className="w-full rounded border border-border bg-bg px-3 py-2 text-text tabular-nums"
          />
        </label>

        <label htmlFor="expenses" className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Gastos del viaje ($, opcional)</span>
          <input
            id="expenses"
            type="number"
            inputMode="decimal"
            min={0}
            value={expenses}
            onChange={(e) => setExpenses(e.target.value)}
            placeholder="0"
            className="w-full rounded border border-border bg-bg px-3 py-2 text-text tabular-nums"
          />
        </label>

        <label htmlFor="notes" className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Notas (opcional)</span>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full rounded border border-border bg-bg px-3 py-2 text-text"
          />
        </label>

        <details className="text-sm">
          <summary className="cursor-pointer py-1 text-muted">
            Intel del casino (campos custom)
          </summary>
          <div className="mt-2 space-y-2">
            {Object.entries(customFields).map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-2 rounded border border-border/60 px-2 py-1.5"
                data-testid={`custom-field-${key}`}
              >
                <span>
                  <span className="font-bold">{key}</span>
                  {value !== '' ? `: ${value}` : ''}
                </span>
                <button
                  type="button"
                  className="text-xs text-negative"
                  onClick={() => removeField(key)}
                  aria-label={`Quitar ${key}`}
                >
                  Quitar
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                aria-label="Campo"
                placeholder="pen"
                value={fieldKey}
                onChange={(e) => setFieldKey(e.target.value)}
                className="min-w-0 flex-1 rounded border border-border bg-bg px-2 py-1.5 text-text"
              />
              <input
                aria-label="Valor"
                placeholder="75%"
                value={fieldValue}
                onChange={(e) => setFieldValue(e.target.value)}
                className="min-w-0 flex-1 rounded border border-border bg-bg px-2 py-1.5 text-text"
              />
              <button
                type="button"
                className="rounded border border-border px-3 py-1.5 text-sm font-bold disabled:opacity-40"
                onClick={addField}
                disabled={fieldKey.trim() === ''}
              >
                +
              </button>
            </div>
          </div>
        </details>

        <button
          type="button"
          className="w-full rounded-xl bg-negative px-4 py-3 text-base font-bold text-bg active:scale-95 disabled:opacity-50"
          onClick={handleEnd}
          disabled={endingBankroll === '' || !Number.isFinite(Number(endingBankroll))}
        >
          Terminar sesión
        </button>
      </div>
    </section>
  )
}
