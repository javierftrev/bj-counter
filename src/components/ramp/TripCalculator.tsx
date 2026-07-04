import { useState } from 'react'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, resolveActiveSpread } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { houseEdge, penetrationOf } from '../../core/edge/house-edge'
import { tcDistribution } from '../../core/expected/tc-distribution'
import { analyzeSpread } from '../../core/ramp/spread-analysis'
import { tripRuinProbability, recommendedTripBankroll } from '../../core/ror/trip-risk'

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toFixed(0)}`
}

const TARGET_OPTIONS: ReadonlyArray<readonly [number, string]> = [
  [0.05, '5% (conservador)'],
  [0.1, '10% (estándar)'],
  [0.25, '25% (agresivo)'],
]

/**
 * Trip Calculator: cuánto cash llevar y qué riesgo carga el trip,
 * usando el spread ACTIVO y las reglas actuales. Horizonte finito real
 * (fórmula de reflexión), no el RoR de vida infinita.
 */
export function TripCalculator() {
  const rules = useTableSetupStore((s) => s.currentRules)
  const input = useBetRampStore((s) => s.input)
  const customSpreads = useBetRampStore((s) => s.customSpreads)
  const activeSpreadId = useBetRampStore((s) => s.activeSpreadId)
  const roundsPerHour = usePreferencesStore((s) => s.preferences.defaultRoundsPerHour)

  const [tripCash, setTripCash] = useState(2000)
  const [tripHours, setTripHours] = useState(10)
  const [targetRisk, setTargetRisk] = useState(0.1)

  const spread = resolveActiveSpread(input, customSpreads, activeSpreadId)
  const stats = analyzeSpread({
    spread,
    distribution: tcDistribution(rules.decks, penetrationOf(rules)),
    houseEdgeAtZero: houseEdge(rules),
    bankroll: input.bankroll,
    roundsPerHour,
  })

  const hands = Math.max(0, Math.round(tripHours * roundsPerHour * stats.playFraction))
  const risk = tripRuinProbability({
    tripBankroll: tripCash,
    evPerHand: stats.evPerHand,
    variancePerHand: stats.variancePerHand,
    hands,
  })
  const tripEv = stats.evPerHour * tripHours
  const tripSd = stats.stdDevPerHour * Math.sqrt(Math.max(0, tripHours))
  const recommended = recommendedTripBankroll({
    targetRisk,
    evPerHand: stats.evPerHand,
    variancePerHand: stats.variancePerHand,
    hands,
    maxBankroll: input.bankroll,
  })

  const riskTone =
    risk > 0.25 ? 'text-negative' : risk > 0.1 ? 'text-text' : 'text-positive'

  return (
    <div className="flex flex-col gap-4" data-testid="trip-tab">
      <div className="rounded-xl border border-border bg-surface p-3">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">
          Plan del trip
        </h3>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="trip-cash" className="text-muted">
              Cash a llevar ($)
            </label>
            <input
              id="trip-cash"
              type="number"
              inputMode="decimal"
              min={0}
              className="w-32 rounded border border-border bg-surface px-2 py-2 text-right tabular-nums text-text"
              value={tripCash}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (Number.isFinite(n) && n >= 0) setTripCash(n)
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="trip-hours" className="text-muted">
              Horas de juego
            </label>
            <input
              id="trip-hours"
              type="number"
              inputMode="numeric"
              min={1}
              className="w-32 rounded border border-border bg-surface px-2 py-2 text-right tabular-nums text-text"
              value={tripHours}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (Number.isFinite(n) && n > 0) setTripHours(n)
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="trip-target" className="text-muted">
              Riesgo objetivo
            </label>
            <select
              id="trip-target"
              className="w-40 rounded border border-border bg-surface px-2 py-2 text-text"
              value={targetRisk}
              onChange={(e) => setTargetRisk(Number(e.target.value))}
            >
              {TARGET_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Con el spread activo ({spread.name}), {roundsPerHour} rounds/hr
          {stats.playFraction < 1
            ? ` y wonging (juegas ${(stats.playFraction * 100).toFixed(0)}% de las rondas)`
            : ''}
          : ~{hands} manos jugadas en el trip.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2 flex flex-col gap-1 rounded-xl border border-border bg-surface p-4">
          <span className="text-[10px] uppercase tracking-widest text-muted">
            Riesgo de perder el cash del trip
          </span>
          <span className={`text-3xl font-bold tabular-nums ${riskTone}`} data-testid="trip-risk">
            {(risk * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-3">
          <span className="text-[10px] uppercase tracking-widest text-muted">EV del trip</span>
          <span
            className={`text-base font-bold tabular-nums ${tripEv > 0 ? 'text-positive' : 'text-negative'}`}
            data-testid="trip-ev"
          >
            {formatMoney(tripEv)}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-3">
          <span className="text-[10px] uppercase tracking-widest text-muted">±1σ del trip</span>
          <span className="text-base font-bold tabular-nums" data-testid="trip-sd">
            ± {formatMoney(tripSd)}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3" data-testid="trip-recommendation">
        <h3 className="mb-1 text-xs font-bold uppercase tracking-widest text-muted">
          Cuánto llevar
        </h3>
        {recommended !== null ? (
          <p className="text-sm">
            Para un riesgo ≤ {(targetRisk * 100).toFixed(0)}% en este trip, lleva al menos{' '}
            <span className="font-bold text-accent tabular-nums">
              {formatMoney(Math.ceil(recommended / 100) * 100)}
            </span>
            .
          </p>
        ) : (
          <p className="text-sm text-negative">
            Ni con el bankroll completo ({formatMoney(input.bankroll)}) bajas de{' '}
            {(targetRisk * 100).toFixed(0)}% — recorta horas, apuesta menos o acepta más riesgo.
          </p>
        )}
      </div>
    </div>
  )
}
