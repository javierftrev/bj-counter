import { usePreferencesStore } from '../stores/preferences-store'
import { BackupPanel } from '../components/settings/BackupPanel'
import type { Theme } from '../types/app'
import type { PracticeSpeed } from '../types/practice'

const THEME_OPTIONS: ReadonlyArray<{ value: Theme; label: string }> = [
  { value: 'dark', label: 'Oscuro' },
  { value: 'light', label: 'Claro' },
  { value: 'system', label: 'Sistema' },
]

const SPEED_OPTIONS: ReadonlyArray<{ value: PracticeSpeed; label: string }> = [
  { value: 'slow', label: 'Lenta (2s)' },
  { value: 'medium', label: 'Media (1s)' },
  { value: 'fast', label: 'Rápida (0.5s)' },
  { value: 'casino', label: 'Casino (0.25s)' },
]

const SELECT_CLASSES =
  'rounded border border-border bg-surface px-2 py-1 text-text'

export function SettingsPage() {
  const prefs = usePreferencesStore((s) => s.preferences)
  const update = usePreferencesStore((s) => s.update)

  return (
    <section className="space-y-6 p-6" aria-label="Ajustes">
      <h1 className="text-2xl font-bold">Ajustes</h1>

      <div className="space-y-3">
        <label htmlFor="theme" className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted">Tema</span>
          <select
            id="theme"
            className={SELECT_CLASSES}
            value={prefs.theme}
            onChange={(e) => update({ theme: e.target.value as Theme })}
          >
            {THEME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="practiceSpeed" className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted">Velocidad practice default</span>
          <select
            id="practiceSpeed"
            className={SELECT_CLASSES}
            value={prefs.defaultPracticeSpeed}
            onChange={(e) => update({ defaultPracticeSpeed: e.target.value as PracticeSpeed })}
          >
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted">Vibración háptica</span>
          <input
            type="checkbox"
            checked={prefs.hapticEnabled}
            onChange={(e) => update({ hapticEnabled: e.target.checked })}
            className="h-5 w-5 accent-accent"
            aria-label="Vibración háptica"
          />
        </label>
      </div>

      <BackupPanel />
    </section>
  )
}
