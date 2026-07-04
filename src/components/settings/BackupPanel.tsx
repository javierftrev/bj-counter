import { useRef, useState } from 'react'
import { backupRepository } from '../../db/repositories'
import { useSessionStore } from '../../stores/session-store'
import { usePracticeStore } from '../../stores/practice-store'
import { useTrainingStore } from '../../stores/training-store'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { usePreferencesStore } from '../../stores/preferences-store'

/** Dispara la descarga de un blob como archivo. */
function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

async function rehydrateAllStores(): Promise<void> {
  await Promise.all([
    useSessionStore.getState().hydrate(),
    usePracticeStore.getState().hydrate(),
    useTrainingStore.getState().hydrate(),
    useTableSetupStore.getState().hydrate(),
    usePreferencesStore.getState().hydrate(),
  ])
}

type Status = { kind: 'ok' | 'error'; message: string } | null

/**
 * Respaldo local: exporta TODO (sesiones, drills, presets, preferencias,
 * estados activos) a un JSON, lo importa con validación estructural (la DB no
 * se toca si el archivo está corrupto), y reset total con confirmación.
 */
export function BackupPanel() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>(null)
  const [confirmingReset, setConfirmingReset] = useState(false)

  const handleExport = async () => {
    try {
      const bundle = await backupRepository.export()
      const date = new Date().toISOString().slice(0, 10)
      downloadFile(`bj-counter-backup-${date}.json`, JSON.stringify(bundle, null, 2), 'application/json')
      setStatus({ kind: 'ok', message: 'Backup descargado.' })
    } catch (error: unknown) {
      console.error('Export failed:', error)
      setStatus({ kind: 'error', message: 'No se pudo exportar el backup.' })
    }
  }

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text()
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        setStatus({ kind: 'error', message: 'El archivo no es JSON válido.' })
        return
      }
      await backupRepository.import(parsed)
      await rehydrateAllStores()
      setStatus({ kind: 'ok', message: 'Backup restaurado — datos recargados.' })
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo importar el backup.'
      setStatus({ kind: 'error', message })
    }
  }

  const handleReset = async () => {
    try {
      await backupRepository.clearAll()
      await rehydrateAllStores()
      setConfirmingReset(false)
      setStatus({ kind: 'ok', message: 'Datos borrados. Empiezas de cero.' })
    } catch (error: unknown) {
      console.error('Reset failed:', error)
      setStatus({ kind: 'error', message: 'No se pudo borrar la base.' })
    }
  }

  return (
    <div className="space-y-3" data-testid="backup-panel">
      <h2 className="text-xs font-bold uppercase tracking-widest text-muted">Datos</h2>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-text active:scale-95"
          onClick={() => void handleExport()}
          data-testid="backup-export"
        >
          Exportar backup (JSON)
        </button>

        <button
          type="button"
          className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-text active:scale-95"
          onClick={() => fileRef.current?.click()}
          data-testid="backup-import"
        >
          Importar backup…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Archivo de backup"
          data-testid="backup-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file !== undefined) void handleImportFile(file)
            e.target.value = ''
          }}
        />

        {confirmingReset ? (
          <div className="flex items-center gap-2 rounded-xl border border-negative/40 bg-negative/10 px-4 py-3">
            <span className="flex-1 text-sm">¿Borrar TODO? No hay vuelta atrás sin backup.</span>
            <button
              type="button"
              className="rounded-lg bg-negative px-3 py-2 text-xs font-bold text-bg"
              onClick={() => void handleReset()}
              data-testid="reset-confirm"
            >
              Borrar todo
            </button>
            <button
              type="button"
              className="rounded-lg border border-border px-3 py-2 text-xs"
              onClick={() => setConfirmingReset(false)}
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="rounded-xl border border-negative/40 px-4 py-3 text-sm font-bold text-negative active:scale-95"
            onClick={() => setConfirmingReset(true)}
            data-testid="backup-reset"
          >
            Borrar todos los datos
          </button>
        )}
      </div>

      {status !== null ? (
        <p
          className={`text-sm ${status.kind === 'ok' ? 'text-positive' : 'text-negative'}`}
          data-testid="backup-status"
          role="status"
        >
          {status.message}
        </p>
      ) : null}
    </div>
  )
}
