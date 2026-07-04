import { useState, type FormEvent } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'

const INPUT_CLASSES =
  'w-full rounded border border-border bg-surface px-3 py-2 text-text tabular-nums'

export function NewSessionForm() {
  const startSession = useSessionStore((s) => s.startSession)
  const rules = useTableSetupStore((s) => s.currentRules)
  const ramp = useBetRampStore((s) => s.input)
  const defaultRoundsPerHour = usePreferencesStore((s) => s.preferences.defaultRoundsPerHour)
  const updatePreferences = usePreferencesStore((s) => s.update)

  const [bankroll, setBankroll] = useState<string>('1000')
  const [location, setLocation] = useState<string>('')
  const [roundsPerHour, setRoundsPerHour] = useState<string>(String(defaultRoundsPerHour))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const startingBankroll = Number(bankroll)
    const rph = Number(roundsPerHour)
    if (!Number.isFinite(startingBankroll) || startingBankroll <= 0) return
    if (!Number.isFinite(rph) || rph <= 0) return
    updatePreferences({ defaultRoundsPerHour: rph })
    startSession({
      startingBankroll,
      location: location.trim() === '' ? null : location.trim(),
      tableRules: rules,
      betRamp: ramp,
      roundsPerHour: rph,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-6">
      <h2 className="text-xl font-bold">Nueva sesión</h2>

      <label htmlFor="startingBankroll" className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Bankroll inicial ($)</span>
        <input
          id="startingBankroll"
          type="number"
          inputMode="decimal"
          min={0}
          value={bankroll}
          onChange={(e) => setBankroll(e.target.value)}
          className={INPUT_CLASSES}
        />
      </label>

      <label htmlFor="roundsPerHour" className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Rounds por hora</span>
        <input
          id="roundsPerHour"
          type="number"
          inputMode="numeric"
          min={1}
          value={roundsPerHour}
          onChange={(e) => setRoundsPerHour(e.target.value)}
          className={INPUT_CLASSES}
        />
      </label>

      <label htmlFor="location" className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Location (opcional)</span>
        <input
          id="location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Casino, mesa, etc."
          className={INPUT_CLASSES}
        />
      </label>

      <button
        type="submit"
        className="mt-2 rounded-xl bg-accent px-4 py-3 text-base font-bold text-bg active:scale-95"
      >
        Iniciar sesión
      </button>
    </form>
  )
}
