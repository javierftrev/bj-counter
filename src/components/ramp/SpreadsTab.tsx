import { useMemo, useState } from 'react'
import { nanoid } from 'nanoid'
import { useTableSetupStore } from '../../stores/table-setup-store'
import {
  useBetRampStore,
  availableSpreads,
  SUGGESTED_SPREAD_ID,
} from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { houseEdge, penetrationOf } from '../../core/edge/house-edge'
import { tcDistribution } from '../../core/expected/tc-distribution'
import { SPREAD_BUCKETS, spreadRatio, type SpreadDefinition } from '../../core/ramp/bet-spread'
import { analyzeSpread, type SpreadStats } from '../../core/ramp/spread-analysis'
import { tcBucketLabel } from './BetSpreadTable'

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toFixed(2)}`
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${(value * 100).toFixed(1)}%`
}

function formatHours(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  return `${value.toFixed(0)} h`
}

/**
 * Tab Spreads: elegir el spread activo, editarlo manualmente por TC y
 * comparar todos lado a lado.
 */
export function SpreadsTab() {
  const rules = useTableSetupStore((s) => s.currentRules)
  const input = useBetRampStore((s) => s.input)
  const customSpreads = useBetRampStore((s) => s.customSpreads)
  const activeSpreadId = useBetRampStore((s) => s.activeSpreadId)
  const setActiveSpread = useBetRampStore((s) => s.setActiveSpread)
  const saveCustomSpread = useBetRampStore((s) => s.saveCustomSpread)
  const deleteCustomSpread = useBetRampStore((s) => s.deleteCustomSpread)
  const roundsPerHour = usePreferencesStore((s) => s.preferences.defaultRoundsPerHour)

  const spreads = availableSpreads(input, customSpreads)
  const distribution = tcDistribution(rules.decks, penetrationOf(rules))
  const edge = houseEdge(rules)

  const statsBySpread = useMemo(() => {
    const map = new Map<string, SpreadStats>()
    for (const spread of spreads) {
      map.set(
        spread.id,
        analyzeSpread({
          spread,
          distribution,
          houseEdgeAtZero: edge,
          bankroll: input.bankroll,
          roundsPerHour,
        }),
      )
    }
    return map
  }, [spreads, distribution, edge, input.bankroll, roundsPerHour])

  // Editor: draft local basado en un spread fuente.
  const [editingId, setEditingId] = useState<string>(SUGGESTED_SPREAD_ID)
  const editingSource = spreads.find((s) => s.id === editingId) ?? spreads[0]
  const [draftName, setDraftName] = useState<string | null>(null)
  const [draftBets, setDraftBets] = useState<readonly number[] | null>(null)

  const isCustom = customSpreads.some((s) => s.id === editingId)
  const name = draftName ?? editingSource?.name ?? ''
  const bets = draftBets ?? editingSource?.bets ?? []
  const isDirty = draftName !== null || draftBets !== null

  const selectEditing = (id: string) => {
    setEditingId(id)
    setDraftName(null)
    setDraftBets(null)
  }

  const setBet = (index: number, value: number) => {
    if (!Number.isFinite(value) || value < 0) return
    const next = [...bets]
    next[index] = value
    setDraftBets(next)
  }

  const handleSave = () => {
    const spread: SpreadDefinition = isCustom
      ? { id: editingId, name: name.trim() === '' ? 'Custom' : name.trim(), bets }
      : {
          id: nanoid(),
          name:
            draftName !== null && draftName.trim() !== ''
              ? draftName.trim()
              : `${editingSource?.name ?? 'Spread'} (editado)`,
          bets,
        }
    saveCustomSpread(spread)
    setActiveSpread(spread.id)
    selectEditing(spread.id)
  }

  const handleDelete = () => {
    if (!isCustom) return
    deleteCustomSpread(editingId)
    selectEditing(SUGGESTED_SPREAD_ID)
  }

  const bestEv = Math.max(...spreads.map((s) => statsBySpread.get(s.id)?.evPerHour ?? -Infinity))
  const bestRor = Math.min(...spreads.map((s) => statsBySpread.get(s.id)?.ror ?? Infinity))

  return (
    <div className="flex flex-col gap-4" data-testid="spreads-tab">
      <div className="rounded-xl border border-border bg-surface p-3">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
          Spread activo
        </h3>
        <div className="flex flex-col gap-1" role="radiogroup" aria-label="Spread activo">
          {spreads.map((spread) => {
            const stats = statsBySpread.get(spread.id)
            const isActive = spread.id === activeSpreadId
            return (
              <label
                key={spread.id}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                  isActive ? 'border-accent bg-accent/10' : 'border-border'
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="active-spread"
                    className="h-5 w-5 accent-accent"
                    checked={isActive}
                    onChange={() => setActiveSpread(spread.id)}
                  />
                  <span className={isActive ? 'font-bold' : ''}>{spread.name}</span>
                  <span className="text-xs text-muted">1-{Math.round(spreadRatio(spread))}</span>
                </span>
                <span
                  className={`tabular-nums text-xs ${
                    (stats?.evPerHour ?? 0) > 0 ? 'text-positive' : 'text-muted'
                  }`}
                >
                  {formatMoney(stats?.evPerHour ?? 0)}/hr
                </span>
              </label>
            )
          })}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3" data-testid="spread-editor">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
          Editor de spread
        </h3>

        <div className="mb-3 flex flex-col gap-2 sm:flex-row">
          <select
            aria-label="Spread a editar"
            className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-2 text-sm text-text"
            value={editingId}
            onChange={(e) => selectEditing(e.target.value)}
          >
            {spreads.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            aria-label="Nombre del spread"
            className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-2 text-sm text-text"
            value={name}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Nombre"
          />
        </div>

        <div className="grid grid-cols-5 gap-2">
          {SPREAD_BUCKETS.map((tc, i) => (
            <label key={tc} className="flex flex-col gap-1 text-center">
              <span className="text-[10px] uppercase tracking-wide text-muted">
                {tcBucketLabel(tc)}
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                aria-label={`Apuesta en TC ${tcBucketLabel(tc)}`}
                className="w-full rounded border border-border bg-surface px-1 py-2 text-center text-sm tabular-nums text-text"
                value={bets[i] ?? 0}
                onChange={(e) => setBet(i, Number(e.target.value))}
              />
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">0 = wong out (no juegas ese count).</p>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="flex-1 rounded-xl bg-accent px-3 py-2.5 text-sm font-bold text-bg active:scale-95 disabled:opacity-40"
            disabled={!isDirty && isCustom}
            onClick={handleSave}
            data-testid="save-spread"
          >
            {isCustom ? 'Guardar cambios' : 'Guardar como nuevo'}
          </button>
          {isCustom ? (
            <button
              type="button"
              className="rounded-xl border border-border px-3 py-2.5 text-sm text-negative active:scale-95"
              onClick={handleDelete}
            >
              Eliminar
            </button>
          ) : null}
        </div>
      </div>

      <div
        className="overflow-x-auto rounded-xl border border-border bg-surface"
        data-testid="spread-comparison"
      >
        <header className="border-b border-border px-3 py-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted">
            Comparación de spreads
          </h3>
        </header>
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-xs uppercase text-muted">
              <th scope="col" className="px-3 py-1.5 text-left">
                Spread
              </th>
              <th scope="col" className="px-3 py-1.5 text-right">
                Bet prom.
              </th>
              <th scope="col" className="px-3 py-1.5 text-right">
                EV/hr
              </th>
              <th scope="col" className="px-3 py-1.5 text-right">
                ±1σ/hr
              </th>
              <th scope="col" className="px-3 py-1.5 text-right">
                RoR
              </th>
              <th scope="col" className="px-3 py-1.5 text-right">
                N0
              </th>
            </tr>
          </thead>
          <tbody>
            {spreads.map((spread) => {
              const stats = statsBySpread.get(spread.id)
              if (stats === undefined) return null
              const isActive = spread.id === activeSpreadId
              return (
                <tr
                  key={spread.id}
                  className="border-t border-border/50"
                  data-testid={`compare-row-${spread.id}`}
                >
                  <th scope="row" className="px-3 py-1.5 text-left">
                    {isActive ? '• ' : ''}
                    {spread.name}
                  </th>
                  <td className="px-3 py-1.5 text-right tabular-nums text-muted">
                    {formatMoney(stats.avgBet)}
                  </td>
                  <td
                    className={`px-3 py-1.5 text-right tabular-nums ${
                      stats.evPerHour === bestEv ? 'font-bold text-positive' : ''
                    }`}
                  >
                    {formatMoney(stats.evPerHour)}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-muted">
                    {formatMoney(stats.stdDevPerHour)}
                  </td>
                  <td
                    className={`px-3 py-1.5 text-right tabular-nums ${
                      stats.ror === bestRor ? 'font-bold text-positive' : ''
                    }`}
                  >
                    {formatPercent(stats.ror)}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-muted">
                    {formatHours(stats.n0Hours)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
