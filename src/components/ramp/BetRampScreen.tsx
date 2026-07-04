import { Link } from 'react-router-dom'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, resolveActiveSpread } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { penetrationOf } from '../../core/edge/house-edge'
import { tcDistribution } from '../../core/expected/tc-distribution'
import { TableSetupForm } from './TableSetupForm'
import { PlayerSettingsForm } from './PlayerSettingsForm'
import { PresetsPanel } from './PresetsPanel'
import { BetSpreadTable } from './BetSpreadTable'
import { RampSummary } from './RampSummary'
import { EdgeDisplay } from './EdgeDisplay'

/**
 * Tab Setup del Pro Betting: settings del jugador, reglas de la mesa (con
 * penetración), presets, y el resumen del spread ACTIVO.
 */
export function BetRampScreen() {
  const rules = useTableSetupStore((s) => s.currentRules)
  const updateRules = useTableSetupStore((s) => s.updateRules)
  const input = useBetRampStore((s) => s.input)
  const updateInput = useBetRampStore((s) => s.updateInput)
  const customSpreads = useBetRampStore((s) => s.customSpreads)
  const activeSpreadId = useBetRampStore((s) => s.activeSpreadId)
  const roundsPerHour = usePreferencesStore((s) => s.preferences.defaultRoundsPerHour)
  const updatePreferences = usePreferencesStore((s) => s.update)

  const activeSpread = resolveActiveSpread(input, customSpreads, activeSpreadId)
  const distribution = tcDistribution(rules.decks, penetrationOf(rules))

  return (
    <div className="flex flex-col gap-4" data-testid="ramp-setup-tab">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <PlayerSettingsForm
            input={input}
            roundsPerHour={roundsPerHour}
            onInputChange={updateInput}
            onRoundsPerHourChange={(value) => updatePreferences({ defaultRoundsPerHour: value })}
          />

          <div
            className="rounded-xl border border-border bg-surface p-3"
            data-testid="table-rules-card"
          >
            <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
              Reglas de la mesa
            </h3>
            <TableSetupForm rules={rules} onChange={updateRules} />
          </div>

          <EdgeDisplay rules={rules} />

          <PresetsPanel />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2 text-sm">
            <span className="text-muted">
              Spread activo: <span className="font-bold text-text">{activeSpread.name}</span>
            </span>
            <Link to="/ramp/spreads" className="font-bold text-accent">
              Cambiar
            </Link>
          </div>

          <BetSpreadTable
            spread={activeSpread}
            distribution={distribution}
            unit={input.unit}
            roundsPerHour={roundsPerHour}
          />
        </div>
      </div>

      <RampSummary
        rules={rules}
        spread={activeSpread}
        bankroll={input.bankroll}
        roundsPerHour={roundsPerHour}
      />
    </div>
  )
}
