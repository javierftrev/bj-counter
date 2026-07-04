import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PracticeSetup } from './PracticeSetup'

describe('PracticeSetup', () => {
  it('renders speed and decks selectors with defaults', () => {
    render(
      <PracticeSetup defaultSpeed="medium" defaultDeckCount={6} onStart={vi.fn()} />,
    )
    expect(screen.getByLabelText('Velocidad')).toHaveValue('medium')
    expect(screen.getByLabelText('Decks')).toHaveValue('6')
  })

  it('calls onStart with current speed and deckCount', () => {
    const onStart = vi.fn()
    render(
      <PracticeSetup defaultSpeed="medium" defaultDeckCount={6} onStart={onStart} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar drill' }))
    expect(onStart).toHaveBeenCalledWith({ speed: 'medium', deckCount: 6 })
  })

  it('updates speed via selector before starting', () => {
    const onStart = vi.fn()
    render(
      <PracticeSetup defaultSpeed="medium" defaultDeckCount={6} onStart={onStart} />,
    )
    fireEvent.change(screen.getByLabelText('Velocidad'), { target: { value: 'fast' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar drill' }))
    expect(onStart).toHaveBeenCalledWith({ speed: 'fast', deckCount: 6 })
  })

  it('updates deck count via selector before starting', () => {
    const onStart = vi.fn()
    render(
      <PracticeSetup defaultSpeed="medium" defaultDeckCount={6} onStart={onStart} />,
    )
    fireEvent.change(screen.getByLabelText('Decks'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar drill' }))
    expect(onStart).toHaveBeenCalledWith({ speed: 'medium', deckCount: 2 })
  })
})
