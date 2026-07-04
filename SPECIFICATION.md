# bj-counter — Specification

> SPARC Phase 1 output
> Status: pendiente quality gate del usuario
> Created: 2026-05-04

## Overview

App PWA single-user para card counting de Blackjack, uso personal. Calculadora de betting profesional (bet spreads, riesgo, EV) con house-edge math al estilo Wizard of Odds, más un practice mode. Offline-first, instalable en phone/desktop, persistencia local en IndexedDB.

**Scope locked v1**:
- Tier A + Tier B (sin Tier C).
- Modo toggle Training / Live Aid.
- Hi-Lo solamente. Arquitectura preparada para multi-sistema sin reescritura.
- Español de México como default UI.

## Out of scope explícito

- Multi-counting-system runtime expuesto al usuario en v1 (Hi-Opt II, KO, Halves, Red 7).
- Tier C: drills específicas de deviation, strategy chart visual interactivo, stats trends largos, export CSV.
- Cloud sync, multi-user, accounts, login.
- Integración con casas de apuestas reales o casinos online.
- Card recognition via camera.
- Distribución vía App Store / Play Store. Solo PWA install.
- Multi-language UI.
- Modo "social" / sharing de sesiones.

## User Stories

### Tier A — Core

#### US-A1 — Counter Hi-Lo manual

**Como** jugador en sesión o practicando, **quiero** un counter Hi-Lo manual con tres botones grandes y decks-remaining input, **para** mantener running count y true count sin carga mental.

Acceptance criteria:

- Botones tappables grandes (mín 64×64 dp): `+1`, `0`, `−1`.
- Cada tap modifica running count. Tap latency <50ms.
- Display prominente del running count.
- Input de decks remaining: slider + number input acoplados. Range 0.25–8, step 0.25.
- True count = RC / decks remaining, recalculado en cada tap. 1 decimal.
- Botón Reset que vuelve RC a 0 y decks remaining al valor del table setup.
- Vibración háptica al tappear (configurable on/off).
- Botón "Undo" que revierte el último tap (al menos 5 niveles).
- Estado persiste en IndexedDB. Tras refresh, el count se mantiene.
- Modo dark dominante, alto contraste para uso con poca luz.
- Soporta input por teclado: tecla `+` para +1, `=` o `0` para 0, `-` para −1, `r` para reset, `u` para undo. (Para uso desktop/laptop.)
- **Protección contra división por cero**: si decks remaining llega a 0 (vía number input manual, edge case), el true count display muestra `—` (em-dash), no `Infinity` ni `NaN`. El RC sigue siendo válido y editable. El number input enforza `min=0.25` en HTML attr y se valida al blur; si el usuario teclea `0` y blurrea, el valor se clampea automáticamente al mínimo. La función pura `computeTrueCount(rc, decks)` retorna `null` cuando `decks <= 0` y la UI mapea `null → '—'`.
- **Prevención de teclado virtual en móvil**: los counter buttons (`+1/0/−1/Reset/Undo`) son `<button>` sin association a inputs. Los number inputs del Table Setup y decks remaining usan `inputmode='decimal'`, `tabindex` controlado, y NO reciben focus por defecto. Tappear cualquier área del counter o sus botones NUNCA debe abrir el teclado virtual; el teclado solo aparece con tap explícito sobre el field. Decks remaining se ajusta primariamente por slider; el number input es secundario y opt-in.

#### US-A2 — Index Display Illustrious 18 + Fab 4

**Como** jugador siguiendo el count, **quiero** ver las 18 deviations de Illustrious 18 + las 4 de Fab 4 con highlight según TC actual, **para** saber exactamente qué deviation hacer.

Acceptance criteria:

- Tabla Illustrious 18 con las 18 deviations estándar de Schlesinger's *Blackjack Attack*. Valores TC exactos verificados durante Phase 2 contra fuente autoritativa.
- Tabla Fab 4 con los 4 surrender plays:
  - 15 vs 10 al TC ≥ 0
  - 15 vs 9 al TC ≥ +2
  - 15 vs A al TC ≥ +1
  - 14 vs 10 al TC ≥ +3
- Filas con TC threshold alcanzado: highlighted con color + bold + posiblemente ícono.
- Filas con threshold lejos del TC actual: muted (gris).
- Filas con TC negativo cuando estás positivo (o viceversa): colapsadas por default, expandibles.
- Tabla compactable: toggle entre vista completa y vista condensada (solo las relevantes en este momento).
- Filtro: si la mesa no tiene surrender, esconder Fab 4. Se controla desde Table Setup.

#### US-A3 — Bet Ramp + Table Setup

**Como** jugador planeando o jugando, **quiero** entrar las rules de la mesa y mi bankroll, **para** recibir un bet ramp recomendado optimizado y conocer mi edge.

Acceptance criteria:

- Pantalla "Table Setup" con todos los inputs del Wizard of Odds calculator:
  - Número de decks: 1, 2, 4, 5, 6, 8.
  - Dealer soft 17: stand / hit.
  - Double after split: yes / no.
  - Doubling restrictions: any 2 / 9–11 / 10–11.
  - Resplit limit: 2 / 3 / 4.
  - Resplit aces: yes / no.
  - Hit split aces: yes / no.
  - Blackjack payout: 3:2 / 6:5.
  - Player protection vs dealer BJ: yes / no.
  - Surrender: none / late.
- Output: house edge basic strategy con cut card, computed automáticamente al cambiar inputs.
- Pantalla "Bankroll & Spread":
  - Input: bankroll total.
  - Input: unit size.
  - Input: max bet ratio (e.g. 1×–8×).
  - Input: Wonging behavior (siempre play / Wong out a TC ≤ X).
- Output: bet ramp como tabla TC → bet (ejemplo: TC≤0: 0 o 1u, TC=+1: 1u, TC=+2: 2u, TC=+3: 4u, etc.).
- Output: Risk of Ruin estimado (preview rápido, full RoR es US-B3).
- Output: expected hourly profit estimado dado hands/hour configurable.
- Botón "Save as preset" guarda el setup con un nombre. Lista de presets para volver a cargar.
- Validación: rangos sensatos. Avisos si el spread es agresivo vs bankroll.

#### US-A4 — Practice Mode con deck virtual

**Como** estudiante de counting, **quiero** que la app reparta cartas virtuales y valide mi count mental, **para** entrenar accuracy bajo presión.

Acceptance criteria:

- Pantalla Practice con un único elemento central: la carta actual.
- 4 velocidades configurables:
  - Slow: 2s por carta.
  - Medium: 1s.
  - Fast: 500ms.
  - Casino: 250ms.
- Tamaño de deck configurable: 1, 2, 4, 6, 8 decks.
- Modo "burn percentage" simulado (corte): drills hasta el cut.
- Mientras corre: usuario tappea +1 / 0 / −1 con cada carta (o cuenta mental sin tappear).
- Al final del shoe: input "¿cuál es tu RC final?" → app muestra correcto vs ingresado.
- Métricas tracking:
  - Accuracy de RC final (%).
  - Tiempo total.
  - Streak de shoes correctos consecutivos.
- Modo "drill por carta": app muestra cartas, después de cada una pregunta el RC actual. Para entrenamiento granular.
- Persiste resultados en IndexedDB para Tier B's stats.
- **Manejo de interrupciones mid-drill**: si el usuario sale de Practice mid-shoe (cambio de tab, toggle de modo, refresh, app backgrounded en móvil), el estado del drill persiste en IndexedDB. Estado guardado: deck seed, posición actual en el shoe, cartas ya reveladas, user inputs, RC correcto en el punto. Al volver a Practice: modal con opciones `Continuar drill` o `Reiniciar`. Default automático: continuar si han pasado <15 minutos desde la última acción; sino reiniciar (un drill de hace una hora ya perdió contexto mental). Solo se guarda un drill activo a la vez; uno nuevo lo sobreescribe con confirmación.

### Tier B — Herramientas pro + diferenciador

#### US-B1 — Session Logger

**Como** jugador serio, **quiero** registrar mis sesiones reales con start/end bankroll, hours, location, **para** trackear mi performance contra expected.

Acceptance criteria:

- Form "New Session":
  - Date (default: hoy).
  - Location (texto libre, autocomplete con previous).
  - Starting bankroll.
  - Table rules (cargar preset o ingresar fresh).
  - Bet ramp usado (preset o fresh).
- En sesión activa:
  - Timer corriendo (start/pause/end). **Implementado como diff de timestamps** (`Date.now() - startedAt - pausedDurationTotal`), NO como `setInterval` acumulativo. Razón: en móvil cuando se bloquea pantalla o se backgrounded la app, el JS thread se congela y los timers basados en interval pierden tiempo. Con timestamps, al volver el timer refleja wall-clock real. El UI re-renderiza vía `requestAnimationFrame` o `setInterval` cosmético solo para refrescar el display, pero la fuente de verdad es siempre la diferencia de timestamps.
  - Hands counter (manual increment opcional, cada hand un tap).
  - Notas en texto libre.
- Al cerrar sesión:
  - Ending bankroll.
  - Cálculo automático: profit, hours played, $/hour.
  - Comparación con expected (basado en bet ramp + edge + hours): variance.
- Lista de sesiones pasadas:
  - Sortable por fecha, profit, $/hour.
  - Filter por location.
  - Resumen agregado: total hours, total profit, $/hour overall.
- Exportar individual session a markdown (no CSV — eso es Tier C).

#### US-B2 — Variance Visualizer

**Como** jugador con datos, **quiero** ver mis resultados reales vs expected con bandas de varianza, **para** distinguir mala suerte de strategy bad.

Acceptance criteria:

- Chart de bankroll over time (Recharts):
  - Eje X: número de hands acumuladas.
  - Eje Y: bankroll change.
  - Línea actual: tus resultados reales (de session logger).
  - Línea expected: TC×bet×edge proyección.
  - Bandas de ±1σ y ±2σ alrededor de expected.
- Chart updateable al filtrar por:
  - Última sesión / últimas N sesiones / todo histórico.
  - Por location.
- Métricas mostradas:
  - SCORE (Standard Comparison Of Risk and Expectation) — desviación normalizada.
  - N0 estimado para tu spread actual.
  - Win rate ($/hour).
  - Variance per hour.
- Si no hay datos suficientes (<10 hours): mensaje explicativo "necesitas N hours más para statistical significance".

#### US-B3 — Risk of Ruin Calculator

**Como** jugador planeando bankroll, **quiero** saber el % de chance de bust dado mi spread y bankroll, **para** dimensionar correctamente.

Acceptance criteria:

- Inputs:
  - Bankroll.
  - Bet ramp (preset desde US-A3).
  - Edge (auto desde Table Setup).
  - Goal: doblar bankroll / triplicar / específico número.
- Outputs:
  - % Risk of Ruin antes de alcanzar goal.
  - % Risk of Ruin "for life" (ruin antes de cualquier punto).
  - Hands esperadas hasta goal.
  - Hands esperadas hasta ruin si ocurre.
- Visualización: **curva analítica** usando fórmula estándar de Risk of Ruin (Schlesinger / Griffin: `RoR = ((1 - edge/sd) / (1 + edge/sd))^(bankroll/avgBet)` adaptada para bet ramp). NO Monte Carlo en v1. Razón: Monte Carlo de 1000+ paths bloquea el main thread y trabaría la UI; moverlo a Web Worker queda diferido a post-v1. La curva analítica calcula instantáneamente y permite los sliders interactivos sin lag. Si en el futuro queremos Monte Carlo para bet ramps complejas, se agregará como opción opt-in con Web Worker.
- Sliders interactivos: cambiar bankroll/spread y ver RoR moverse en tiempo real.
- Recomendación textual: "Tu RoR está en 15%. Para reducirlo a <5% necesitas X de bankroll adicional, o reducir spread a Y."

### Cross-cutting

#### US-X1 — Mode Toggle Training / Live Aid

**Como** usuario en distintos contextos, **quiero** un toggle global Training/Live Aid, **para** que la UI priorice lo relevante en cada modo.

Acceptance criteria:

- Toggle en top bar, persistente entre sesiones.
- Modo Training:
  - Tab default: Practice.
  - Counter visible pero secundario.
  - Stats de practice prominentes.
  - Indices visibles para estudio.
- Modo Live Aid:
  - Tab default: Counter.
  - Counter ocupa lo prominente.
  - Bet ramp accesible con un tap.
  - Indices visibles compactos.
  - Practice oculto o muy minimizado.
  - **Wake Lock activo**: cuando entras a Live Aid, la app solicita `navigator.wakeLock.request('screen')` para evitar que el teléfono se auto-bloquee durante una sesión real. Se libera al cambiar a Training, cerrar la app, o tras N minutos de inactividad configurable. Si la API no está disponible (browser viejo o iOS limitado), fallback: mostrar al entrar al modo un toast `"Recomendamos desactivar auto-lock manualmente para esta sesión"`.
- Cambio de modo es inmediato, sin recarga.

#### US-X2 — Persistencia local

**Como** usuario, **quiero** que todo persista localmente sin login ni cloud, **para** privacidad y uso offline.

Acceptance criteria:

- Todo el estado en IndexedDB (Dexie.js).
- Funciona 100% offline tras primera carga.
- Service worker cachea assets y recursos.
- Botón "Export all data" en Settings: dump JSON descargable. Para backup manual.
- Botón "Import data" en Settings: restaurar desde JSON.
- Botón "Reset all" con confirmación doble.
- Preferencias del usuario (modo dark, vibración, velocidad practice default) persisten también.

## Data Models (high-level, types finalizados en Phase 3)

```
CountingSystem: 'hi-lo' | (extensible) 'ko' | 'hi-opt-ii' ...

CounterState {
  system, runningCount, decksRemaining, undoHistory[]
}

TableRules {
  decks, dealerSoft17, doubleAfterSplit, doublingRestrictions,
  resplitLimit, resplitAces, hitSplitAces,
  blackjackPayout, surrender, protectionVsDealerBJ
}

BetRamp {
  bankroll, unit, maxRatio, wongOutTC,
  rampStops[{tc, bet}], computedEdge, computedRoR, expectedHourly
}

Session {
  id, startedAt, endedAt, location?, startingBankroll, endingBankroll,
  handsPlayed, tableRulesSnapshot, betRampSnapshot, notes?
}

PracticeRound {
  id, timestamp, deckSize, speed, finalRC_correct, finalRC_user,
  durationMs, accuracy
}

UserPreferences {
  mode: 'training'|'live-aid', theme: 'dark'|'light',
  hapticEnabled, defaultPracticeSpeed, ...
}

Preset {
  id, name, tableRules, betRamp
}
```

## Non-Functional Requirements

| Categoría | Requirement |
|---|---|
| Plataforma | PWA installable. Web + Android + iOS via Add to Home Screen. Desktop via Chrome/Edge install prompt. |
| Offline | 100% functional offline tras primer load. Service worker maneja cache. |
| Performance | Tap latency <50ms. Initial load <2s en 4G. Re-render del counter <16ms. |
| Persistencia | IndexedDB vía Dexie.js. Cero cloud, cero server. |
| A11y | WCAG 2.2 AA. Keyboard navigation completa. Screen reader friendly. Contrast ratio AA en ambos themes. |
| Responsive | Mobile-first. Breakpoints sm (<640px), md (640–1024), lg (>1024). |
| Testing | 80%+ coverage en `src/core/`. Critical user flows con Playwright e2e. |
| Privacy | Cero telemetría. Cero analytics. Cero llamadas externas tras carga inicial. |
| Localización | UI en español MX. Strings en archivo central, listas para multi-idioma post-v1. |

## Definition of Done para v1

- [ ] Todas las US (A1–A4, B1–B3, X1, X2) implementadas con AC verificadas.
- [ ] 80%+ coverage en `src/core/`.
- [ ] Playwright e2e cubre: counter flow, practice flow, bet ramp flow, session save/load, mode toggle.
- [ ] Lighthouse PWA score ≥90.
- [ ] Lighthouse A11y score ≥90.
- [ ] Service worker registra y app abre offline tras unload.
- [ ] Instalable como PWA en Android Chrome y desktop Edge/Chrome verificado por el usuario.
- [ ] House edge values verificadas contra Wizard of Odds publicado para 3+ configuraciones de mesa estándar.
- [ ] Illustrious 18 indices verificadas contra fuente autoritativa (Schlesinger o Wizard appendix).
- [ ] README.md con install instructions y screenshots.
- [ ] NOTES.md actualizado con estado final.
- [ ] Repo en estado committable (git init + commits limpios por phase).

## Phase 1 Quality Gate

Para avanzar a Phase 2 — Pseudocode, el usuario debe confirmar:

- Las US capturan todo lo que quieres en v1, ni menos ni más.
- Los AC son lo que esperas como "feature done".
- El out-of-scope es lo que efectivamente prefieres dejar para v2.
- La Definition of Done refleja tu estándar de calidad.

Si hay ajustes, los aplico aquí. Si todo bien, paso a Phase 2.
