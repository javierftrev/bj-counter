import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ActiveSessionPanel } from './ActiveSessionPanel'
import { useSessionStore } from '../../stores/session-store'
import { getDb, resetDb } from '../../db/db'
import { defaultRules } from '../../core/edge/house-edge'

function startActive() {
  useSessionStore.getState().startSession({
    startingBankroll: 1000,
    location: 'Test',
    tableRules: defaultRules(),
    betRamp: null,
    roundsPerHour: 100,
  })
}

describe('ActiveSessionPanel', () => {
  beforeEach(() => {
    useSessionStore.setState({ active: null, history: [] })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('renders nothing when no active session', () => {
    const { container } = render(<ActiveSessionPanel />)
    expect(container.firstChild).toBeNull()
  })

  it('renders timer and estimated hands when active', () => {
    startActive()
    render(<ActiveSessionPanel />)
    expect(screen.getByTestId('session-timer')).toBeInTheDocument()
    expect(screen.getByTestId('hands-count').textContent).toBe('0')
  })

  it('shows the configured rounds per hour', () => {
    startActive()
    render(<ActiveSessionPanel />)
    expect(screen.getByText('100')).toBeInTheDocument()
  })

  it('toggles between Pausar and Reanudar', () => {
    startActive()
    render(<ActiveSessionPanel />)
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }))
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
  })

  it('disables Terminar sesión when ending bankroll empty', () => {
    startActive()
    render(<ActiveSessionPanel />)
    expect(screen.getByRole('button', { name: 'Terminar sesión' })).toBeDisabled()
  })

  it('enables Terminar sesión when ending bankroll is a number', () => {
    startActive()
    render(<ActiveSessionPanel />)
    fireEvent.change(screen.getByLabelText(/Bankroll final/), { target: { value: '1200' } })
    expect(screen.getByRole('button', { name: 'Terminar sesión' })).not.toBeDisabled()
  })

  it('ends session, clears active, adds to history', async () => {
    startActive()
    render(<ActiveSessionPanel />)
    fireEvent.change(screen.getByLabelText(/Bankroll final/), { target: { value: '1200' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terminar sesión' }))

    await waitFor(() => {
      expect(useSessionStore.getState().active).toBeNull()
    })
    expect(useSessionStore.getState().history.length).toBe(1)
    expect(useSessionStore.getState().history[0]?.endingBankroll).toBe(1200)
  })
})
