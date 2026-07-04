import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { NewSessionForm } from './NewSessionForm'
import { useSessionStore } from '../../stores/session-store'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore } from '../../stores/bet-ramp-store'
import { defaultRules } from '../../core/edge/house-edge'

describe('NewSessionForm', () => {
  beforeEach(() => {
    localStorage.clear()
    useSessionStore.setState({ active: null, history: [] })
    useTableSetupStore.setState({
      currentRules: defaultRules(),
      presets: [],
      currentPresetId: null,
    })
    useBetRampStore.setState({
      input: { bankroll: 10_000, unit: 25, maxRatio: 8, wongOutTC: null },
    })
  })

  it('renders bankroll, rounds-per-hour, and location inputs', () => {
    render(<NewSessionForm />)
    expect(screen.getByLabelText(/Bankroll inicial/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Rounds por hora/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Location/)).toBeInTheDocument()
  })

  it('starts the session with the configured rounds-per-hour', () => {
    render(<NewSessionForm />)
    fireEvent.change(screen.getByLabelText(/Rounds por hora/), { target: { value: '120' } })
    fireEvent.change(screen.getByLabelText(/Bankroll inicial/), { target: { value: '1500' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(useSessionStore.getState().active?.roundsPerHour).toBe(120)
  })

  it('starts a session with bankroll on submit', () => {
    render(<NewSessionForm />)
    fireEvent.change(screen.getByLabelText(/Bankroll inicial/), { target: { value: '2500' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    const active = useSessionStore.getState().active
    expect(active).not.toBeNull()
    expect(active?.startingBankroll).toBe(2500)
  })

  it('captures location when provided', () => {
    render(<NewSessionForm />)
    fireEvent.change(screen.getByLabelText(/Location/), { target: { value: 'Bellagio' } })
    fireEvent.change(screen.getByLabelText(/Bankroll inicial/), { target: { value: '1000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(useSessionStore.getState().active?.location).toBe('Bellagio')
  })

  it('treats empty/whitespace location as null', () => {
    render(<NewSessionForm />)
    fireEvent.change(screen.getByLabelText(/Location/), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(useSessionStore.getState().active?.location).toBeNull()
  })

  it('does not start when bankroll is invalid or zero', () => {
    render(<NewSessionForm />)
    fireEvent.change(screen.getByLabelText(/Bankroll inicial/), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(useSessionStore.getState().active).toBeNull()
  })

  it('snapshots current table rules into the session', () => {
    useTableSetupStore.setState({
      currentRules: { ...defaultRules(), dealerSoft17: 'hit' },
      presets: [],
      currentPresetId: null,
    })
    render(<NewSessionForm />)
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(useSessionStore.getState().active?.tableRulesSnapshot.dealerSoft17).toBe('hit')
  })
})
