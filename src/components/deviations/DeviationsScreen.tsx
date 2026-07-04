import { useState } from 'react'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { StrategyChart } from './StrategyChart'
import { TableSetupForm } from '../ramp/TableSetupForm'
import { shouldTakeInsurance } from '../../core/deviations/illustrious-18'

export function DeviationsScreen() {
  const rules = useTableSetupStore((s) => s.currentRules)
  const updateRules = useTableSetupStore((s) => s.updateRules)
  const [trueCount, setTrueCount] = useState<number>(0)

  const takeInsurance = shouldTakeInsurance(trueCount)

  return (
    <section className="flex flex-col gap-5 pb-12" aria-label="Strategy chart">
      <header className="space-y-3 px-4 pt-4">
        <h1 className="text-xl font-bold">Basic Strategy</h1>

        <label htmlFor="trueCount" className="flex flex-col gap-1 text-sm">
          <span className="text-muted">True count actual</span>
          <input
            id="trueCount"
            type="number"
            inputMode="decimal"
            step="0.5"
            value={trueCount}
            onChange={(e) => setTrueCount(Number(e.target.value) || 0)}
            className="w-full rounded border border-border bg-surface px-3 py-2 text-2xl font-bold text-text tabular-nums"
            data-testid="tc-input"
          />
        </label>

        <div
          className={`rounded-xl border px-3 py-2 text-sm font-bold ${
            takeInsurance
              ? 'border-positive bg-positive/10 text-positive'
              : 'border-border bg-surface text-muted'
          }`}
          data-testid="insurance-action"
        >
          Insurance: {takeInsurance ? 'TAKE (TC ≥ 3)' : 'Pass'}
        </div>
      </header>

      <details className="px-4">
        <summary className="cursor-pointer text-sm font-bold uppercase tracking-widest text-muted">
          Table rules
        </summary>
        <div className="mt-3">
          <TableSetupForm rules={rules} onChange={updateRules} />
        </div>
      </details>

      <StrategyChart trueCount={trueCount} rules={rules} />
    </section>
  )
}
