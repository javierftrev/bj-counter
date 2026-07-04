import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ErrorBoundary } from './components/shell/ErrorBoundary'
import { ShellLayout } from './components/shell/ShellLayout'
import { DeviationsScreen } from './components/deviations/DeviationsScreen'
import { RampLayout } from './components/ramp/RampLayout'
import { BetRampScreen } from './components/ramp/BetRampScreen'
import { SpreadsTab } from './components/ramp/SpreadsTab'
import { TripCalculator } from './components/ramp/TripCalculator'

// Recharts va en su propio chunk — sólo se paga al entrar a Varianza.
const VarianceVisualizer = lazy(() =>
  import('./components/ramp/VarianceVisualizer').then((m) => ({
    default: m.VarianceVisualizer,
  })),
)
import { PracticeHub } from './components/practice/PracticeHub'
import { BasicStrategyDrill } from './components/practice/BasicStrategyDrill'
import { DeviationsDrill } from './components/practice/DeviationsDrill'
import { TcConversionDrill } from './components/practice/TcConversionDrill'
import { BetSpreadDrill } from './components/practice/BetSpreadDrill'
import { FreePlay } from './components/practice/FreePlay'
import { TrainingStats } from './components/practice/TrainingStats'
import { PracticePage } from './pages/PracticePage'
import { SessionsPage } from './pages/SessionsPage'
import { SettingsPage } from './pages/SettingsPage'
import { ThemeProvider } from './providers/ThemeProvider'
import { usePreferencesStore } from './stores/preferences-store'
import { useTableSetupStore } from './stores/table-setup-store'
import { useSessionStore } from './stores/session-store'
import { usePracticeStore } from './stores/practice-store'
import { useTrainingStore } from './stores/training-store'

export function App() {
  useEffect(() => {
    void usePreferencesStore.getState().hydrate()
    void useTableSetupStore.getState().hydrate()
    void useSessionStore.getState().hydrate()
    void usePracticeStore.getState().hydrate()
    void useTrainingStore.getState().hydrate()
  }, [])

  return (
    <ThemeProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <Routes>
            <Route element={<ShellLayout />}>
              <Route index element={<Navigate to="/practice" replace />} />
              <Route path="deviations" element={<DeviationsScreen />} />
              <Route path="ramp" element={<RampLayout />}>
                <Route index element={<BetRampScreen />} />
                <Route path="spreads" element={<SpreadsTab />} />
                <Route path="trip" element={<TripCalculator />} />
                <Route
                  path="variance"
                  element={
                    <Suspense
                      fallback={<div className="p-4 text-sm text-muted">Cargando simulador…</div>}
                    >
                      <VarianceVisualizer />
                    </Suspense>
                  }
                />
              </Route>
              <Route path="practice" element={<PracticeHub />} />
              <Route path="practice/counting" element={<PracticePage />} />
              <Route path="practice/basic" element={<BasicStrategyDrill />} />
              <Route path="practice/deviations" element={<DeviationsDrill />} />
              <Route path="practice/tc" element={<TcConversionDrill />} />
              <Route path="practice/bets" element={<BetSpreadDrill />} />
              <Route path="practice/free" element={<FreePlay />} />
              <Route path="practice/stats" element={<TrainingStats />} />
              <Route path="sessions" element={<SessionsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
    </ThemeProvider>
  )
}
