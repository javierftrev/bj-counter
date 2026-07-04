import type { ReactNode } from 'react'
import type {
  TableRules,
  DeckCount,
  DealerSoft17,
  DoublingRestrictions,
  ResplitLimit,
  BlackjackPayout,
  Surrender,
} from '../../core/edge/house-edge'
import { penetrationOf } from '../../core/edge/house-edge'

type TableSetupFormProps = {
  readonly rules: TableRules
  readonly onChange: (patch: Partial<TableRules>) => void
}

const DECK_OPTIONS: readonly DeckCount[] = [1, 2, 4, 5, 6, 8]
const RESPLIT_OPTIONS: readonly ResplitLimit[] = [2, 3, 4]
const PENETRATION_OPTIONS: ReadonlyArray<readonly [number, string]> = [
  [0.65, '65%'],
  [0.7, '70%'],
  [0.75, '75%'],
  [0.8, '80%'],
  [0.85, '85%'],
]

const SELECT_CLASSES =
  'rounded border border-border bg-surface px-2 py-1 text-text tabular-nums'

export function TableSetupForm({ rules, onChange }: TableSetupFormProps) {
  return (
    <fieldset className="space-y-3 px-4">
      <legend className="text-xs uppercase tracking-widest text-muted">Reglas de la mesa</legend>

      <Field label="Decks" htmlFor="decks">
        <select
          id="decks"
          className={SELECT_CLASSES}
          value={rules.decks}
          onChange={(e) => onChange({ decks: Number(e.target.value) as DeckCount })}
        >
          {DECK_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Dealer soft 17" htmlFor="dealerSoft17">
        <select
          id="dealerSoft17"
          className={SELECT_CLASSES}
          value={rules.dealerSoft17}
          onChange={(e) => onChange({ dealerSoft17: e.target.value as DealerSoft17 })}
        >
          <option value="stand">S17 (stand)</option>
          <option value="hit">H17 (hit)</option>
        </select>
      </Field>

      <Toggle
        label="Double after split (DAS)"
        value={rules.doubleAfterSplit}
        onChange={(v) => onChange({ doubleAfterSplit: v })}
      />

      <Field label="Restricción de double" htmlFor="doublingRestrictions">
        <select
          id="doublingRestrictions"
          className={SELECT_CLASSES}
          value={rules.doublingRestrictions}
          onChange={(e) =>
            onChange({ doublingRestrictions: e.target.value as DoublingRestrictions })
          }
        >
          <option value="any">Any 2</option>
          <option value="9-11">9-11 only</option>
          <option value="10-11">10-11 only</option>
        </select>
      </Field>

      <Field label="Límite de resplit" htmlFor="resplitLimit">
        <select
          id="resplitLimit"
          className={SELECT_CLASSES}
          value={rules.resplitLimit}
          onChange={(e) => onChange({ resplitLimit: Number(e.target.value) as ResplitLimit })}
        >
          {RESPLIT_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </Field>

      <Toggle
        label="Resplit aces"
        value={rules.resplitAces}
        onChange={(v) => onChange({ resplitAces: v })}
      />
      <Toggle
        label="Hit split aces"
        value={rules.hitSplitAces}
        onChange={(v) => onChange({ hitSplitAces: v })}
      />

      <Field label="Pago de blackjack" htmlFor="blackjackPayout">
        <select
          id="blackjackPayout"
          className={SELECT_CLASSES}
          value={rules.blackjackPayout}
          onChange={(e) => onChange({ blackjackPayout: e.target.value as BlackjackPayout })}
        >
          <option value="3:2">3:2</option>
          <option value="6:5">6:5</option>
        </select>
      </Field>

      <Field label="Surrender" htmlFor="surrender">
        <select
          id="surrender"
          className={SELECT_CLASSES}
          value={rules.surrender}
          onChange={(e) => onChange({ surrender: e.target.value as Surrender })}
        >
          <option value="none">None</option>
          <option value="late">Late</option>
        </select>
      </Field>

      <Field label="Penetración" htmlFor="penetration">
        <select
          id="penetration"
          className={SELECT_CLASSES}
          value={penetrationOf(rules)}
          onChange={(e) => onChange({ penetration: Number(e.target.value) })}
        >
          {PENETRATION_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
    </fieldset>
  )
}

type FieldProps = {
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
      {children}
    </div>
  )
}

type ToggleProps = {
  readonly label: string
  readonly value: boolean
  readonly onChange: (value: boolean) => void
}

function Toggle({ label, value, onChange }: ToggleProps) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted">{label}</span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 accent-accent"
      />
    </label>
  )
}
