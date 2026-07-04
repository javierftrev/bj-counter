import { houseEdge, type TableRules } from '../../core/edge/house-edge'

type EdgeDisplayProps = {
  readonly rules: TableRules
}

export function EdgeDisplay({ rules }: EdgeDisplayProps) {
  const edge = houseEdge(rules)
  const pct = (edge * 100).toFixed(2)
  const isFavorable = edge < 0
  const isHighEdge = edge > 0.01

  let toneClass = 'text-text'
  if (isFavorable) toneClass = 'text-positive'
  else if (isHighEdge) toneClass = 'text-negative'

  return (
    <div className="mx-4 rounded-xl border border-border bg-surface p-4">
      <div className="text-xs uppercase tracking-widest text-muted">House edge</div>
      <div
        className={`mt-1 text-3xl font-bold tabular-nums ${toneClass}`}
        data-testid="edge-value"
      >
        {edge >= 0 ? '+' : ''}
        {pct}%
      </div>
      {isHighEdge && (
        <div className="mt-1 text-xs text-negative">Edge alta — considera otra mesa</div>
      )}
      {isFavorable && (
        <div className="mt-1 text-xs text-positive">Ventaja del jugador</div>
      )}
    </div>
  )
}
