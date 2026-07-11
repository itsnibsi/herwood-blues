# Decisions

## 2026-07-11: Move to TypeScript + Vite

- Use Vite with plain TypeScript and DOM rendering.
- Avoid React or another UI framework until the UI complexity clearly needs it.
- Preserve the current game behavior during the architecture migration.
- Keep save migration backwards-compatible with the previous single-file localStorage saves.
- Store a raw pre-migration backup before writing a converted save.

## 2026-07-11: Save Shape

- Add an explicit `version` field to the saved game state.
- Keep old keys readable:
  - `pantit + kolikot` migrate to `money`.
  - `lifetimePantit` migrates to `lifetimeMoney`.
  - `lastPrestigePantit` migrates to `lastPrestigeMoney`.
  - old crew stat fields migrate into juoksupoika output stats.
  - old `ranta` area id maps to `ibiza`.

## 2026-07-11: Migration Strategy

- Perform the refactor **incrementally** and carefully. Each step must keep `npm run check` and `npm run build` passing.
- Keep the original monolithic `index.html` (with its embedded game logic) fully functional as the reference implementation for as long as needed. The new modular TypeScript code will be developed in parallel in `src/` until it reaches parity.
- Preserve **exact** current game behavior, numbers, events, timings, and save semantics during the entire migration.
- Do not introduce new gameplay features until the architecture migration is complete and verified.
- Rely on TypeScript compiler checks (`tsc --noEmit`) and build success for verification during development (browser/manual testing handled separately later).
- Update DECISIONS.md, WORKLOG.md, and TODO.md with every significant step. Commit frequently with clear messages.
- The final structure should allow the built output (Vite) + service worker to deliver the identical PWA experience.

## 2026-07-11+: Incremental Migration from Monolith to Engine-Driven App

- Phase 1 (done): Extract all logic into pure modules + GameEngine class (data, state, actions, ticks, engine, save, ui view models).
- Phase 2 (current): Convert root `index.html` into a thin DOM shell. Implement bootstrap in `src/main.ts` using `GameEngine`.
  - Reuse existing DOM IDs and structure (#app, .receipt, action cards, tabs, etc.).
  - Drive game state exclusively via `new GameEngine()`, `engine.process(cmd)`, `engine.tick()`.
  - Use `src/ui/` viewModels + direct DOM updates for rendering (start minimal, expand).
  - Keep old inline script commented out or in git history; new code must match behavior exactly.
- Phase 3: Port render functions incrementally (receipt, cart, actions, area tabs, log, etc.) into focused UI modules under `src/ui/`.
- Phase 4: Wire full features (modals, SVG scenes, prestige UI, automation toggles, travel badges) using engine results and view models.
- Phase 5: Remove legacy script entirely; update SW + build for clean PWA if needed.
- Always: After each ported piece, verify via smoke checks + build. Legacy behavior must be identical (use engine for all mutations).
- Use `GameEngine` as the single source of truth for game state and simulation.

