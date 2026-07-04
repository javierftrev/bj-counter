import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { BetRampScreen } from './BetRampScreen'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, SUGGESTED_SPREAD_ID } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { DEFAULT_PREFERENCES } from '../../types/preferences'
import { defaultRules } from '../../core/edge/house-edge'

function renderScreen() {
  return render(
    <MemoryRouter>
      <BetRampScreen />
    </MemoryRouter>,
  )
}

describe('BetRampScreen (Setup tab)', () => {
  beforeEach(() => {
    localStorage.clear()
    useTableSetupStore.setState({
      currentRules: defaultRules(),
      presets: [],
      currentPresetId: null,
    })
    useBetRampStore.setState({
      input: { bankroll: 10_000, unit: 25, maxRatio: 8, wongOutTC: null },
      customSpreads: [],
      activeSpreadId: SUGGESTED_SPREAD_ID,
    })
    usePreferencesStore.setState({ preferences: DEFAULT_PREFERENCES })
  })

  it('renders all panels: Player settings, Table rules, Presets, Bet spread, Summary', () => {
    renderScreen()
    expect(screen.getByTestId('player-settings')).toBeInTheDocument()
    expect(screen.getByTestId('table-rules-card')).toBeInTheDocument()
    expect(screen.getByTestId('presets-panel')).toBeInTheDocument()
    expect(screen.getByTestId('bet-spread-table')).toBeInTheDocument()
    expect(screen.getByTestId('ramp-summary')).toBeInTheDocument()
  })

  it('shows initial edge for default rules (6D S17 DAS no surrender 3:2 + cut card)', () => {
    renderScreen()
    expect(screen.getByTestId('edge-value').textContent).toBe('+0.43%')
  })

  it('updates edge when rules change to 6:5 payout', () => {
    renderScreen()
    fireEvent.change(screen.getByLabelText('Pago de blackjack'), { target: { value: '6:5' } })
    expect(screen.getByTestId('edge-value').textContent).toBe('+1.82%')
  })

  it('updates penetration through the new selector', () => {
    renderScreen()
    fireEvent.change(screen.getByLabelText('Penetración'), { target: { value: '0.85' } })
    expect(useTableSetupStore.getState().currentRules.penetration).toBe(0.85)
  })

  it('updates ramp store when max spread changes', () => {
    renderScreen()
    fireEvent.change(screen.getByLabelText(/Max spread/), { target: { value: '4' } })
    expect(useBetRampStore.getState().input.maxRatio).toBe(4)
  })

  it('updates table rules store via Decks selector', () => {
    renderScreen()
    fireEvent.change(screen.getByLabelText('Decks'), { target: { value: '2' } })
    expect(useTableSetupStore.getState().currentRules.decks).toBe(2)
  })

  it('updates bet ramp store via bankroll changes', () => {
    renderScreen()
    fireEvent.change(screen.getByLabelText(/Bankroll disponible/), {
      target: { value: '50000' },
    })
    expect(useBetRampStore.getState().input.bankroll).toBe(50_000)
  })

  it('shows the active spread name with a link to change it', () => {
    renderScreen()
    expect(screen.getByTestId('spread-table-name').textContent).toBe('Sugerido (lineal)')
    expect(screen.getByRole('link', { name: 'Cambiar' })).toHaveAttribute(
      'href',
      '/ramp/spreads',
    )
  })

  it('renders the six KPI cards of the active spread', () => {
    renderScreen()
    for (const id of ['kpi-ev', 'kpi-sd', 'kpi-ror', 'kpi-avgbet', 'kpi-n0', 'kpi-hours']) {
      expect(screen.getByTestId(id)).toBeInTheDocument()
    }
  })

  it('saving a preset stores rules AND player settings snapshot', async () => {
    renderScreen()
    fireEvent.change(screen.getByLabelText('Nombre de la mesa'), {
      target: { value: 'Mesa Test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar mesa' }))

    const preset = await screen.findByText(/Mesa Test/)
    expect(preset).toBeInTheDocument()
    const saved = useTableSetupStore.getState().presets[0]
    expect(saved?.bankroll).toBe(10_000)
    expect(saved?.unit).toBe(25)
  })
})
