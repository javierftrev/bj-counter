import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DeviationsScreen } from './DeviationsScreen'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { defaultRules } from '../../core/edge/house-edge'

describe('DeviationsScreen', () => {
  beforeEach(() => {
    useTableSetupStore.setState({
      currentRules: defaultRules(),
      presets: [],
      currentPresetId: null,
    })
  })

  it('renders TC input starting at 0', () => {
    render(<DeviationsScreen />)
    expect(screen.getByTestId('tc-input')).toHaveValue(0)
  })

  it('updates TC when user types', () => {
    render(<DeviationsScreen />)
    fireEvent.change(screen.getByTestId('tc-input'), { target: { value: '3' } })
    expect(screen.getByTestId('tc-input')).toHaveValue(3)
  })

  it('shows Insurance Pass when TC < 3', () => {
    render(<DeviationsScreen />)
    expect(screen.getByTestId('insurance-action').textContent).toMatch(/Pass/)
  })

  it('shows Insurance TAKE when TC >= 3', () => {
    render(<DeviationsScreen />)
    fireEvent.change(screen.getByTestId('tc-input'), { target: { value: '3' } })
    expect(screen.getByTestId('insurance-action').textContent).toMatch(/TAKE/)
  })

  it('renders the full strategy chart with hard/soft/pair sections', () => {
    render(<DeviationsScreen />)
    expect(screen.getByRole('article', { name: /Basic Strategy/ })).toBeInTheDocument()
    // Hard 21 row's cells exist
    expect(screen.getByTestId('cell-hard-21-2')).toBeInTheDocument()
    // Soft 13 row
    expect(screen.getByTestId('cell-soft-13-2')).toBeInTheDocument()
    // Pair A,A row
    expect(screen.getByTestId('cell-pair-11-2')).toBeInTheDocument()
  })

  it('cell 16 vs 10 with late surrender keeps R at TC=0 — surrender outranks the I18 stand', () => {
    useTableSetupStore.setState({
      currentRules: { ...defaultRules(), surrender: 'late' },
      presets: [],
      currentPresetId: null,
    })
    render(<DeviationsScreen />)
    const cell = screen.getByTestId('cell-hard-16-10')
    expect(cell.getAttribute('data-action')).toBe('R')
    expect(cell.getAttribute('data-deviation')).toBe('false')
  })

  it('cell 16 vs 10 without surrender applies I18 stand at TC=0', () => {
    render(<DeviationsScreen />)
    const cell = screen.getByTestId('cell-hard-16-10')
    expect(cell.getAttribute('data-action')).toBe('S')
    expect(cell.getAttribute('data-deviation')).toBe('true')
  })

  it('cell action for 16 vs 10 changes to H (basic) at TC=-1 without surrender', () => {
    render(<DeviationsScreen />)
    fireEvent.change(screen.getByTestId('tc-input'), { target: { value: '-1' } })
    const cell = screen.getByTestId('cell-hard-16-10')
    expect(cell.getAttribute('data-action')).toBe('H')
    expect(cell.getAttribute('data-deviation')).toBe('false')
  })

  it('cell action for 12 vs 4 flips to H at TC=-1 (I18 negative)', () => {
    render(<DeviationsScreen />)
    fireEvent.change(screen.getByTestId('tc-input'), { target: { value: '-1' } })
    const cell = screen.getByTestId('cell-hard-12-4')
    expect(cell.getAttribute('data-action')).toBe('H')
    expect(cell.getAttribute('data-deviation')).toBe('true')
  })
})
