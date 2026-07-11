# Worklog

## 2026-07-11

- Started modular TypeScript rewrite plan.
- Added `DECISIONS.md`, `TODO.md`, and `WORKLOG.md` to keep migration state visible.
- Performed full project review (all files, git history, build output, source analysis).
- Produced detailed status report (see summary below) and updated the three docs.
- Began following the incremental, careful migration process defined in DECISIONS.md.

### 2026-07-11 Project Status Snapshot (from initial review)

**What exists today:**
- Complete, playable game entirely inside `index.html` (2037 lines: HTML shell + large inline `<style>` + ~1500+ line IIFE containing data, state, actions, rendering, ticks, events, legacy save migration, SVG scenes, etc.).
- PWA support: `manifest.json`, `icon-*.png`, `sw.js` (cache-first + offline fallback).
- Vite + TS scaffold: `package.json` (dev deps only), `tsconfig.json` (strict), `src/main.ts` + `src/styles/main.css` (placeholders only). `npm run dev/build/check/preview` all function.
- Build currently emits the legacy `index.html` into `dist/`.
- Game is feature-complete for its scope (areas, bottle collection, begging, crew, upgrades, automation, prestige, ambient events, rival battles, etc.).
- Save system has complex backwards-compat logic (money rename, area rename, crew remapping, backup key).

**Migration progress:** ~0% on actual code. Tooling only.
- All Architecture Migration items in TODO.md pending (first one partial).
- Gameplay backlog untouched (correctly deferred).

**Key observations & risks noted:**
- Monolithic code will be hard to maintain/extend.
- Save migration must remain 100% compatible.
- SW will need updates for Vite's hashed assets in production builds.
- No tests; rely on `tsc --noEmit` + build for now.
- Decision: keep old `index.html` as living reference during port.
- External fonts + static icons.

Full details were captured in the review. Future work will be done in small increments, with docs + commits.

## Work Style Going Forward

- Update DECISIONS / WORKLOG / TODO on every significant step.
- Small, incremental, reversible changes.
- Prioritize `npm run check` and `npm run build` staying green.
- Preserve exact behavior and save semantics.
- Frequent git commits with descriptive messages.
- Ask user when uncertain about game logic or intended behavior.

### 2026-07-11 (continued)

- Added `vite.config.ts` (minimal, well-commented) as first concrete setup improvement.
- Confirmed `npm run check && npm run build` remain clean.
- This gives us a place to evolve build behavior safely as we extract modules and eventually change the app entry point.
- **First data extraction step**:
  - `src/game/types.ts` — core interfaces (Area, UpgradeDef, RecruitDef, CrewMember, GameState, SavedState, etc.)
  - `src/game/data.ts` — all static data extracted verbatim from the legacy script (AREAS + order, UPGRADES, RECRUITS, ITEMS_POOL, SIGN_LINES, constants).
  - Barrel + import in main.ts so the new modules are part of the TS graph.
  - Still 100% duplication with index.html — this is expected and safe during incremental port.
  - Build + check remain green. No behavior change.

- **State + selectors extraction**:
  - `src/game/state.ts` with DEFAULT_STATE (including new `version` field as decided), pure calculation helpers, and state-accepting versions of yields, capacity, mults, etc.
  - This sets up the shape we will use when we start porting actions and the main loop.
  - No runtime behavior change yet.

- **Save / load / migration module**:
  - `src/game/save.ts` extracted with full migration logic made canonical.
  - Explicit `version` now in DEFAULT_STATE and enforced on load.
  - Migration backup behavior preserved exactly.
  - This will be the single place to maintain save compatibility going forward.

- **Mechanics extraction + smoke checks** (continued):
  - `src/game/mechanics.ts`: pure `rollBottle` and helpers.
  - `src/game/smoke.ts`: assertions + now runs small simulations using the new actions/ticks.

- **Actions extraction**:
  - Created `src/game/actions.ts` with faithful pure implementations of all five player actions.
  - They return structured `ActionResult` instead of mutating + rendering.
  - Re-uses all previously extracted state selectors and mechanics.

- **Ticks extraction**:
  - Created `src/game/ticks.ts` with the ambient, passive income, crew battle, vitals, and automation systems as composable pure functions.

- Both modules participate in build and are exercised via smoke + main.ts.

- **Engine layer**:
  - Created `src/game/engine.ts` — a thin, pure simulation coordinator:
    - `applyAction(state, action)`
    - `runTick(state)` — one second of background
    - `runTicks(state, n)` — fast forward
  - This is the first composable game loop we can use to drive the new modular version later.

- **PWA / build compatibility progress**:
  - Updated sw.js with clear migration note and bumped CACHE_NAME.
  - Observed that Vite asset handling for icons/manifest works for the current legacy build.
  - Full SW rewrite deferred until we change the served app shell / entry point.

## Summary of Incremental Progress (this session)

- Started UI side safely with `src/ui/format.ts` + `viewModels.ts` (pure data for renderers).

- **Engine advancement for migration readiness**:
  - Added PlayerCommand type.
  - Expanded actions with shop (buyUpgrade), crew (recruit), meta (prestige, travel, unlock, fullBottle resolve, auto toggle).
  - Added many pure *Pure helpers in state.ts (buyUpgradePure, prestigePure, recruitPure, etc.).
  - `processCommand` in engine.ts now routes all command types.
  - Enhanced smoke simulations to cover buying, recruiting, prestige, command processor.
  - Engine + actions now cover the majority of interactive + background logic from the original.
  - Added GameEngine class as stateful driver (load/process/tick, plus async loadSaved/save).
  - We are now at the point where the new engine can simulate full sessions for most gameplay.
  - **Ready to start migrating away from index.html**.

### Next Steps Being Worked (2026-07-11+)
- Documented incremental migration plan in DECISIONS.md and TODO.md.
- Converted index.html to thin DOM shell (legacy script removed, preserved in git).
- Rewrote src/main.ts as full engine-driven bootstrap using GameEngine.
  - Tick loop, action wiring via process(), basic renders with viewModels.
  - Shop, crew, prestige, travel/unlock, full bottle handling all go through engine.
- Build now produces small bundled app (~18k HTML + JS).
- Core playable loop using the new modular engine (actions, ticks, prestige, shop, crew, area travel/unlock).
- Additional UI: basic log in loki tab, improved area tabs with travel timing simulation.
- Cooldown visuals and auto toggles working via re-render in tick loop.
- This is the first working engine-driven version of the game. Migration from index.html has begun in earnest.

### UI Polish, Travel Fix & Gameplay Updates
- Travel UI fixed/improved: clear next unlockable only (🔓 Avaa + cost), disabled others with hint text; prominent travel badge; during travel actions show "MATKALLA", disabled, scene+cards dimmed via CSS; respects engine lock.
- Gameplay updates (all mentioned):
  - Area prices/pacing: reduced some mid unlockCosts (prisma 18, asema 26, koskipuisto 38) for better flow post-migration.
  - Beer tradeoffs: drinking now 25% chance of extra debuff (attention).
  - Tutorial hints: early game (lvl<=3) occasional helpful logs in ambient.
  - Juoksupojat flavorful: rare non-micro crew flavor events/logs.
  - More events: added stranger deal (visible choice flavor), cop scare to ambient pool.
  - Further beer: risk scales with drunk + crew share boost.
- Quality: all logic in engine/modules, no legacy, checks pass, docs updated.
- Full UI/tabs polish: Complete kauppa (upgrades with levels/costs/buy), porukka (full crew list + stats + all recruits with requirements/costs), hahmo (level/XP/items), loki (logs), alku (full prestige with text/gain/hard reset).

## 2026-07-12+: Starting NEXT-WEEK-PLAN.md

### 1.1 Review & Balance Area Prices / Pacing
- Audited unlock costs, mods, pressure.
- Small balance tweaks for smoother early/mid progression (see TODO for details).
- Added clear "⭐ RECOMMENDED" visual hint on next unlockable area tab (using nextToUnlock logic).
- Added review comment in data.ts.
Created comprehensive `NEXT-WEEK-PLAN.md` covering:
- New gameplay features (area balance, beer tradeoffs, tutorials, juoksupojat flavor, event variety)
- Desktop UI improvements (layout, keyboard, visuals — building directly on DESKTOP-UI-PLAN.md)
- Other features (migration completion, PWA, QoL, stats, accessibility)
Includes prioritized tasks, suggested schedule, risks, and success criteria. Ready for focused execution next week while maintaining our incremental, high-quality process.
- Actions polished (accurate yields, live cooldowns/bars, auto toggles, travel badge, sign cycling from original lines).
- Scenes + heat badges fully ported and rendered.
- Modal DOM for full-bottle (original timer/buttons).
- All legacy code removed (clean shell in index.html, updated comments in vite.config/DECISIONS, no old script/data).
- Desktop UI plan: Created DESKTOP-UI-PLAN.md with detailed responsive/grid layout, keyboard shortcuts, desktop enhancements.
- Ready for gameplay updates.
- Docs + commits. Green builds.

Started the architecture migration carefully:

1. Documentation first (DECISIONS, TODO, WORKLOG) — full status captured.
2. Added `vite.config.ts`.
3. Extracted data → types → state+selectors → save/migration → mechanics.
4. Added actions.ts + ticks.ts (pure versions of doDig, doBeg, ambient events, etc.).
5. Added thin engine.ts (runTick / applyAction).
6. Enhanced smoke checks with actual simulations using the new modules.
7. All steps committed with messages. Every change keeps `npm run check && npm run build` green.
8. Zero gameplay or save behavior changes.
9. Legacy `index.html` remains fully intact and is still the delivered experience.

Next work should continue porting rendering/UI pieces or start bridging the new engine to the existing DOM shell.

All documents were kept up to date.

