import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { QuizAnswer } from '../../hooks/useQuizSession'
import { useHapticFeedback } from '../../hooks/useHapticFeedback'
import { usePreferencesStore } from '../../stores/preferences-store'

interface DrillShellProps {
  readonly title: string
  readonly answeredCount: number
  readonly correctCount: number
  readonly streak: number
  readonly children: ReactNode
}

/** Marco común de los drills de quiz: back, título, score y racha. */
export function DrillShell({ title, answeredCount, correctCount, streak, children }: DrillShellProps) {
  return (
    <section className="flex flex-col gap-4 px-3 pb-12" aria-label={title}>
      <header className="flex items-center justify-between pt-3">
        <div className="flex items-center gap-3">
          <Link to="/practice" className="text-sm font-bold text-accent">
            ← Drills
          </Link>
          <h1 className="text-lg font-bold">{title}</h1>
        </div>
        <div className="text-right text-xs text-muted">
          <div data-testid="quiz-score" className="tabular-nums">
            {correctCount}/{answeredCount}
          </div>
          {streak >= 3 ? (
            <div className="font-bold text-positive tabular-nums">racha {streak}</div>
          ) : null}
        </div>
      </header>
      {children}
    </section>
  )
}

interface FeedbackProps {
  readonly answered: QuizAnswer
  readonly onNext: () => void
}

export function QuizFeedback({ answered, onNext }: FeedbackProps) {
  const hapticEnabled = usePreferencesStore((s) => s.preferences.hapticEnabled)
  const vibrate = useHapticFeedback(hapticEnabled)

  useEffect(() => {
    vibrate(answered.isCorrect ? 'light' : 'heavy')
  }, [answered, vibrate])

  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border p-4 ${
        answered.isCorrect ? 'border-positive/40 bg-positive/10' : 'border-negative/40 bg-negative/10'
      }`}
      data-testid="quiz-feedback"
    >
      <div className="text-base font-bold">
        {answered.isCorrect ? (
          <span className="text-positive">✓ Correcto</span>
        ) : (
          <span className="text-negative">✗ La jugada es {answered.correct}</span>
        )}
      </div>
      {answered.explanation !== null ? (
        <p className="text-sm text-muted">{answered.explanation}</p>
      ) : null}
      <button
        type="button"
        autoFocus
        className="rounded-xl bg-accent px-4 py-3 text-base font-bold text-bg active:scale-95"
        onClick={onNext}
        data-testid="quiz-next"
      >
        Siguiente
      </button>
    </div>
  )
}
