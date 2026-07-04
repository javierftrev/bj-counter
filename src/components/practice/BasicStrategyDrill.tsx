import { useQuizSession } from '../../hooks/useQuizSession'
import { basicStrategyQuestion, actionLabel } from '../../core/game/scenarios'
import type { Action } from '../../core/deviations/types'
import { MiniCard } from './MiniCard'
import { DrillShell, QuizFeedback } from './DrillShell'

const CHOICES: ReadonlyArray<readonly [Action, string]> = [
  ['H', 'Hit'],
  ['S', 'Stand'],
  ['D', 'Double'],
  ['P', 'Split'],
]

function handLabel(q: ReturnType<typeof basicStrategyQuestion>): string {
  if (q.isPair) return `Par de ${q.playerCards[0]?.rank}`
  return `${q.isSoft ? 'Soft' : 'Hard'} ${q.player}`
}

export function BasicStrategyDrill() {
  const quiz = useQuizSession('basicStrategy', basicStrategyQuestion)
  const q = quiz.question

  const answer = (action: Action, label: string) => {
    const isCorrect = action === q.correct
    quiz.submit(
      {
        given: label,
        correct: actionLabel(q.correct),
        isCorrect,
        explanation: `${handLabel(q)} contra ${q.dealerUp.rank}: ${actionLabel(q.correct)} por basic strategy.`,
      },
      `${handLabel(q)} vs ${q.dealerUp.rank}`,
    )
  }

  return (
    <DrillShell
      title="Basic Strategy"
      answeredCount={quiz.answeredCount}
      correctCount={quiz.correctCount}
      streak={quiz.streak}
    >
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted">Dealer</span>
          <MiniCard card={q.dealerUp} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted">Tu mano</span>
          <div className="flex gap-2" data-testid="player-cards">
            <MiniCard card={q.playerCards[0]} />
            <MiniCard card={q.playerCards[1]} />
          </div>
          <span className="text-sm text-muted">{handLabel(q)}</span>
        </div>
      </div>

      {quiz.answered === null ? (
        <div className="grid grid-cols-2 gap-2">
          {CHOICES.filter(([action]) => action !== 'P' || q.isPair).map(([action, label]) => (
            <button
              key={action}
              type="button"
              className="rounded-xl border border-border bg-surface py-3.5 text-base font-bold text-text active:scale-95"
              onClick={() => answer(action, label)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : (
        <QuizFeedback answered={quiz.answered} onNext={quiz.next} />
      )}
    </DrillShell>
  )
}
