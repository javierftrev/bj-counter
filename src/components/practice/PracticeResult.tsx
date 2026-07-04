import type { PracticeRound } from '../../types/practice'
import { formatElapsed } from '../../hooks/useTimestampTimer'

type PracticeResultProps = {
  readonly round: PracticeRound
  readonly onNewDrill: () => void
}

export function PracticeResult({ round, onNewDrill }: PracticeResultProps) {
  const correct = round.accuracy === 1
  const diff = round.finalRcUser - round.finalRcCorrect

  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <div className="text-xs uppercase tracking-widest text-muted">Resultado del drill</div>

      <div
        className={`text-6xl font-bold ${correct ? 'text-positive' : 'text-negative'}`}
        data-testid="result-headline"
      >
        {correct ? '✓ Perfecto' : '✗ Off'}
      </div>

      <div className="grid w-full max-w-xs grid-cols-2 gap-3">
        <Stat label="Tu count" value={formatSigned(round.finalRcUser)} />
        <Stat label="Correcto" value={formatSigned(round.finalRcCorrect)} />
        <Stat label="Cartas vistas" value={`${round.cardsShown}`} />
        <Stat label="Tiempo" value={formatElapsed(round.durationMs)} />
      </div>

      {!correct && (
        <div className="text-sm text-muted" data-testid="diff-hint">
          Diferencia: {diff > 0 ? '+' : ''}
          {diff}
        </div>
      )}

      <button
        type="button"
        className="w-full max-w-xs rounded-xl bg-accent py-3 text-base font-bold text-bg active:scale-95"
        onClick={onNewDrill}
      >
        Nuevo drill
      </button>
    </div>
  )
}

function formatSigned(n: number): string {
  return n > 0 ? `+${n}` : `${n}`
}

type StatProps = {
  readonly label: string
  readonly value: string
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3 text-center">
      <div className="text-xs uppercase tracking-widest text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
    </div>
  )
}
