import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BackupPanel } from './BackupPanel'
import { sessionRepository, backupRepository } from '../../db/repositories'
import { useSessionStore } from '../../stores/session-store'
import { getDb, resetDb } from '../../db/db'
import { defaultRules } from '../../core/edge/house-edge'
import { DEFAULT_PREFERENCES } from '../../types/preferences'
import type { Session } from '../../types/session'

function makeSession(id: string): Session {
  return {
    id,
    startedAt: 1000,
    endedAt: 4_600_000,
    pausedDuration: 0,
    location: 'Test',
    startingBankroll: 1000,
    endingBankroll: 1100,
    roundsPerHour: 100,
    tableRulesSnapshot: defaultRules(),
    betRampSnapshot: null,
    notes: null,
  }
}

describe('BackupPanel', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock'),
      revokeObjectURL: vi.fn(),
    })
    useSessionStore.setState({ active: null, history: [] })
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    await getDb().delete()
    resetDb()
  })

  it('exporta y reporta éxito', async () => {
    render(<BackupPanel />)
    fireEvent.click(screen.getByTestId('backup-export'))
    await waitFor(() => {
      expect(screen.getByTestId('backup-status').textContent).toMatch(/descargado/)
    })
  })

  it('importa un bundle válido y rehidrata los stores', async () => {
    await sessionRepository.save(makeSession('old'))
    const bundle = await backupRepository.export()
    const modified = {
      ...bundle,
      sessions: [makeSession('restored')],
    }

    render(<BackupPanel />)
    const file = new File([JSON.stringify(modified)], 'backup.json', {
      type: 'application/json',
    })
    fireEvent.change(screen.getByTestId('backup-file-input'), { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByTestId('backup-status').textContent).toMatch(/restaurado/)
    })
    expect(useSessionStore.getState().history[0]?.id).toBe('restored')
  })

  it('rechaza JSON corrupto sin tocar la DB', async () => {
    await sessionRepository.save(makeSession('keep'))

    render(<BackupPanel />)
    const bad = new File(['{esto no es json'], 'bad.json', { type: 'application/json' })
    fireEvent.change(screen.getByTestId('backup-file-input'), { target: { files: [bad] } })

    await waitFor(() => {
      expect(screen.getByTestId('backup-status').textContent).toMatch(/no es JSON/)
    })
    expect((await sessionRepository.list())[0]?.id).toBe('keep')
  })

  it('rechaza bundles malformados con el mensaje del validador', async () => {
    render(<BackupPanel />)
    const bad = new File(
      [JSON.stringify({ version: 1, exportedAt: 1, sessions: 'nope' })],
      'bad.json',
      { type: 'application/json' },
    )
    fireEvent.change(screen.getByTestId('backup-file-input'), { target: { files: [bad] } })

    await waitFor(() => {
      expect(screen.getByTestId('backup-status').textContent).toMatch(/inválido/)
    })
  })

  it('reset pide confirmación y borra todo', async () => {
    await sessionRepository.save(makeSession('gone'))
    useSessionStore.setState({
      active: null,
      history: [makeSession('gone')],
    })

    render(<BackupPanel />)
    fireEvent.click(screen.getByTestId('backup-reset'))
    fireEvent.click(screen.getByTestId('reset-confirm'))

    await waitFor(() => {
      expect(screen.getByTestId('backup-status').textContent).toMatch(/borrados/i)
    })
    expect(useSessionStore.getState().history).toHaveLength(0)
    expect((await sessionRepository.list()).length).toBe(0)
    expect(DEFAULT_PREFERENCES).toBeDefined()
  })
})
