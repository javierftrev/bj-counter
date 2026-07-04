import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FreePlay } from './FreePlay'
import { useTrainingStore } from '../../stores/training-store'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, SUGGESTED_SPREAD_ID } from '../../stores/bet-ramp-store'
import { defaultRules } from '../../core/edge/house-edge'
import { getDb, resetDb } from '../../db/db'

function renderFreePlay() {
  return render(
    <MemoryRouter>
      <FreePlay />
    </MemoryRouter>,
  )
}

/** Juega la ronda en curso hasta liquidarla (elige Stand / Sin seguro). */
function playOutRound(): void {
  for (let guard = 0; guard < 20; guard++) {
    if (screen.queryByTestId('fp-result') !== null) return
    const noInsurance = screen.queryByRole('button', { name: 'Sin seguro' })
    if (noInsurance !== null) {
      fireEvent.click(noInsurance)
      continue
    }
    const stand = screen.queryByRole('button', { name: 'Stand' })
    if (stand !== null) {
      fireEvent.click(stand)
      continue
    }
    break
  }
}

describe('FreePlay', () => {
  beforeEach(() => {
    localStorage.clear()
    useTrainingStore.setState({ results: [], hydrated: true })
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
  })

  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('arranca en fase de apuesta con el count visible', () => {
    renderFreePlay()
    expect(screen.getByTestId('fp-bet-options')).toBeInTheDocument()
    expect(screen.getByTestId('fp-count').textContent).toMatch(/RC/)
  })

  it('apostar reparte una mano y se puede jugar hasta el resultado', () => {
    renderFreePlay()
    const betButtons = screen.getByTestId('fp-bet-options').querySelectorAll('button')
    fireEvent.click(betButtons[0] as HTMLElement)

    expect(screen.getByTestId('fp-dealer')).toBeInTheDocument()
    playOutRound()

    expect(screen.getByTestId('fp-result')).toBeInTheDocument()
    expect(screen.getByTestId('fp-session').textContent).toMatch(/1 manos/)
  })

  it('Siguiente mano regresa a la fase de apuesta', () => {
    renderFreePlay()
    const betButtons = screen.getByTestId('fp-bet-options').querySelectorAll('button')
    fireEvent.click(betButtons[0] as HTMLElement)
    playOutRound()

    fireEvent.click(screen.getByTestId('fp-next'))
    expect(screen.getByTestId('fp-bet-options')).toBeInTheDocument()
  })

  it('ocultar el count quita el overlay', () => {
    renderFreePlay()
    fireEvent.click(screen.getByLabelText('Count'))
    expect(screen.queryByTestId('fp-count')).not.toBeInTheDocument()
  })

  it('al salir con manos jugadas guarda un DrillResult de freePlay', () => {
    const view = renderFreePlay()
    const betButtons = screen.getByTestId('fp-bet-options').querySelectorAll('button')
    fireEvent.click(betButtons[0] as HTMLElement)
    playOutRound()
    view.unmount()

    const results = useTrainingStore.getState().results
    expect(results.length).toBeGreaterThanOrEqual(1)
    expect(results[0]?.drillType).toBe('freePlay')
  })
})
