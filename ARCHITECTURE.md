# bj-counter — Architecture (SPARC Phase 3)

> Phase: Architecture
> Based on: SPECIFICATION.md (Phase 1), PSEUDOCODE.md + `src/core/` (Phase 2)
> Status: pendiente quality gate del usuario
> Created: 2026-05-05

## Decisión guía

`src/core/` es la fuente de verdad matemática y se trata como **inmutable** desde aquí en adelante. Phase 3 diseña la capa que la consume: tipos de dominio, persistencia, state management, UI shell. Nada en Phase 3 modifica `src/core/`.

## Tech stack (locked)

| Capa | Decisión |
|---|---|
| Build | Vite con `@vitejs/plugin-react` y `vite-plugin-pwa` |
| UI framework | React 18 |
| Styling | Tailwind CSS con CSS custom properties para themes |
| State | Zustand, un store por dominio (no monolito) |
| Persistencia | Dexie.js sobre IndexedDB |
| Routing | React Router v6, rutas simples flat |
| Charts | Recharts para variance, RoR sliders, bankroll curves |
| PWA | vite-plugin-pwa con Workbox |
| Testing UI | Vitest + Testing Library + Playwright en Phase 4 |

## Estructura de carpetas final

```
D:\proyectos\bj-counter\
├── NOTES.md, SPECIFICATION.md, PSEUDOCODE.md, ARCHITECTURE.md, README.md
├── package.json, tsconfig.json, vite.config.ts, tailwind.config.ts
├── index.html
├── src/
│   ├── main.tsx                  # entry — Phase 4
│   ├── App.tsx                   # router + theme provider — Phase 4
│   ├── core/                     # Phase 2 — math, no UI, INMUTABLE
│   │   ├── counting/
│   │   ├── deviations/
│   │   ├── edge/
│   │   ├── ramp/
│   │   ├── ror/
│   │   ├── expected/
│   │   └── deck/
│   ├── types/                    # Phase 3 — domain types
│   │   ├── app.ts
│   │   ├── session.ts
│   │   ├── practice.ts
│   │   ├── preset.ts
│   │   └── preferences.ts
│   ├── db/                       # Phase 3 schema, Phase 4 impl
│   │   ├── schema.ts             # types + Dexie store strings
│   │   ├── db.ts                 # Phase 4 — Dexie instance
│   │   └── repositories.ts       # Phase 4 — high-level CRUD
│   ├── stores/                   # Phase 3 contracts, Phase 4 impl
│   │   ├── types.ts              # interfaces de cada store
│   │   ├── counter-store.ts      # Phase 4
│   │   ├── table-setup-store.ts  # Phase 4
│   │   ├── bet-ramp-store.ts     # Phase 4
│   │   ├── session-store.ts      # Phase 4
│   │   ├── practice-store.ts     # Phase 4
│   │   └── preferences-store.ts  # Phase 4
│   ├── components/               # Phase 4
│   │   ├── counter/
│   │   ├── deviations/
│   │   ├── ramp/
│   │   ├── practice/
│   │   ├── session/
│   │   └── ui/
│   ├── pages/                    # Phase 4
│   ├── hooks/                    # Phase 4
│   │   ├── useWakeLock.ts
│   │   ├── useHapticFeedback.ts
│   │   ├── useKeyboardShortcuts.ts
│   │   └── useTimestampTimer.ts
│   ├── lib/
│   ├── styles/
│   └── i18n/
├── public/
│   ├── manifest.webmanifest
│   └── icons/
└── tests/
    └── e2e/                      # Playwright
```

## State management

### Filosofía

- Múltiples stores Zustand, uno por dominio.
- Cada store es ortogonal — no se referencia entre sí directamente.
- Coordinación entre stores: vía `useEffect` o subscriptions de Zustand cuando estrictamente necesario.
- Stores envuelven funciones puras de `src/core/`. Ninguna lógica matemática vive en stores.

### Stores

| Store | Estado | Persistencia |
|---|---|---|
| `counterStore` | runningCount, decksRemaining, undoHistory | localStorage debounced (volátil, sobrevive refresh) |
| `tableSetupStore` | currentRules, presets, currentPresetId | IndexedDB tabla `rulePresets` |
| `betRampStore` | bet ramp input actual | localStorage |
| `sessionStore` | active session, history | IndexedDB tabla `sessions` + localStorage para active |
| `practiceStore` | active drill, history | IndexedDB tablas `activeDrill` + `practiceRounds` |
| `preferencesStore` | user preferences | IndexedDB tabla `preferences` |

### Por qué este split

- **counterStore** está separado porque se actualiza en cada tap (target <50ms latency). No queremos que un re-render de session logger lo afecte.
- **tableSetupStore** y **betRampStore** son separados porque table rules cambian raramente, pero bet ramp input cambia mid-session.
- **sessionStore** y **practiceStore** son separados porque tienen lifecycles muy diferentes (un session puede durar horas, un practice drill segundos).
- **preferencesStore** es accedido desde casi todo (theme, mode), aislarlo evita romper otros stores cuando cambia.

## Persistencia (IndexedDB con Dexie)

### Schema v1

| Tabla | Primary key | Indexes secundarios | Razón |
|---|---|---|---|
| `sessions` | `id` (UUID) | `startedAt`, `location` | Listar por fecha o por casino |
| `practiceRounds` | `id` (UUID) | `timestamp`, `accuracy` | Stats trends |
| `rulePresets` | `id` (UUID) | `name` | Find by name |
| `preferences` | `key` (string) | — | Single row, key=`'user'` |
| `activeDrill` | `id` (always `'current'`) | — | Singleton, para resume mid-drill |

### Migrations

Phase 4 inicial = version 1. Migraciones futuras siempre con `db.version(N).upgrade(...)`, nunca schema-blow-away.

Anticipadas:
- v2 si agregamos multi-system (campo `system` en sessions).
- v3 si agregamos tags a sessions.

### Sync store ↔ DB

Patrón:
1. Action en store → mutación in-memory inmediata (UI responsive).
2. Action escribe a Dexie en background.
3. Si DB write falla, log + retry una vez. Toast si falla 2 veces.
4. En mount, store hidrata desde DB.

Counter (más volátil): persiste a localStorage cada 250ms con debounce. IndexedDB sería overkill por la frecuencia.

### Backup

`Settings → Export all data` serializa todas las tablas + preferences a JSON descargable.
`Settings → Import` parsea JSON, valida con schema, reemplaza todo (con doble confirmación).

## Component tree

### Shell layout

```
<App>
  <ThemeProvider>
    <I18nProvider>
      <Router>
        <ShellLayout>
          <TopBar>
            <ModeToggle />
            <SettingsButton />
          </TopBar>
          <Outlet />
          <BottomNav />
        </ShellLayout>
      </Router>
    </I18nProvider>
  </ThemeProvider>
</App>
```

### Pages por modo

**Modo Training**:
- Practice (default)
- Counter
- Deviations
- Sessions / Stats
- Settings

**Modo Live Aid**:
- Counter (default)
- Deviations
- Bet Ramp
- Sessions
- Settings

`BottomNav` y default tab cambian según `preferencesStore.mode`.

### Componentes clave

#### Counter screen

```
<CounterScreen>
  <CountDisplay rc tc decksRemaining />
  <DecksRemainingControl value onChange />
  <CountButtons onTap onUndo onReset />
  {liveAidMode && <CompactDeviations tc />}
  {liveAidMode && <BetRecommendation tc />}
</CounterScreen>
```

`CountButtons` aislado con `React.memo` y dispatcher para garantizar tap latency <50ms.

#### Practice screen

```
<PracticeScreen>
  {!drill && <PracticeSetup onStart />}
  {drill && <PracticeRunner drill />}
</PracticeScreen>

<PracticeRunner>
  <CardDisplay card speed />
  <ProgressBar position total />
  <SpeedSelector value onChange />
  {finished && <PracticeResult correct user />}
</PracticeRunner>
```

Card display usa `requestAnimationFrame` para timing accurate sin bloquear.

#### Bet Ramp

```
<BetRampPage>
  <TableSetupForm rules onChange />
  <EdgeDisplay edge />          // computed via houseEdge()
  <BankrollForm bankroll unit maxRatio wongOutTC onChange />
  <RampDisplay stops avgBet />
  <RorPreview ror />
  <PresetActions onSave onLoad onDelete />
</BetRampPage>
```

#### Session

```
<SessionsPage>
  {active ? <ActiveSessionPanel /> : <NewSessionForm />}
  <SessionHistory list />
  <VarianceChart sessions />
</SessionsPage>

<ActiveSessionPanel>
  <SessionTimer startedAt pausedDuration />  // diff de timestamps
  <HandsCounter onIncrement />
  <Notes value onChange />
  <PauseResumeButton />
  <EndSessionButton onEnd />
</ActiveSessionPanel>
```

## Routing

React Router v6 con rutas flat:

```
/                       → Home (default tab del mode actual)
/counter
/deviations
/ramp
/practice
/sessions
/sessions/:id
/settings
```

Mode toggle no cambia URL — solo BottomNav y default tab.

## Service Worker / PWA

Plugin: `vite-plugin-pwa` con Workbox under the hood.

**Manifest** en `public/manifest.webmanifest`:

```json
{
  "name": "bj-counter",
  "short_name": "BJ Counter",
  "theme_color": "#0a0a0a",
  "background_color": "#0a0a0a",
  "display": "standalone",
  "orientation": "portrait",
  "start_url": "/"
}
```

**Cache strategy**:

| Resource | Strategy |
|---|---|
| App shell (HTML, CSS, JS) | precache (install) |
| Static assets (icons, fonts) | cache-first, expire 30 días |
| Dynamic app code | network-first con timeout 2s, fallback cache |

**Update flow**:
1. SW detecta nueva versión disponible.
2. Toast: "Nueva versión disponible. Actualizar?"
3. Click → `skipWaiting` + reload.

## Theming

CSS custom properties en `:root` y `[data-theme="dark"]`:

```css
:root {
  --bg-primary: oklch(98% 0 0);
  --text-primary: oklch(15% 0 0);
  --accent: oklch(55% 0.2 250);
  --tap-feedback: oklch(50% 0.15 250);
}

[data-theme="dark"] {
  --bg-primary: oklch(15% 0 0);
  --text-primary: oklch(95% 0 0);
  --accent: oklch(70% 0.2 250);
  --tap-feedback: oklch(60% 0.15 250);
}
```

`ThemeProvider` lee `preferencesStore.theme`, aplica `data-theme` attr en `<html>`. `'system'` respeta `prefers-color-scheme`.

## A11y

- Counter buttons: `<button>` con `aria-label="Incrementar count"` etc.
- Tabla deviations: `<table>` con headers semánticos.
- Slider decks remaining: `<input type="range">` con `aria-valuemin/max/now`.
- Modal de Resume drill: focus trap, ESC cierra.
- Color contrast ≥4.5:1 en ambos themes.
- `prefers-reduced-motion`: deshabilita animaciones de cards.
- Keyboard nav full: tab order, Enter activa botones, Escape cierra modales.
- Counter buttons NO inputs: prevenir el problema de virtual keyboard del Phase 1 review.

## Performance

- `React.memo` en CountButtons y CountDisplay.
- `useCallback` en handlers que se pasan a memo'd children.
- Lazy load: pages no-default lazy con `React.lazy` + Suspense.
- IndexedDB writes en background, no bloquean UI.
- Service worker precache solo el shell crítico, target <200KB JS gzip.

## Testing strategy (Phase 4)

| Tipo | Tooling | Cobertura |
|---|---|---|
| Unit core | Vitest | Ya 100%/97% (Phase 2) |
| Unit stores | Vitest + happy-dom | 80%+ |
| Integration DB | Vitest + fake-indexeddb | tests de Dexie schema, migrations |
| Component | Vitest + Testing Library | smoke tests + key interactions |
| E2E | Playwright | counter flow, practice flow, ramp flow, session flow |
| Visual | Playwright screenshots | hero screens en mobile/desktop |

## Phase 3 quality gate

- [x] ARCHITECTURE.md escrito
- [x] Types contractuales en `src/types/`
- [x] DB schema definido en `src/db/schema.ts`
- [x] Store interfaces en `src/stores/types.ts`
- [x] `npm run typecheck` pasa con todos los nuevos tipos
- [ ] Tu aprobación del design

## Próximo: Phase 4 Refinement

- Instalar React stack: react, react-dom, zustand, dexie, vite, plugins.
- Implementar stores Zustand siguiendo los contratos de `src/stores/types.ts`.
- Implementar pages + components siguiendo el component tree.
- Conectar UI ↔ stores ↔ core ↔ DB.
- Tests por componente.
- Quality gate Phase 4: 80%+ coverage incluyendo UI, a11y AA, todas las US del spec funcionando, build PWA produce.
