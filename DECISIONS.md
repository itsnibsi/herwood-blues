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

## 2026-07-11+: Incremental Migration from Monolith to Engine-Driven App (COMPLETED for core)

- Phase 1 (done): Extract all logic into pure modules + GameEngine class (data, state, actions, ticks, engine, save, ui view models).
- Phase 2-4 (done): Thin shell in index.html, full bootstrap in src/main.ts with GameEngine driving all state/logic. Polished UI/tabs (all 5 tabs functional with shop, crew, hahmo, log, prestige; scenes, modals, actions, travel, etc. ported and wired).
- Phase 5 (done): Legacy script fully removed from source (in git history only). Updated comments/SW.
- GameEngine is now the single source of truth. All mutations via process/tick. UI polished to match original experience.
- Next: See `NEXT-WEEK-PLAN.md` for structured gameplay features, desktop UI improvements, and other work. Desktop UI plan also documented in `DESKTOP-UI-PLAN.md`.

