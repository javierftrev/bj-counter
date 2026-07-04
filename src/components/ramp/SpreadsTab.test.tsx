import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SpreadsTab } from './SpreadsTab'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, SUGGESTED_SPREAD_ID } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { DEFAULT_PREFERENCES } from '../../types/preferences'
import { defaultRules } from '../../core/edge/house-edge'

describe('SpreadsTab', () => {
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

  it('lista el sugerido y los predefinidos con el sugerido activo', () => {
    render(<SpreadsTab />)
    // Cada nombre aparece en la lista de activos, el editor y la comparación.
    expect(screen.getAllByText('Sugerido (lineal)').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Spread 1-8').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Spread 1-12').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Wonging 1-8').length).toBeGreaterThan(0)
    const radios = screen.getAllByRole('radio')
    expect(radios[0]).toBeChecked()
  })

  it('seleccionar otro spread lo activa en el store', () => {
    render(<SpreadsTab />)
    const radios = screen.getAllByRole('radio')
    fireEvent.click(radios[2] as HTMLElement)
    expect(useBetRampStore.getState().activeSpreadId).toBe('preset-1-12')
  })

  it('editar un bet y guardar crea un spread custom y lo activa', () => {
    render(<SpreadsTab />)
    const betInput = screen.getByLabelText('Apuesta en TC ≥+6')
    fireEvent.change(betInput, { target: { value: '500' } })
    fireEvent.click(screen.getByTestId('save-spread'))

    const state = useBetRampStore.getState()
    expect(state.customSpreads).toHaveLength(1)
    expect(state.customSpreads[0]?.bets[9]).toBe(500)
    expect(state.activeSpreadId).toBe(state.customSpreads[0]?.id)
  })

  it('un custom guardado puede eliminarse y el activo regresa al sugerido', () => {
    render(<SpreadsTab />)
    fireEvent.change(screen.getByLabelText('Apuesta en TC ≥+6'), { target: { value: '400' } })
    fireEvent.click(screen.getByTestId('save-spread'))
    expect(useBetRampStore.getState().customSpreads).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(useBetRampStore.getState().customSpreads).toHaveLength(0)
    expect(useBetRampStore.getState().activeSpreadId).toBe(SUGGESTED_SPREAD_ID)
  })

  it('la comparación lista todos los spreads con sus métricas', () => {
    render(<SpreadsTab />)
    const comparison = screen.getByTestId('spread-comparison')
    expect(comparison).toBeInTheDocument()
    expect(screen.getByTestId(`compare-row-${SUGGESTED_SPREAD_ID}`)).toBeInTheDocument()
    expect(screen.getByTestId('compare-row-preset-1-8')).toBeInTheDocument()
    expect(screen.getByTestId('compare-row-preset-flat')).toBeInTheDocument()
  })
})
