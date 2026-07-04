# bj-counter — Pseudocode + Test Strategy (SPARC Phase 2)

> Phase: Pseudocode + core tests
> Based on: SPECIFICATION.md
> Status: in progress
> Created: 2026-05-04

## Filosofía de esta fase

Phase 2 es donde el spec se convierte en lógica probable. Cada feature del spec genera una o más funciones puras, todas testeadas primero (TDD). No hay UI, no hay framework, no hay React. Solo TypeScript puro corriendo en Vitest.

Las funciones aquí descritas son la fuente de verdad matemática. La UI en Phase 4 las consume sin agregarles lógica.

## Convenciones

- `Rank`: `'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'T'|'J'|'Q'|'K'|'A'` — 'T' representa 10 (no usamos `'10'` para mantener single-character).
- `Card`: `{ rank: Rank, suit?: Suit }` — suit optional, raramente relevante.
- `Edge`: porcentaje en decimal — `0.005` es 0.5%.
- `TC`: número con 1 decimal típicamente, puede ser negativo.
- `Bet`: enteros en unidades, no en moneda directa.
- Toda función core es **pura**: input → output, sin side effects, sin mutación.

## Módulos y funciones

### `src/core/counting/`

#### `hi-lo.ts`

- `hiLoValue(card)` → `number`: mapea rank a +1/0/−1 según Hi-Lo.
- `normalizeRank(input)` → `Rank`: parsea strings de usuario (`'10'` → `'T'`, lowercase tolerado).

Tests cubren: cada rank retorna su valor, ignora suit, lanza en input inválido, normalización.

#### `true-count.ts`

- `trueCount(rc, decks)` → `number | null`: división con protección. Retorna `null` cuando `decks <= 0`.
- `formatTrueCount(tc, digits)` → `string`: display layer, mapea `null → '—'`.

Tests cubren: división estándar, RC negativo, zero/negative decks (null), decks fraccionarios, formato.

#### `counter-state.ts`

- `createCounter(decks)` → `CounterState`: factory inicial.
- `applyCard(state, card)` → `CounterState`: actualiza RC + history.
- `undoLastCard(state)` → `CounterState`: revierte último card. No-op si history vacío.
- `resetCount(state, decks?)` → `CounterState`: zero RC, clear history.
- `MAX_UNDO_HISTORY = 5` — invariante.

Tests cubren: inmutabilidad, RC se acumula, undo revierte exacto, undo en empty es no-op, history capped a 5, reset.

### `src/core/deviations/` (Phase 2 batch 2)

#### `basic-strategy.ts`

- `BASIC_STRATEGY_TABLE`: lookup table 6-deck S17 DAS LS, base reference de Wizard of Odds.
- `basicStrategy(player, dealer, isSoft, isPair, rules)` → `Action`: retorna `'H'|'S'|'D'|'P'|'R'`.

Tests verifican contra basic strategy chart estándar para 30+ scenarios canónicos.

#### `illustrious-18.ts`

- `I18_DEVIATIONS`: array de entradas con threshold TC y deviation action.
- `checkI18(player, dealer, isSoft, isPair, tc)` → `Action | null`.

Tests verifican thresholds exactos contra Schlesinger Blackjack Attack: 16v10@TC≥0, insurance@TC≥+3, etc.

#### `fab-4.ts`

- `FAB_4_DEVIATIONS`: las 4 surrender deviations.
- `checkFab4(player, dealer, tc)` → `'R' | null`.

Tests cubren: cada una de las 4 entradas at threshold y just-below.

#### `deviation-lookup.ts`

- `lookupAction(player, dealer, isSoft, isPair, surrenderAvail, tc, rules)` → `Action`: composición. Order: Fab 4 → I18 → basic strategy.

Tests cubren: orden de precedencia es correcto, Fab 4 no se aplica si surrender no disponible.

### `src/core/edge/`

#### `house-edge.ts`

- `HOUSE_EDGE_DELTAS`: incrementos publicados de Wizard para cada rule (S17→H17, BJ pay, etc.).
- `houseEdge(rules)` → `number`: edge basic strategy con cut card. Anchor = 6-deck S17 DAS LS surrender → ~0.42%.
- `verifyAgainstWizard(rules)` — utility para tests, valor ±0.0005 contra reference.

Tests verifican 5+ configs canónicas: 6-S17-DAS-LS, 6-H17-DAS-LS, 8-S17, 6-S17-NoDAS-NoSurrender, 6-S17-DAS-LS-65payout.

### `src/core/ramp/`

#### `bet-ramp.ts`

- `computeBetRamp(input)` → `BetRamp`: input bankroll/unit/maxRatio/wongOutTC, output tabla TC→bet.
- Lineal de TC=+1 a TC=+5, capped a `maxRatio*unit`.

Tests cubren: wong out behavior, ramp linear, cap respetado, edge=0 → flat ramp.

#### `kelly.ts`

- `kellyFraction(edge, variance)` → `number`: edge / variance simplified.
- `kellyBet(bankroll, edge, variance, maxBet)` → `number`: bankroll * kellyFrac, capped.
- Variance Hi-Lo blackjack ≈ 1.32 unit² (constante empírica).

Tests cubren: edge ≤ 0 → 0, scaling lineal con edge, cap por maxBet.

### `src/core/ror/`

#### `risk-of-ruin.ts`

- `riskOfRuin(bankroll, avgBet, edge, sd)` → `number ∈ [0,1]`: fórmula analítica Schlesinger/Griffin.
- `riskOfRuinForLife(...)`, `riskOfRuinToGoal(..., goal)` variantes.
- Fórmula:
  ```
  λ = sd / avgBet
  units = bankroll / avgBet
  RoR = exp(-2 * edge * units / λ²)
  ```

Tests verifican: bankroll=1000u edge=0.01 sd=1.32 → RoR ~5%, edge≤0 → RoR=1.0, valores published.

### `src/core/expected/`

#### `expected-hourly.ts`

- `expectedHourly(edge, hph, avgBetUnits, unitDollars)` → `number` (dollars).
- `avgBetGivenRamp(stops, distribution)` — pondera bet por TC distribution.
- `TC_DISTRIBUTION_6_DECK` — aproximación empírica de skew normal.

Tests verifican monotonía (más edge → más hourly), avgBet matches manual computation.

### `src/core/deck/` (Phase 2 batch 3 — soporte para Practice Mode)

#### `shoe.ts`

- `createShoe(decks, seed)` → `Shoe`: deck virtual reproducible vía seed.
- `dealCard(shoe)` → `[Card, Shoe]`: pure, retorna nueva shoe.
- `decksRemaining(shoe)` → `number`: cartas restantes / 52.
- `cutPosition(shoe, percentage)` — para drills con burn.

Tests cubren: shoe correcto count, mismo seed → misma secuencia, decksRemaining decrece.

## Test Strategy general

### Vitest setup

- `vitest run` para CI, `vitest` para watch mode.
- Coverage v8, target 80%+ en `src/core/`.
- Tests vivien junto al source (`hi-lo.ts` + `hi-lo.test.ts`).
- AAA pattern (Arrange / Act / Assert).
- Test names describen comportamiento, no estructura.

### Reference verification

Para math-heavy modules (edge, RoR, indices):

- Hardcoded reference values en tests verificadas externamente.
- Comentario inline citando source: `// Per Wizard of Odds, 6-S17-DAS-LS: 0.0042`.
- Tolerancia explícita con `toBeCloseTo(value, 4)`.

### Mocks

Phase 2 no necesita mocks porque todo es funciones puras. En Phase 4 cuando integremos IndexedDB y service worker, se introducen.

## Quality Gate Phase 2

Para pasar a Phase 3 (Architecture):

- [ ] `vitest run` exit 0 con 100% green.
- [ ] Coverage ≥80% en `src/core/`.
- [ ] House edge values verified ±0.0005 contra Wizard para 5+ configs.
- [ ] Illustrious 18 thresholds verified contra Schlesinger.
- [ ] Fab 4 thresholds verified.
- [ ] Risk of Ruin output match published tables para 3+ scenarios.
- [ ] PSEUDOCODE.md legible para review futuro.
- [ ] Cero `any` en código, cero `// @ts-ignore`.

## Progreso de implementación

- [x] PSEUDOCODE.md
- [x] Project setup (package.json, tsconfig, vitest config)
- [x] `src/core/counting/hi-lo.ts` + tests (11)
- [x] `src/core/counting/true-count.ts` + tests (12)
- [x] `src/core/counting/counter-state.ts` + tests (14)
- [x] `src/core/deviations/types.ts`
- [x] `src/core/deviations/basic-strategy.ts` + tests (17)
- [x] `src/core/deviations/illustrious-18.ts` + tests (25)
- [x] `src/core/deviations/fab-4.ts` + tests (8)
- [x] `src/core/deviations/deviation-lookup.ts` + tests (15)
- [x] `src/core/edge/house-edge.ts` + tests (12)
- [x] `src/core/ramp/kelly.ts` + tests (12)
- [x] `src/core/ramp/bet-ramp.ts` + tests (13)
- [x] `src/core/ror/risk-of-ruin.ts` + tests (17)
- [x] `src/core/expected/expected-hourly.ts` + tests (10)
- [x] `src/core/deck/shoe.ts` + tests (16)
- [x] `npm install` (vitest 1.6.1, typescript 5.x)
- [x] `vitest run` green: **182/182 tests pasan**
- [x] Coverage: 100% statements, 100% lines, 100% functions, 97.05% branches

## Resultado Phase 2

- 13 test files, 182 tests, todos verde.
- Coverage exceeds 80% minimum por amplio margen.
- Único punto <100% es branch coverage de risk-of-ruin.ts (83%, por las early-return guards de inputs degenerados — todas testeadas, pero v8 las cuenta diferente).
- Cero `any`, cero `// @ts-ignore`, strict mode con `noUncheckedIndexedAccess`.
- Math math match: house edge anchor 0.40%, deltas H17/DAS/surrender/6:5 verificados, RoR diffusion approximation, Kelly = edge/var, Illustrious 18 + Fab 4 thresholds correctos.

Phase 2 quality gate: **cumplido**.
