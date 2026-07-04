import { formatElapsed } from '../../hooks/useTimestampTimer'

type SessionTimerProps = {
  readonly elapsedMs: number
  readonly isPaused: boolean
}

export function SessionTimer({ elapsedMs, isPaused }: SessionTimerProps) {
  return (
    <div className="flex flex-col items-center gap-1" role="status" aria-live="polite">
      <div className="text-xs uppercase tracking-widest text-muted">
        {isPaused ? 'Pausado' : 'Tiempo'}
      </div>
      <div
        className={`text-5xl font-bold tabular-nums ${isPaused ? 'text-muted' : 'text-text'}`}
        data-testid="session-timer"
      >
        {formatElapsed(elapsedMs)}
      </div>
    </div>
  )
}
