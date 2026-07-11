# Todo

## Current Status (as of 2026-07-11)

The full game (all mechanics, UI, saves, PWA) is complete and playable in the legacy single-file `index.html` (~2037 lines, monolithic script).

Vite + TypeScript tooling has been scaffolded (package.json, tsconfig, minimal src/, build & check scripts work). However, **no game code has been moved yet**. `src/main.ts` is a placeholder. The `npm run build` still emits the old `index.html` as the app.

See WORKLOG.md for the detailed status report and DECISIONS.md for migration rules.

Significant incremental progress has been made on the architecture migration (see individual items and WORKLOG.md for details). The legacy index.html remains the reference implementation.

## Architecture Migration

- [~] Set up Vite + TypeScript build.
  - Tooling present and `npm run build` / `check` succeed.
  - Added `vite.config.ts` (minimal + comments) for future control.
  - Multiple modules extracted under `src/game/` and wired.
  - `src/` is not yet the runtime driver (legacy index.html still is).
  - Next: continue porting actions, ticks, and UI.
- [~] Move static data to typed modules.
  - Created `src/game/types.ts` (Area, UpgradeDef, RecruitDef, ItemDef, GameState, etc.)
  - Created `src/game/data.ts` with exact copies of SIGN_LINES, AREAS, AREA_ORDER, UPGRADES, RECRUITS, ITEMS_POOL, RIVALS, COP_LINES, DEFAULT_GUARD_LINES + small helpers.
  - Created `src/game/index.ts` barrel.
  - Wired a basic import into `src/main.ts` (modules now participate in build).
  - Legacy data still lives in index.html (intentional duplication during migration).
- [~] Move state defaults and selectors to typed modules.
  - Created `src/game/state.ts`:
    - DEFAULT_STATE (now with explicit `version: 1`)
    - cloneState / createDefaultState
    - Pure utils (euro, clamp, pick, now)
    - Calculation functions that take state as argument: capacity, digYieldMult, begYieldMult, cooldownMult, bigFindBonus, helperItemMult, itemsBonus, upg*, xpNeeded, charMult, isAreaUnlocked, nextLockedArea, status flags (duoHeatActive etc.), pure earn/spend, cooldown helpers.
  - Wired into barrel and main.ts example usage.
  - Legacy code in index.html still uses its internal copies.
- [~] Move save/load/migration to a dedicated module.
  - Created `src/game/save.ts`:
    - Storage wrappers (localStorage + window.storage compatibility)
    - `loadGame()`, `saveGame(state, immediate?)`, `hardReset()`
    - `migrateAndNormalize(raw)` — central migration with backup logic
    - Uses new DEFAULT_STATE (version: 1) + our typed helpers
    - All original migration rules preserved (money, crew stats, ranta→ibiza, kerays→pullot, area validation, etc.)
  - Exported via barrel and lightly exercised in main.ts.
  - Legacy save code remains in index.html for now.
- [~] Move gameplay actions and tick systems out of rendering.
  - `src/game/actions.ts`: Core + expanded: dig/beg/bum etc + buyUpgrade, recruit, travel, unlock, prestige, resolveFullBottle, toggleAuto.
  - `src/game/ticks.ts`: Background systems.
  - `src/game/engine.ts`: `processCommand` (supports PlayerCommand union), `applyAction`, `runTick`, `runTicks`, and `GameEngine` class (with load/save integration).
  - Pure helpers added to state.ts for all new actions.
  - Significantly closer to being able to drive the game independently of index.html logic.
  - Smoke now exercises prestige, buys, recruits, commands.
  - **Ready for migration phase**: Engine can fully drive gameplay.

## Migration to Engine-Driven App (starting now)

- [x] Convert `index.html` to thin shell (keep #app structure, CSS, removed giant inline <script>). Added module script.
  - File is now ~690 lines of structure + styles only.
- [x] Implement full bootstrap in `src/main.ts`:
  - `new GameEngine()`, loadSaved, tick loop with setInterval calling engine.tick() + renderAll().
  - Renders receipt, maine, area tabs (travel/unlock via engine), cart, actions (with cooldowns, auto toggles), basic tab content (shop/recruit/prestige using processCommand).
  - Handles fullBottle via simple confirm.
  - Uses viewModels + engine.getState() for all updates. Core loop functional.
- [x] Incrementally port more UI (tabs, area switching via engine, log list, prestige panel, crew/shop using engine commands).
  - Full polish: All 5 tabs complete and functional (kauppa costs/levels, porukka full crew+recruits+stats, hahmo level/XP/items, loki logs, alku full text+reset). Actions yields/cooldowns/travel-badge/sign/modals/scenes all polished.
  - Travel UI improved: only *next* area shows as 🔓 "Avaa X (cost)", others 🔒 disabled with hint; travel badge prominent; during travel: actions show "MATKALLA", disabled, scene dims.
  - Legacy code fully removed from source.
  - DESKTOP-UI-PLAN.md created.
  - All suggested follow-ups completed. UI phase done. Ready for gameplay updates.
- [ ] Port event modal and full-bottle using engine signals.
- [ ] Make sure all old behaviors (cooldown bars, auto toggles, travel badges, SVG scenes) are replicated via engine state.
- [ ] Once parity achieved in dev, remove legacy script, update SW if needed.
- [ ] Final: old index.html logic deleted; everything through modules + engine.

## Gameplay Backlog (in progress)
- [x] Review area prices and pacing after the architecture migration.
  - Adjusted: ibiza keraysMod +0.05, asema unlock 24€, koskipuisto 35€, ratina 55€ for better flow.
  - Enhanced area tabs: "⭐ RECOMMENDED" visual on the next unlockable area.
- [x] Add more meaningful beer tradeoffs.
  - Risk now scales with current drunk level (higher drunk = higher debuff + maine loss chance).
  - Added crew share flavor interaction (small helperMult boost).
  - (Chug vs Sip choice modal planned as stretch.)
- [x] Add clearer early tutorial hints.
  - Ambient ticks give occasional hints when level <=3.
- [x] Make juoksupojat more flavorful without adding micromanagement.
  - Rare crew flavor logs in ticks (stories, laughs etc.).
- [x] Add more event variety with visible player choices.
  - Added "stranger" (choice flavor logged), "copscare" events; full-bottle already choice via modal.
- Next: more if needed, balance via smoke.
  - Added GameEngine class as ready-to-use driver.
  - **Milestone reached**: Engine (with GameEngine class) can now simulate the large majority of the game, including prestige, shop, crew, events, time, save.
  - We are ready to start migrating away from index.html (e.g. new bootstrap that uses GameEngine for logic + old render, or incremental replacement of tick/render).
- [~] Move DOM rendering into focused UI modules.
  - Created `src/ui/` skeleton:
    - `format.ts`: pure formatters (euro, bottles, drunk, maine color logic, etc.).
    - `viewModels.ts`: `buildReceiptView`, `buildCartView`, `buildAreaView`.
  - These produce plain data the current or future renderer can use.
  - Lightly exercised. Full port of the big render* functions still ahead.
- [~] Keep PWA manifest and service worker working with built output.
  - Added migration note + cache bump (v3) to sw.js.
  - Vite currently processes the legacy HTML + referenced icons/manifest (hashed in dist).
  - Real update of SW precache list + registration will happen when we switch the primary entry point to the bundled app.
  - Tracked for later.
- [~] Add smoke tests or compile-time checks for migration and core economy rules.
  - Created `src/game/smoke.ts` with import-time assertions:
    - Data shape (area count, upgrade/recruit/item counts)
    - Default state invariants (version, starting values, capacity)
    - XP curve
    - Migration roundtrip for legacy money fields
  - `runSmokeChecks()` exported and called from main.ts on load.
  - Failures surface early (console + window flag). Can be expanded easily.

## Gameplay Backlog

- [ ] Review area prices and pacing after the architecture migration.
- [ ] Add more meaningful beer tradeoffs.
- [ ] Add clearer early tutorial hints.
- [ ] Make juoksupojat more flavorful without adding micromanagement.
- [ ] Add more event variety with visible player choices.

## Notes for Work

- Work **incrementally**: small, reversible changes.
- At every step: keep `npm run check` + `npm run build` green.
- Update this file, DECISIONS.md, WORKLOG.md, and `NEXT-WEEK-PLAN.md` as progress is made.
- Git commit after each meaningful increment.

See `NEXT-WEEK-PLAN.md` for the prioritized feature plan for next week (gameplay + desktop UI + other items).

