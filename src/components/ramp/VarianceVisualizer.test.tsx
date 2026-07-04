import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { VarianceVisualizer } from './VarianceVisualizer'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, SUGGESTED_SPREAD_ID } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { DEFAULT_PREFERENCES } from '../../types/preferences'
import { defaultRules } from '../../core/edge/house-edge'

describe('VarianceVisualizer', () => {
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

  it('renderiza controles, chart y resumen', () => {
    render(<VarianceVisualizer />)
    expect(screen.getByLabelText('Número de players')).toBeInTheDocument()
    expect(screen.getByLabelText('Horas simuladas')).toBeInTheDocument()
    expect(screen.getByTestId('variance-chart')).toBeInTheDocument()
    expect(screen.getByTestId('variance-summary')).toBeInTheDocument()
  })

  it('el resumen reporta mejor y peor player coherentes', () => {
    render(<VarianceVisualizer />)
    const summary = screen.getByTestId('variance-summary').textContent ?? ''
    expect(summary).toMatch(/mejor player/)
    expect(summary).toMatch(/peor player/)
  })

  it('re-simular produce una corrida distinta (seed nuevo)', () => {
    render(<VarianceVisualizer />)
    const before = screen.getByTestId('variance-summary').textContent
    fireEvent.click(screen.getByTestId('resimulate'))
    const after = screen.getByTestId('variance-summary').textContent
    expect(after).not.toBe(before)
  })

  it('cambiar players no rompe el render', () => {
    render(<VarianceVisualizer />)
    fireEvent.change(screen.getByLabelText('Número de players'), { target: { value: '10' } })
    expect(screen.getByTestId('variance-chart')).toBeInTheDocument()
  })
})
