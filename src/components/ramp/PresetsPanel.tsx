import { useState } from 'react'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore } from '../../stores/bet-ramp-store'

/**
 * Guardar/cargar mesas completas (rules + player settings). El motor de
 * presets existía desde Phase 4 sin UI — esto lo expone.
 */
export function PresetsPanel() {
  const presets = useTableSetupStore((s) => s.presets)
  const currentPresetId = useTableSetupStore((s) => s.currentPresetId)
  const loadPreset = useTableSetupStore((s) => s.loadPreset)
  const savePreset = useTableSetupStore((s) => s.savePreset)
  const deletePreset = useTableSetupStore((s) => s.deletePreset)
  const input = useBetRampStore((s) => s.input)
  const loadFromPreset = useBetRampStore((s) => s.loadFromPreset)

  const [name, setName] = useState('')
  const [selectedId, setSelectedId] = useState('')

  const handleSave = async () => {
    const trimmed = name.trim()
    if (trimmed === '') return
    const preset = await savePreset(trimmed, input)
    setSelectedId(preset.id)
    setName('')
  }

  const handleLoad = () => {
    if (selectedId === '') return
    const preset = presets.find((p) => p.id === selectedId)
    if (preset === undefined) return
    loadPreset(preset.id)
    loadFromPreset(preset)
  }

  const handleDelete = async () => {
    if (selectedId === '') return
    await deletePreset(selectedId)
    setSelectedId('')
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-3" data-testid="presets-panel">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
        Mesas guardadas
      </h3>

      {presets.length > 0 ? (
        <div className="mb-3 flex gap-2">
          <select
            aria-label="Preset guardado"
            className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-2 text-sm text-text"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="">Elige una mesa…</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.id === currentPresetId ? ' •' : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="rounded-xl bg-accent px-3 py-2 text-sm font-bold text-bg active:scale-95 disabled:opacity-40"
            disabled={selectedId === ''}
            onClick={handleLoad}
          >
            Cargar
          </button>
          <button
            type="button"
            className="rounded-xl border border-border px-3 py-2 text-sm text-negative active:scale-95 disabled:opacity-40"
            disabled={selectedId === ''}
            onClick={() => void handleDelete()}
            aria-label="Borrar preset"
          >
            Borrar
          </button>
        </div>
      ) : (
        <p className="mb-3 text-sm text-muted">
          Aún no guardas ninguna mesa. Configura reglas y settings, ponle nombre y guárdala.
        </p>
      )}

      <div className="flex gap-2">
        <input
          aria-label="Nombre de la mesa"
          className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-2 text-sm text-text"
          placeholder="Nombre (ej. Caliente 6D H17)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold text-text active:scale-95 disabled:opacity-40"
          disabled={name.trim() === ''}
          onClick={() => void handleSave()}
        >
          Guardar mesa
        </button>
      </div>
    </div>
  )
}
