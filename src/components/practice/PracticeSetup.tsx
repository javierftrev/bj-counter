import { useState } from 'react'
import type { PracticeSpeed } from '../../types/practice'

type PracticeSetupProps = {
  readonly defaultSpeed: PracticeSpeed
  readonly defaultDeckCount: number
  readonly onStart: (input: { speed: PracticeSpeed; deckCount: number }) => void
}

const SPEED_OPTIONS: ReadonlyArray<{ value: PracticeSpeed; label: string }> = [
  { value: 'slow', label: 'Lenta (2s)' },
  { value: 'medium', label: 'Media (1s)' },
  { value: 'fast', label: 'Rápida (0.5s)' },
  { value: 'casino', label: 'Casino (0.25s)' },
]

const DECK_OPTIONS = [1, 2, 4, 6, 8] as const

const SELECT_CLASSES = 'rounded border border-border bg-surface px-2 py-1 text-text'

export function PracticeSetup({ defaultSpeed, defaultDeckCount, onStart }: PracticeSetupProps) {
  const [speed, setSpeed] = useState<PracticeSpeed>(defaultSpeed)
  const [deckCount, setDeckCount] = useState<number>(defaultDeckCount)

  return (
    <div className="flex flex-col gap-4 p-6">
      <h2 className="text-xl font-bold">Practice Setup</h2>

      <label htmlFor="speed" className="flex items-center justify-between">
        <span className="text-sm text-muted">Velocidad</span>
        <select
          id="speed"
          className={SELECT_CLASSES}
          value={speed}
          onChange={(e) => setSpeed(e.target.value as PracticeSpeed)}
        >
          {SPEED_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label htmlFor="decks" className="flex items-center justify-between">
        <span className="text-sm text-muted">Decks</span>
        <select
          id="decks"
          className={SELECT_CLASSES}
          value={deckCount}
          onChange={(e) => setDeckCount(Number(e.target.value))}
        >
          {DECK_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className="rounded-xl bg-accent px-4 py-3 text-base font-bold text-bg transition active:scale-95"
        onClick={() => onStart({ speed, deckCount })}
      >
        Iniciar drill
      </button>
    </div>
  )
}
