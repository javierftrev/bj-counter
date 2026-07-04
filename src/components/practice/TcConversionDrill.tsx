import { useState, type FormEvent } from 'react'
import { useQuizSession } from '../../hooks/useQuizSession'
import { tcQuestion } from '../../core/game/scenarios'
import { DrillShell, QuizFeedback } from './DrillShell'

export function TcConversionDrill() {
  const quiz = useQuizSession('tcConversion', tcQuestion)
  const q = quiz.question
  const [input, setInput] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const value = Number(input)
    if (!Number.isFinite(value)) return
    const isCorrect = value === q.correct
    quiz.submit(
      {
        given: String(value),
        correct: String(q.correct),
        isCorrect,
        explanation: `TC = floor(RC / decks) = floor(${q.runningCount} / ${q.decksRemaining}) = ${q.correct}. Siempre hacia abajo, también en negativos.`,
      },
      `RC ${q.runningCount} con ${q.decksRemaining} decks`,
    )
  }

  const next = () => {
    setInput('')
    quiz.next()
  }

  return (
    <DrillShell
      title="True Count"
      answeredCount={quiz.answeredCount}
      correctCount={quiz.correctCount}
      streak={quiz.streak}
    >
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-surface p-4">
          <span className="text-[10px] uppercase tracking-widest text-muted">Running count</span>
          <span className="text-3xl font-bold tabular-nums" data-testid="tc-question-rc">
            {q.runningCount > 0 ? `+${q.runningCount}` : q.runningCount}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-surface p-4">
          <span className="text-[10px] uppercase tracking-widest text-muted">Decks restantes</span>
          <span className="text-3xl font-bold tabular-nums" data-testid="tc-question-decks">
            {q.decksRemaining}
          </span>
        </div>
      </div>

      {quiz.answered === null ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label htmlFor="tc-answer" className="text-sm text-muted">
            ¿True count (floored)?
          </label>
          <input
            id="tc-answer"
            type="number"
            inputMode="numeric"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-center text-3xl tabular-nums text-text"
          />
          <button
            type="submit"
            className="rounded-xl bg-accent px-4 py-3 text-base font-bold text-bg active:scale-95 disabled:opacity-40"
            disabled={input.trim() === ''}
          >
            Validar
          </button>
        </form>
      ) : (
        <QuizFeedback answered={quiz.answered} onNext={next} />
      )}
    </DrillShell>
  )
}
