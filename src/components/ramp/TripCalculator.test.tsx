import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TripCalculator } from './TripCalculator'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, SUGGESTED_SPREAD_ID } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { DEFAULT_PREFERENCES } from '../../types/preferences'
import { defaultRules } from '../../core/edge/house-edge'

function riskShown(): number {
  const text = screen.getByTestId('trip-risk').textContent ?? ''
  return Number(text.replace('%', ''))
}

describe('TripCalculator', () => {
  beforeEach(() => {
    localStorage.clear()
    useTableSetupStore.setState({
      currentRules: { ...defaultRules(), surrender: 'late' },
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

  it('muestra el riesgo del trip, EV y σ con los defaults', () => {
    render(<TripCalculator />)
    const risk = riskShown()
    expect(risk).toBeGreaterThanOrEqual(0)
    expect(risk).toBeLessThanOrEqual(100)
    expect(screen.getByTestId('trip-ev')).toBeInTheDocument()
    expect(screen.getByTestId('trip-sd')).toBeInTheDocument()
  })

  it('más cash reduce el riesgo mostrado', () => {
    render(<TripCalculator />)
    fireEvent.change(screen.getByLabelText('Cash a llevar ($)'), { target: { value: '500' } })
    const thin = riskShown()
    fireEvent.change(screen.getByLabelText('Cash a llevar ($)'), { target: { value: '8000' } })
    const fat = riskShown()
    expect(fat).toBeLessThan(thin)
  })

  it('más horas aumentan el riesgo mostrado', () => {
    render(<TripCalculator />)
    fireEvent.change(screen.getByLabelText('Cash a llevar ($)'), { target: { value: '1500' } })
    fireEvent.change(screen.getByLabelText('Horas de juego'), { target: { value: '4' } })
    const short = riskShown()
    fireEvent.change(screen.getByLabelText('Horas de juego'), { target: { value: '40' } })
    const long = riskShown()
    expect(long).toBeGreaterThanOrEqual(short)
  })

  it('muestra una recomendación de cuánto llevar', () => {
    render(<TripCalculator />)
    expect(screen.getByTestId('trip-recommendation')).toBeInTheDocument()
  })
})
