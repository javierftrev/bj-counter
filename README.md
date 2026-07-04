<div align="center">

<img src="public/icons/icon-192.png" width="96" alt="bj-counter icon" />

# bj-counter

**Blackjack card counting trainer & professional betting calculator — offline-first PWA**

Practice drills · Full game engine with a strategy coach · Bet spread analysis · Trip risk · Variance simulation · Results tracking

`React 18` · `TypeScript (strict)` · `Vite` · `Zustand` · `Dexie/IndexedDB` · `Recharts` · `Vitest — 572 tests`

</div>

---

## What it does

**Training Suite** — six drills built on a real blackjack game engine:

- **Card Counting** — cards stream at 4 speeds (up to casino pace) from a seeded, reproducible shoe; keep the running count and get validated at the cut card. Interrupted drills resume exactly where they stopped.
- **Basic Strategy** — biased toward hands with real decisions; instant feedback with the correct play.
- **Deviations** — the Illustrious 18 + Fab 4 indices and the insurance line, quizzed *around* their true count thresholds so you learn both sides of each index.
- **True Count conversion** — RC + decks remaining → floored TC.
- **Bet Spread** — given a TC, what does *your* active spread bet? Sampling is biased toward the ramp (TC +1..+6) where the answer actually changes.
- **Free Play** — a complete game (insurance, splits, doubles, surrender, dealer S17/H17, 3:2 or 6:5 payouts) with a live count overlay and an optional coach that corrects both your plays and your bet sizing. Auto-reshuffle at the cut card.
- **Training Stats** — accuracy per drill (7-day and lifetime) plus a review of your recent misses.

**Pro Betting** — bankroll math with the variance treated honestly:

- House edge computed from table rules (decks, S17/H17, DAS, doubling restrictions, resplits, surrender, payout, penetration), calibrated against published Wizard of Odds figures.
- **True count frequencies are simulated, not hardcoded** — deterministic shoe simulation per deck count and penetration, so deeper penetration visibly moves EV, risk and hands/hour at high counts.
- Manual bet spread editor per TC bucket (0 = wong out) with preset spreads and a side-by-side comparison table: average bet, EV/hr, ±1σ/hr, risk of ruin, N0.
- **Trip Calculator** — finite-horizon risk of losing the trip bankroll (Brownian reflection formula, validated against an independent Monte Carlo in the test suite) and the minimum cash to carry for a target risk.
- **Variance Visualizer** — N simulated players on the same spread converging to EV over hundreds of hours.

**Results Tracker** — sessions with a timestamp-based timer (survives phone lock and app kills), expenses, per-casino custom fields, $/hr, net trip profit, cumulative profit-vs-EV chart, CSV export, and full JSON backup/restore with structural validation.

## The math is sourced, not invented

- House edge anchored to the **Wizard of Odds** calculator ("basic strategy with cut card") with the 11 rule deltas verified one by one.
- Playing deviations are the canonical **Illustrious 18 & Fab 4** (Don Schlesinger, *Blackjack Attack*), with correct surrender-vs-index priority and floored-TC convention.
- Risk of ruin uses the diffusion formula with the spread's real per-hand variance (E[bet²]), not a flat-bet approximation; trip risk uses the reflection principle and is cross-checked by Monte Carlo simulation in tests.
- Everything deterministic is seeded (mulberry32) — shoes, drills and simulations are reproducible, which is what makes 572 tests possible.

## Engineering notes

- **Offline-first PWA**: no backend, no accounts, no telemetry. All state lives in IndexedDB/localStorage on the device; service worker auto-updates.
- **Strict TypeScript** (`noUncheckedIndexedAccess`), immutable core, one Zustand store per domain, repository layer over Dexie.
- **TDD on all core math** — the game engine is tested with hand-rigged shoes, card by card; 572 tests across 59 files.
- Recharts is lazy-loaded: the main bundle is ~120 kB gzip.
- Built with the SPARC process — see [SPECIFICATION.md](SPECIFICATION.md), [PSEUDOCODE.md](PSEUDOCODE.md) and [ARCHITECTURE.md](ARCHITECTURE.md) for the full design history.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run test:run   # 572 tests
npm run build      # production PWA in dist/
```

Icons are generated from SVG with `node scripts/generate-icons.mjs`.

## Status & license

Personal project, feature-complete for v1 (Spanish UI). Planned: i18n, E2E suite, multi-count systems (KO, Hi-Opt II — the architecture already supports them).

**All rights reserved.** The code is available for reading and evaluation; contact the author for any other use. Card counting is legal but casinos may refuse service — this software is for training and bankroll analysis: it is a study tool, not something to use at a table.
