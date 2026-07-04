import type { ReactNode, ChangeEvent } from 'react'
import type { BetRampInput } from '../../core/ramp/bet-ramp'

interface PlayerSettingsFormProps {
  readonly input: BetRampInput
  readonly roundsPerHour: number
  readonly onInputChange: (patch: Partial<BetRampInput>) => void
  readonly onRoundsPerHourChange: (value: number) => void
}

const INPUT_CLASSES =
  'w-full rounded border border-border bg-surface px-2 py-1 text-right text-text tabular-nums'

export function PlayerSettingsForm({
  input,
  roundsPerHour,
  onInputChange,
  onRoundsPerHourChange,
}: PlayerSettingsFormProps) {
  const onNumber =
    (key: keyof BetRampInput) =>
    (e: ChangeEvent<HTMLInputElement>) => {
      const num = Number(e.target.value)
      if (!Number.isFinite(num)) return
      onInputChange({ [key]: num } as Partial<BetRampInput>)
    }

  const onWongOut = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    if (value === '') {
      onInputChange({ wongOutTC: null })
      return
    }
    const num = Number(value)
    if (!Number.isFinite(num)) return
    onInputChange({ wongOutTC: num })
  }

  return (
    <fieldset
      className="space-y-3 rounded-xl border border-border bg-surface p-3"
      data-testid="player-settings"
    >
      <legend className="px-1 text-xs font-bold uppercase tracking-widest text-muted">
        Jugador
      </legend>

      <Field label="Bankroll disponible" htmlFor="bankroll">
        <input
          id="bankroll"
          className={INPUT_CLASSES}
          type="number"
          inputMode="decimal"
          min={0}
          value={input.bankroll}
          onChange={onNumber('bankroll')}
        />
      </Field>

      <Field label="Rounds por hora" htmlFor="roundsPerHour">
        <input
          id="roundsPerHour"
          className={INPUT_CLASSES}
          type="number"
          inputMode="numeric"
          min={1}
          value={roundsPerHour}
          onChange={(e) => {
            const num = Number(e.target.value)
            if (Number.isFinite(num) && num > 0) onRoundsPerHourChange(num)
          }}
        />
      </Field>

      <Field label="Unidad ($)" htmlFor="unit">
        <input
          id="unit"
          className={INPUT_CLASSES}
          type="number"
          inputMode="decimal"
          min={1}
          value={input.unit}
          onChange={onNumber('unit')}
        />
      </Field>

      <Field label="Max spread (×u)" htmlFor="maxRatio">
        <input
          id="maxRatio"
          className={INPUT_CLASSES}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={input.maxRatio}
          onChange={onNumber('maxRatio')}
        />
      </Field>

      <Field label="Wong out (TC ≤)" htmlFor="wongOutTC">
        <input
          id="wongOutTC"
          className={INPUT_CLASSES}
          type="number"
          inputMode="numeric"
          step={1}
          placeholder="off"
          value={input.wongOutTC ?? ''}
          onChange={onWongOut}
        />
      </Field>
    </fieldset>
  )
}

interface FieldProps {
  readonly label: string
  readonly htmlFor: string
  readonly children: ReactNode
}

function Field({ label, htmlFor, children }: FieldProps) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <label htmlFor={htmlFor} className="text-muted">
        {label}
      </label>
      <div className="w-32">{children}</div>
    </div>
  )
}
