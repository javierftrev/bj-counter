import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TableSetupForm } from './TableSetupForm'
import { defaultRules } from '../../core/edge/house-edge'

describe('TableSetupForm', () => {
  it('renders all rule controls with current values', () => {
    render(<TableSetupForm rules={defaultRules()} onChange={vi.fn()} />)
    expect(screen.getByLabelText('Decks')).toHaveValue('6')
    expect(screen.getByLabelText('Dealer soft 17')).toHaveValue('stand')
    expect(screen.getByLabelText('Double after split (DAS)')).toBeChecked()
    expect(screen.getByLabelText('Pago de blackjack')).toHaveValue('3:2')
    expect(screen.getByLabelText('Surrender')).toHaveValue('none')
  })

  it('calls onChange when decks selection changes', () => {
    const onChange = vi.fn()
    render(<TableSetupForm rules={defaultRules()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Decks'), { target: { value: '8' } })
    expect(onChange).toHaveBeenCalledWith({ decks: 8 })
  })

  it('calls onChange when dealer S17/H17 toggles', () => {
    const onChange = vi.fn()
    render(<TableSetupForm rules={defaultRules()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Dealer soft 17'), { target: { value: 'hit' } })
    expect(onChange).toHaveBeenCalledWith({ dealerSoft17: 'hit' })
  })

  it('calls onChange when blackjack payout changes', () => {
    const onChange = vi.fn()
    render(<TableSetupForm rules={defaultRules()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Pago de blackjack'), { target: { value: '6:5' } })
    expect(onChange).toHaveBeenCalledWith({ blackjackPayout: '6:5' })
  })

  it('calls onChange when surrender changes', () => {
    const onChange = vi.fn()
    render(<TableSetupForm rules={defaultRules()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Surrender'), { target: { value: 'none' } })
    expect(onChange).toHaveBeenCalledWith({ surrender: 'none' })
  })

  it('calls onChange when DAS toggles', () => {
    const onChange = vi.fn()
    render(<TableSetupForm rules={defaultRules()} onChange={onChange} />)
    fireEvent.click(screen.getByLabelText('Double after split (DAS)'))
    expect(onChange).toHaveBeenCalledWith({ doubleAfterSplit: false })
  })

  it('calls onChange when resplit aces toggles', () => {
    const onChange = vi.fn()
    render(<TableSetupForm rules={defaultRules()} onChange={onChange} />)
    fireEvent.click(screen.getByLabelText('Resplit aces'))
    expect(onChange).toHaveBeenCalledWith({ resplitAces: true })
  })
})
