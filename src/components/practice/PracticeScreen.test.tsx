import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import { PracticeScreen } from './PracticeScreen'
import { usePracticeStore } from '../../stores/practice-store'
import { RESUME_THRESHOLD_MS, type ActiveDrill } from '../../types/practice'
import { getDb, resetDb } from '../../db/db'

function drill(overrides: Partial<ActiveDrill> = {}): ActiveDrill {
  const now = Date.now()
  return {
    id: 'current',
    shoeSeed: 42,
    deckCount: 6,
    speed: 'slow',
    position: 100,
    startedAt: now - 60_000,
    lastActionAt: now - 1_000,
    ...overrides,
  }
}

const staleDrill = () =>
  drill({ lastActionAt: Date.now() - RESUME_THRESHOLD_MS - 60_000 })

describe('PracticeScreen — resume de drill interrumpido', () => {
  beforeEach(() => {
    usePracticeStore.setState({ activeDrill: null, history: [], hydrated: false })
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('shows setup when hydration finishes without a stored drill', () => {
    render(<PracticeScreen />)
    act(() => {
      usePracticeStore.setState({ hydrated: true })
    })
    expect(screen.getByText('Practice Setup')).toBeInTheDocument()
  })

  it('shows the resume prompt when late hydration reveals a stale drill', () => {
    render(<PracticeScreen />)
    expect(screen.getByText('Practice Setup')).toBeInTheDocument()

    act(() => {
      usePracticeStore.setState({ activeDrill: staleDrill(), hydrated: true })
    })

    expect(screen.getByTestId('resume-prompt')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reiniciar' })).toBeInTheDocument()
  })

  it('shows the prompt when mounting with an already-hydrated stale drill', () => {
    usePracticeStore.setState({ activeDrill: staleDrill(), hydrated: true })
    render(<PracticeScreen />)
    expect(screen.getByTestId('resume-prompt')).toBeInTheDocument()
  })

  it('auto-resumes into the runner when the drill is fresh (< 15 min)', () => {
    usePracticeStore.setState({ activeDrill: drill(), hydrated: true })
    render(<PracticeScreen />)
    expect(screen.getByTestId('card-display')).toBeInTheDocument()
  })

  it('Continuar resumes the stored drill at its persisted position', () => {
    usePracticeStore.setState({ activeDrill: staleDrill(), hydrated: true })
    render(<PracticeScreen />)

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(screen.getByTestId('card-display')).toBeInTheDocument()
    expect(usePracticeStore.getState().activeDrill?.position).toBe(100)
  })

  it('Reiniciar discards the stored drill and returns to setup', async () => {
    usePracticeStore.setState({ activeDrill: staleDrill(), hydrated: true })
    render(<PracticeScreen />)

    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }))

    await waitFor(() => {
      expect(screen.getByText('Practice Setup')).toBeInTheDocument()
    })
    expect(usePracticeStore.getState().activeDrill).toBeNull()
  })

  it('starting a new drill from setup still works after hydration', () => {
    usePracticeStore.setState({ hydrated: true })
    render(<PracticeScreen />)

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar drill' }))

    expect(screen.getByTestId('card-display')).toBeInTheDocument()
    expect(usePracticeStore.getState().activeDrill).not.toBeNull()
  })
})
