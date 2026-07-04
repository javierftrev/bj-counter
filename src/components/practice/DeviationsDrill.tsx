import { useQuizSession } from '../../hooks/useQuizSession'
import { deviationQuestion, actionLabel } from '../../core/game/scenarios'
import type { Action } from '../../core/deviations/types'
import { MiniCard } from './MiniCard'
import { DrillShell, QuizFeedback } from './DrillShell'

const PLAY_CHOICES: ReadonlyArray<readonly [Action, string]> = [
  ['H', 'Hit'],
  ['S', 'Stand'],
  ['D', 'Double'],
  ['P', 'Split'],
  ['R', 'Surrender'],
]

function tcLabel(tc: number): string {
  return tc > 0 ? `+${tc}` : `${tc}`
}

export function DeviationsDrill() {
  const quiz = useQuizSession('deviations', deviationQuestion)
  const q = quiz.question

  const answerPlay = (action: Action, label: string) => {
    if (q.kind !== 'play') return
    const isCorrect = action === q.correct
    quiz.submit(
      {
        given: label,
        correct: actionLabel(q.correct),
        isCorrect,
        explanation: `A TC ${tcLabel(q.trueCount)}, ${q.player} vs ${q.dealer === 11 ? 'A' : q.dealer === 10 ? 'T' : q.dealer} se juega ${actionLabel(q.correct)}${q.surrenderAllowed ? ' (mesa con surrender)' : ''}.`,
      },
      `${q.player} vs ${q.dealer} @ TC ${tcLabel(q.trueCount)}`,
    )
  }

  const answerInsurance = (take: boolean) => {
    if (q.kind !== 'insurance') return
    const isCorrect = take === q.correctTake
    quiz.submit(
      {
        given: take ? 'Take' : 'Pass',
        correct: q.correctTake ? 'Take' : 'Pass',
        isCorrect,
        explanation: `Insurance se toma a TC ≥ +3 (aquí TC ${tcLabel(q.trueCount)}).`,
      },
      `Insurance @ TC ${tcLabel(q.trueCount)}`,
    )
  }

  return (
    <DrillShell
      title="Deviations"
      answeredCount={quiz.answeredCount}
      correctCount={quiz.correctCount}
      streak={quiz.streak}
    >
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-surface p-4">
        <div
          className="rounded-xl bg-accent/15 px-4 py-2 text-lg font-bold tabular-nums text-accent"
          data-testid="deviation-tc"
        >
          TC {tcLabel(q.trueCount)}
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted">Dealer</span>
          <MiniCard card={q.dealerUp} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted">
            {q.kind === 'insurance' ? '¿Tomas el seguro?' : 'Tu mano'}
          </span>
          <div className="flex gap-2">
            <MiniCard card={q.playerCards[0]} />
            <MiniCard card={q.playerCards[1]} />
          </div>
        </div>
      </div>

      {quiz.answered === null ? (
        q.kind === 'insurance' ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="rounded-xl border border-border bg-surface py-3.5 text-base font-bold active:scale-95"
              onClick={() => answerInsurance(false)}
            >
              Pass
            </button>
            <button
              type="button"
              className="rounded-xl bg-accent py-3.5 text-base font-bold text-bg active:scale-95"
              onClick={() => answerInsurance(true)}
            >
              Take
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {PLAY_CHOICES.filter(
              ([action]) =>
                (action !== 'P' || q.isPair) && (action !== 'R' || q.surrenderAllowed),
            ).map(([action, label]) => (
              <button
                key={action}
                type="button"
                className="rounded-xl border border-border bg-surface py-3.5 text-base font-bold text-text active:scale-95"
                onClick={() => answerPlay(action, label)}
              >
                {label}
              </button>
            ))}
          </div>
        )
      ) : (
        <QuizFeedback answered={quiz.answered} onNext={quiz.next} />
      )}
    </DrillShell>
  )
}
