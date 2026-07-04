import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useQuizSession } from '../../hooks/useQuizSession'
import { betQuestion } from '../../core/game/scenarios'
import { useBetRampStore, resolveActiveSpread } from '../../stores/bet-ramp-store'
import { DrillShell, QuizFeedback } from './DrillShell'

export function BetSpreadDrill() {
  const input = useBetRampStore((s) => s.input)
  const customSpreads = useBetRampStore((s) => s.customSpreads)
  const activeSpreadId = useBetRampStore((s) => s.activeSpreadId)

  const spread = resolveActiveSpread(input, customSpreads, activeSpreadId)

  const generate = useCallback(
    (rng: () => number) => betQuestion(rng, spread),
    [spread],
  )
  const quiz = useQuizSession('betSpread', generate)
  const q = quiz.question

  const answer = (bet: number) => {
    const isCorrect = bet === q.correctBet
    quiz.submit(
      {
        given: bet === 0 ? 'Fuera' : `$${bet}`,
        correct: q.correctBet === 0 ? 'Fuera (wong out)' : `$${q.correctBet}`,
        isCorrect,
        explanation: `Tu spread "${spread.name}" apuesta ${q.correctBet === 0 ? 'nada (sales de la mesa)' : `$${q.correctBet}`} a TC ${q.trueCount > 0 ? `+${q.trueCount}` : q.trueCount}.`,
      },
      `TC ${q.trueCount > 0 ? `+${q.trueCount}` : q.trueCount}`,
    )
  }

  return (
    <DrillShell
      title="Bet Spread"
      answeredCount={quiz.answeredCount}
      correctCount={quiz.correctCount}
      streak={quiz.streak}
    >
      <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface p-5">
        <span className="text-[10px] uppercase tracking-widest text-muted">True count</span>
        <span className="text-4xl font-bold tabular-nums text-accent" data-testid="bet-question-tc">
          {q.trueCount > 0 ? `+${q.trueCount}` : q.trueCount}
        </span>
        <span className="text-xs text-muted">
          Spread activo: {spread.name} ·{' '}
          <Link to="/ramp/spreads" className="font-bold text-accent">
            cambiar
          </Link>
        </span>
      </div>

      {quiz.answered === null ? (
        <div className="grid grid-cols-2 gap-2" data-testid="bet-options">
          {q.options.map((bet) => (
            <button
              key={bet}
              type="button"
              className="rounded-xl border border-border bg-surface py-3.5 text-base font-bold tabular-nums text-text active:scale-95"
              onClick={() => answer(bet)}
            >
              {bet === 0 ? 'Fuera' : `$${bet}`}
            </button>
          ))}
        </div>
      ) : (
        <QuizFeedback answered={quiz.answered} onNext={quiz.next} />
      )}
    </DrillShell>
  )
}
