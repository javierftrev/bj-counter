import { useEffect, useState, type FormEvent } from 'react'
import { usePracticeStore } from '../../stores/practice-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { shouldAutoResume, drillTotalCards } from '../../types/practice'
import { PracticeSetup } from './PracticeSetup'
import { PracticeRunner } from './PracticeRunner'
import { PracticeResult } from './PracticeResult'

type Phase = 'setup' | 'resumePrompt' | 'running' | 'inputCount' | 'result'

export function PracticeScreen() {
  const activeDrill = usePracticeStore((s) => s.activeDrill)
  const hydrated = usePracticeStore((s) => s.hydrated)
  const startDrill = usePracticeStore((s) => s.startDrill)
  const resumeDrill = usePracticeStore((s) => s.resumeDrill)
  const tick = usePracticeStore((s) => s.tick)
  const completeDrill = usePracticeStore((s) => s.completeDrill)
  const abandonDrill = usePracticeStore((s) => s.abandonDrill)
  const lastRound = usePracticeStore((s) => s.history[0])

  const defaultSpeed = usePreferencesStore((s) => s.preferences.defaultPracticeSpeed)
  const defaultDeckCount = usePreferencesStore((s) => s.preferences.defaultDeckCount)

  const [phase, setPhase] = useState<Phase>('setup')
  const [countInput, setCountInput] = useState<string>('')

  // La hidratación de IndexedDB es async: al primer render activeDrill siempre
  // es null. La decisión de resume se toma cuando hydrated se vuelve true —
  // drill reciente (< 15 min) continúa solo, drill viejo pregunta.
  useEffect(() => {
    if (!hydrated) return
    const drill = usePracticeStore.getState().activeDrill
    if (drill === null) return
    setPhase((current) => {
      if (current !== 'setup') return current
      return shouldAutoResume(drill) ? 'running' : 'resumePrompt'
    })
  }, [hydrated])

  const handleStart = (input: { speed: typeof defaultSpeed; deckCount: number }) => {
    startDrill(input)
    setPhase('running')
  }

  const handleResume = () => {
    if (resumeDrill()) setPhase('running')
  }

  const handleRestart = async () => {
    await abandonDrill()
    setPhase('setup')
  }

  const handleDone = () => {
    setCountInput('')
    setPhase('inputCount')
  }

  const handleAbandon = async () => {
    await abandonDrill()
    setPhase('setup')
  }

  const handleSubmitCount = async (e: FormEvent) => {
    e.preventDefault()
    const value = Number(countInput)
    if (!Number.isFinite(value)) return
    await completeDrill(value)
    setPhase('result')
  }

  const handleNewDrill = () => {
    setPhase('setup')
  }

  if (phase === 'resumePrompt' && activeDrill !== null) {
    return (
      <section
        className="flex flex-col items-center gap-6 p-6 text-center"
        aria-label="Drill interrumpido"
        data-testid="resume-prompt"
      >
        <h2 className="text-xl font-bold">Drill interrumpido</h2>
        <p className="max-w-xs text-sm text-muted">
          Dejaste un drill a medias: carta {activeDrill.position} de{' '}
          {drillTotalCards(activeDrill.deckCount)} ({activeDrill.deckCount} decks). El shoe se
          reconstruye exactamente donde quedó.
        </p>
        <div className="flex w-full max-w-xs gap-3">
          <button
            type="button"
            className="flex-1 rounded-xl border border-border bg-surface py-3 text-sm text-muted active:scale-95"
            onClick={handleRestart}
          >
            Reiniciar
          </button>
          <button
            type="button"
            className="flex-1 rounded-xl bg-accent py-3 text-base font-bold text-bg active:scale-95"
            onClick={handleResume}
          >
            Continuar
          </button>
        </div>
      </section>
    )
  }

  if (phase === 'running' && activeDrill !== null) {
    return (
      <PracticeRunner
        drill={activeDrill}
        onTick={tick}
        onDone={handleDone}
        onAbandon={handleAbandon}
      />
    )
  }

  if (phase === 'inputCount') {
    return (
      <form onSubmit={handleSubmitCount} className="flex flex-col gap-4 p-6">
        <h2 className="text-xl font-bold">¿Cuál es tu running count?</h2>
        <input
          type="number"
          inputMode="numeric"
          autoFocus
          value={countInput}
          onChange={(e) => setCountInput(e.target.value)}
          className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-3xl text-text tabular-nums"
          aria-label="Running count final"
        />
        <button
          type="submit"
          className="rounded-xl bg-accent px-4 py-3 text-base font-bold text-bg active:scale-95"
        >
          Validar
        </button>
      </form>
    )
  }

  if (phase === 'result' && lastRound !== undefined) {
    return <PracticeResult round={lastRound} onNewDrill={handleNewDrill} />
  }

  return (
    <PracticeSetup
      defaultSpeed={defaultSpeed}
      defaultDeckCount={defaultDeckCount}
      onStart={handleStart}
    />
  )
}
