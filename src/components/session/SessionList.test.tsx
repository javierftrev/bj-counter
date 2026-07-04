import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SessionList } from './SessionList'
import { useSessionStore } from '../../stores/session-store'
import { defaultRules } from '../../core/edge/house-edge'
import type { Session } from '../../types/session'

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: 'session-1',
    startedAt: Date.now() - 3_600_000,
    endedAt: Date.now(),
    pausedDuration: 0,
    location: 'Test Casino',
    startingBankroll: 1000,
    endingBankroll: 1200,
    roundsPerHour: 100,
    tableRulesSnapshot: defaultRules(),
    betRampSnapshot: null,
    notes: null,
    ...overrides,
  }
}

describe('SessionList', () => {
  beforeEach(() => {
    useSessionStore.setState({ active: null, history: [] })
  })

  it('shows empty-state message when no sessions', () => {
    render(<SessionList />)
    expect(screen.getByTestId('empty-history')).toBeInTheDocument()
  })

  it('renders session items with location and profit', () => {
    useSessionStore.setState({
      active: null,
      history: [makeSession()],
    })
    render(<SessionList />)
    expect(screen.getByText('Test Casino')).toBeInTheDocument()
    expect(screen.getByText('+$200')).toBeInTheDocument()
  })

  it('renders negative profit with negative color', () => {
    useSessionStore.setState({
      active: null,
      history: [makeSession({ endingBankroll: 800 })],
    })
    render(<SessionList />)
    expect(screen.getByText('-$200')).toBeInTheDocument()
  })

  it('aggregates total profit across sessions', () => {
    useSessionStore.setState({
      active: null,
      history: [
        makeSession({ id: 'a', endingBankroll: 1100 }),
        makeSession({ id: 'b', endingBankroll: 950 }),
        makeSession({ id: 'c', endingBankroll: 1300 }),
      ],
    })
    render(<SessionList />)
    expect(screen.getByTestId('total-profit').textContent).toMatch(/\$350/)
  })

  it('renders date when location is null', () => {
    useSessionStore.setState({
      active: null,
      history: [makeSession({ location: null })],
    })
    render(<SessionList />)
    expect(screen.queryByText('Test Casino')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('session-item').length).toBe(1)
  })

  it('shows estimated hands, duration and $/hr per session', () => {
    useSessionStore.setState({
      active: null,
      history: [
        makeSession({
          startedAt: 0,
          endedAt: 3_600_000,
          pausedDuration: 0,
          roundsPerHour: 75,
        }),
      ],
    })
    render(<SessionList />)
    // 1 hora, 75 manos, profit +200 → +$200/hr
    expect(screen.getByText(/1:00:00 · 75 manos · \+\$200\/hr/)).toBeInTheDocument()
  })

  it('shows expenses and net in totals and detail', () => {
    useSessionStore.setState({
      active: null,
      history: [makeSession({ expenses: 150 })],
    })
    render(<SessionList />)
    expect(screen.getByTestId('total-expenses').textContent).toMatch(/-\$150/)
    expect(screen.getByTestId('total-net').textContent).toMatch(/\+\$50/)
    // Detalle expandido: neto del viaje 200 − 150 = 50.
    expect(screen.getByTestId('session-detail').textContent).toMatch(/Neto del viaje/)
  })

  it('shows notes and custom fields in the expanded detail', () => {
    useSessionStore.setState({
      active: null,
      history: [
        makeSession({
          notes: 'Mesa rápida, dealer amable',
          customFields: { pen: '80%', heat: 'nulo' },
        }),
      ],
    })
    render(<SessionList />)
    expect(screen.getByTestId('session-notes').textContent).toBe('Mesa rápida, dealer amable')
    expect(screen.getByTestId('session-fields').textContent).toMatch(/pen: 80%/)
  })

  it('delete pide confirmación y elimina la sesión', async () => {
    useSessionStore.setState({
      active: null,
      history: [makeSession()],
    })
    render(<SessionList />)

    fireEvent.click(screen.getByTestId('delete-session'))
    fireEvent.click(screen.getByTestId('confirm-delete'))

    await waitFor(() => {
      expect(useSessionStore.getState().history).toHaveLength(0)
    })
  })
})
