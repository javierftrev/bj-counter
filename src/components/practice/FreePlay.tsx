import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { nanoid } from 'nanoid'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, resolveActiveSpread } from '../../stores/bet-ramp-store'
import { useTrainingStore } from '../../stores/training-store'
import { penetrationOf } from '../../core/edge/house-edge'
import { createShoe, isAtCutCard, decksRemaining, type Shoe } from '../../core/deck/shoe'
import { betForTC } from '../../core/ramp/bet-spread'
import {
  startRound,
  takeInsurance,
  availableActions,
  applyAction,
  playDealer,
  roundResult,
  visibleRunningCount,
  type RoundState,
  type PlayerAction,
  type RoundResult,
} from '../../core/game/round'
import { evaluateDecision, evaluateInsurance } from '../../core/game/coach'
import { handValue } from '../../core/game/hand'
import { MiniCard } from './MiniCard'

const ACTION_LABELS: Record<PlayerAction, string> = {
  hit: 'Hit',
  stand: 'Stand',
  double: 'Double',
  split: 'Split',
  surrender: 'Surrender',
}

interface SessionStats {
  hands: number
  decisions: number
  decisionsCorrect: number
  bets: number
  betsCorrect: number
  profit: number
}

const INITIAL_STATS: SessionStats = {
  hands: 0,
  decisions: 0,
  decisionsCorrect: 0,
  bets: 0,
  betsCorrect: 0,
  profit: 0,
}

function tcLabel(tc: number): string {
  return tc > 0 ? `+${tc}` : `${tc}`
}

/**
 * Free Play: juego completo (engine real) integrando counting,
 * strategy, deviations y betting, con toggles de entrenamiento — count
 * visible, coach de jugadas y coach de bets.
 */
export function FreePlay() {
  const rules = useTableSetupStore((s) => s.currentRules)
  const input = useBetRampStore((s) => s.input)
  const customSpreads = useBetRampStore((s) => s.customSpreads)
  const activeSpreadId = useBetRampStore((s) => s.activeSpreadId)
  const recordResult = useTrainingStore((s) => s.recordResult)

  const spread = resolveActiveSpread(input, customSpreads, activeSpreadId)
  const penetration = penetrationOf(rules)

  const seedRef = useRef((Date.now() & 0x7fffffff) || 1)
  const [shoe, setShoe] = useState<Shoe>(() => createShoe(rules.decks, seedRef.current))
  const [rcCarry, setRcCarry] = useState(0)
  const [round, setRound] = useState<RoundState | null>(null)
  const [result, setResult] = useState<RoundResult | null>(null)
  const [shuffledFlash, setShuffledFlash] = useState(false)

  const [showCount, setShowCount] = useState(true)
  const [coachPlays, setCoachPlays] = useState(true)
  const [coachBets, setCoachBets] = useState(true)
  const [coachMessage, setCoachMessage] = useState<string | null>(null)

  const [stats, setStats] = useState<SessionStats>(INITIAL_STATS)
  const statsRef = useRef(stats)
  statsRef.current = stats

  // El resultado agregado de la sesión se guarda al salir de la pantalla.
  useEffect(() => {
    return () => {
      const s = statsRef.current
      const questions = s.decisions + s.bets
      if (questions === 0) return
      recordResult({
        id: nanoid(),
        timestamp: Date.now(),
        drillType: 'freePlay',
        questions,
        correct: s.decisionsCorrect + s.betsCorrect,
        misses: [],
      })
    }
  }, [recordResult])

  const currentShoe = round?.shoe ?? shoe
  const runningCount = rcCarry + (round !== null ? visibleRunningCount(round) : 0)
  const decksLeft = Math.max(0.5, decksRemaining(currentShoe))
  const trueCount = Math.floor(runningCount / decksLeft)
  const suggestedBet = betForTC(spread, trueCount)

  const betOptions = useMemo(() => {
    const unique = [...new Set(spread.bets.filter((b) => b > 0))].sort((a, b) => a - b)
    return unique.length > 0 ? unique : [input.unit]
  }, [spread, input.unit])

  const placeBet = (bet: number) => {
    if (coachBets) {
      const isCorrect = bet === suggestedBet && suggestedBet > 0
      setStats((s) => ({ ...s, bets: s.bets + 1, betsCorrect: s.betsCorrect + (isCorrect ? 1 : 0) }))
      setCoachMessage(
        bet === suggestedBet
          ? null
          : `Coach: a TC ${tcLabel(trueCount)} tu spread apuesta ${suggestedBet === 0 ? '$0 (fuera)' : `$${suggestedBet}`}.`,
      )
    } else {
      setCoachMessage(null)
    }
    const next = startRound(shoe, bet, rules)
    setRound(next)
    setResult(next.phase === 'settled' ? roundResult(next) : null)
  }

  const decideInsurance = (take: boolean) => {
    if (round === null) return
    if (coachPlays) {
      const evaluated = evaluateInsurance(take, trueCount)
      setStats((s) => ({
        ...s,
        decisions: s.decisions + 1,
        decisionsCorrect: s.decisionsCorrect + (evaluated.isCorrect ? 1 : 0),
      }))
      setCoachMessage(
        evaluated.isCorrect
          ? null
          : `Coach: insurance se ${evaluated.correctTake ? 'TOMA' : 'pasa'} a TC ${tcLabel(trueCount)}.`,
      )
    }
    const next = takeInsurance(round, take)
    setRound(next)
    if (next.phase === 'settled') setResult(roundResult(next))
  }

  const act = (action: PlayerAction) => {
    if (round === null) return
    if (coachPlays) {
      const evaluated = evaluateDecision(round, action, trueCount)
      setStats((s) => ({
        ...s,
        decisions: s.decisions + 1,
        decisionsCorrect: s.decisionsCorrect + (evaluated.isCorrect ? 1 : 0),
      }))
      setCoachMessage(
        evaluated.isCorrect
          ? null
          : `Coach: la jugada era ${ACTION_LABELS[evaluated.correct]}${evaluated.deviationApplied ? ` (deviation a TC ${tcLabel(trueCount)})` : ''}.`,
      )
    }
    let next = applyAction(round, action)
    if (next.phase === 'dealerTurn') next = playDealer(next)
    setRound(next)
    if (next.phase === 'settled') setResult(roundResult(next))
  }

  // Al liquidarse la ronda, acumular profit una sola vez.
  const settledIdRef = useRef<RoundState | null>(null)
  useEffect(() => {
    if (round === null || round.phase !== 'settled' || result === null) return
    if (settledIdRef.current === round) return
    settledIdRef.current = round
    setStats((s) => ({ ...s, hands: s.hands + 1, profit: s.profit + result.net }))
  }, [round, result])

  const nextHand = () => {
    if (round === null) return
    const seen = visibleRunningCount(round)
    const nextShoe = round.shoe
    if (isAtCutCard(nextShoe, penetration)) {
      seedRef.current += 1
      setShoe(createShoe(rules.decks, seedRef.current))
      setRcCarry(0)
      setShuffledFlash(true)
    } else {
      setShoe(nextShoe)
      setRcCarry((carry) => carry + seen)
      setShuffledFlash(false)
    }
    setRound(null)
    setResult(null)
    setCoachMessage(null)
  }

  const activeHandIdx = round?.activeHandIndex ?? 0

  return (
    <section className="flex flex-col gap-3 px-3 pb-12" aria-label="Free Play">
      <header className="flex items-center justify-between pt-3">
        <div className="flex items-center gap-3">
          <Link to="/practice" className="text-sm font-bold text-accent">
            ← Drills
          </Link>
          <h1 className="text-lg font-bold">Free Play</h1>
        </div>
        <div className="text-right text-xs tabular-nums text-muted" data-testid="fp-session">
          {stats.hands} manos ·{' '}
          <span className={stats.profit >= 0 ? 'text-positive' : 'text-negative'}>
            {stats.profit >= 0 ? '+' : '-'}${Math.abs(stats.profit)}
          </span>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            className="h-5 w-5 accent-accent"
            checked={showCount}
            onChange={(e) => setShowCount(e.target.checked)}
          />
          Count
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            className="h-5 w-5 accent-accent"
            checked={coachPlays}
            onChange={(e) => setCoachPlays(e.target.checked)}
          />
          Coach jugadas
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            className="h-5 w-5 accent-accent"
            checked={coachBets}
            onChange={(e) => setCoachBets(e.target.checked)}
          />
          Coach bets
        </label>
        {showCount ? (
          <span className="ml-auto font-bold tabular-nums text-accent" data-testid="fp-count">
            RC {runningCount > 0 ? `+${runningCount}` : runningCount} · TC {tcLabel(trueCount)}
          </span>
        ) : null}
      </div>

      {shuffledFlash ? (
        <div className="rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-bold text-accent">
          Shuffle — shoe nuevo, el count se reinicia.
        </div>
      ) : null}

      {coachMessage !== null ? (
        <div
          className="rounded-xl border border-negative/40 bg-negative/10 px-3 py-2 text-sm"
          data-testid="fp-coach"
        >
          {coachMessage}
        </div>
      ) : null}

      {round === null ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="text-sm text-muted">
            ¿Cuánto apuestas?
            {coachBets && showCount ? (
              <span className="ml-1 text-xs">
                (tu spread dice {suggestedBet === 0 ? 'no jugar' : `$${suggestedBet}`})
              </span>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2" data-testid="fp-bet-options">
            {betOptions.map((bet) => (
              <button
                key={bet}
                type="button"
                className="rounded-xl border border-border bg-surface py-3 text-base font-bold tabular-nums active:scale-95"
                onClick={() => placeBet(bet)}
              >
                ${bet}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">
            {decksLeft.toFixed(1)} decks restantes · pen {(penetration * 100).toFixed(0)}% · spread{' '}
            {spread.name}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface p-4">
            <span className="text-[10px] uppercase tracking-widest text-muted">Dealer</span>
            <div className="flex gap-2" data-testid="fp-dealer">
              {round.dealerCards.map((card, i) => (
                <MiniCard
                  key={`${card.rank}-${i}`}
                  card={card}
                  hidden={i === 1 && !round.dealerHoleRevealed}
                />
              ))}
            </div>
            {round.dealerHoleRevealed ? (
              <span className="text-sm tabular-nums text-muted">
                {handValue(round.dealerCards).total}
              </span>
            ) : null}

            <div className="mt-2 flex w-full flex-col gap-2">
              {round.hands.map((hand, i) => {
                const value = handValue(hand.cards)
                const isActive = round.phase === 'playerTurn' && i === activeHandIdx
                const outcome = result?.hands[i]
                return (
                  <div
                    key={i}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${
                      isActive ? 'border-accent' : 'border-border/50'
                    }`}
                    data-testid={`fp-hand-${i}`}
                  >
                    <div className="flex gap-1.5">
                      {hand.cards.map((card, j) => (
                        <MiniCard key={`${card.rank}-${j}`} card={card} />
                      ))}
                    </div>
                    <div className="text-right text-xs tabular-nums">
                      <div className={value.total > 21 ? 'text-negative' : 'text-text'}>
                        {value.isSoft ? `${value.total} soft` : value.total}
                        {hand.isSurrendered ? ' · rendida' : ''}
                      </div>
                      <div className="text-muted">${hand.bet}</div>
                      {outcome !== undefined ? (
                        <div
                          className={
                            outcome.net > 0
                              ? 'font-bold text-positive'
                              : outcome.net < 0
                                ? 'font-bold text-negative'
                                : 'text-muted'
                          }
                        >
                          {outcome.net > 0 ? `+$${outcome.net}` : outcome.net < 0 ? `-$${Math.abs(outcome.net)}` : 'push'}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {round.phase === 'insurance' ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="rounded-xl border border-border bg-surface py-3.5 text-base font-bold active:scale-95"
                onClick={() => decideInsurance(false)}
              >
                Sin seguro
              </button>
              <button
                type="button"
                className="rounded-xl bg-accent py-3.5 text-base font-bold text-bg active:scale-95"
                onClick={() => decideInsurance(true)}
              >
                Insurance
              </button>
            </div>
          ) : null}

          {round.phase === 'playerTurn' ? (
            <div className="grid grid-cols-2 gap-2" data-testid="fp-actions">
              {availableActions(round).map((action) => (
                <button
                  key={action}
                  type="button"
                  className="rounded-xl border border-border bg-surface py-3.5 text-base font-bold active:scale-95"
                  onClick={() => act(action)}
                >
                  {ACTION_LABELS[action]}
                </button>
              ))}
            </div>
          ) : null}

          {round.phase === 'settled' && result !== null ? (
            <div className="flex flex-col gap-3">
              <div
                className={`rounded-xl border p-4 text-center text-xl font-bold tabular-nums ${
                  result.net > 0
                    ? 'border-positive/40 bg-positive/10 text-positive'
                    : result.net < 0
                      ? 'border-negative/40 bg-negative/10 text-negative'
                      : 'border-border bg-surface text-muted'
                }`}
                data-testid="fp-result"
              >
                {result.net > 0 ? `+$${result.net}` : result.net < 0 ? `-$${Math.abs(result.net)}` : 'Push'}
              </div>
              <button
                type="button"
                autoFocus
                className="rounded-xl bg-accent py-3.5 text-base font-bold text-bg active:scale-95"
                onClick={nextHand}
                data-testid="fp-next"
              >
                Siguiente mano
              </button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
