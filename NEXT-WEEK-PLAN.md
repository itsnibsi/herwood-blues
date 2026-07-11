# Next Week Feature & Improvement Plan
**Herwood Blues**  
**Week of 2026-07-13 to 2026-07-19**  
**Status**: Ready to start after current engine-driven UI migration

## Overview & Goals
- Shift focus from architecture migration to **content, polish, and desktop experience**.
- Deliver meaningful new gameplay depth while keeping the core "street survival" fantasy intact (Hervanta/Tampere idle parody).
- Make the game feel significantly better on desktop without breaking the excellent mobile experience.
- Maintain high quality: all changes must pass `npm run check && npm run build`, preserve exact existing game balance/behavior where not intentionally changed, and be incrementally testable.
- Target: Playable, fun, and visibly improved build by end of week. Aim for 4–6 solid, shippable increments.

**Guiding Principles**
- Engine + pure functions first (continue using `GameEngine`, `processCommand`, view models).
- No new save format changes without migration.
- Finnish language and gritty aesthetic preserved.
- Incremental: small PR-sized changes, frequent commits, update docs.
- Desktop is enhancement, not replacement (media queries + optional class).

## High-Level Priorities (Ranked)
1. **Gameplay Depth** (core fun loop improvements)
2. **Desktop UI & Experience** (make it feel native on big screens)
3. **Polish, Accessibility & Quality** (tutorial, events, balance, bugs)
4. **Other / Stretch** (PWA, stats, future-proofing)

## 1. New Gameplay Features

### 1.1 Review & Balance Area Prices / Pacing (High Priority)
- **Goal**: Make progression feel better after modular refactor.
- Tasks:
  - Audit current unlock costs, keraysMod, begMod, cop/guard pressure vs. earnings.
  - Create small balance spreadsheet or in-code constants review.
  - Adjust 3–5 values (e.g. slightly cheaper mid-game unlocks, tweak high-cop areas).
  - Add visual "recommended next area" hint in area tabs (using `nextLockedArea`).
  - Add smoke test assertions for economy invariants (e.g. time-to-unlock estimates).
- Acceptance: Early game feels less grindy, late game still challenging. No regression in existing saves.
- Owner: Gameplay logic in `src/game/data.ts` + `src/main.ts` area rendering.

### 1.2 More Meaningful Beer Tradeoffs
- **Goal**: Drinking beer should feel like a real decision.
- Tasks:
  - Expand beer effects (current: +drunk, +buff, empty bottle).
  - Add downsides: higher drunk = increased cop chance or reduced beg success.
  - New interactions: "Share beer" with crew (temporary helperMult boost but consume beer).
  - "Chug vs. Sip" choice on drink action or via modal for bigger buffs/risks.
  - Update tooltips and log messages.
- Acceptance: Player has at least two distinct reasons to drink or save beer. Visible in UI.

### 1.3 Clearer Early Tutorial Hints (Non-Intrusive)
- **Goal**: Reduce confusion for first-time players without hand-holding.
- Tasks:
  - Expand current early-game hint system (level ≤ 3).
  - Add contextual tooltips on first use of key actions (e.g. first time bag is full).
  - "Sign" updates or one-time log entries for core loops (collect → return, recruit crew).
  - Optional "Tutorial" toggle in HAHMO tab (stores in state).
- Acceptance: New players understand core loop in < 5 minutes. No permanent UI clutter.

### 1.4 Make Juoksupojat More Flavorful (Zero Micromanagement)
- **Goal**: Crew should feel alive and thematic.
- Tasks:
  - Expand rare crew flavor events (already partially added).
  - Unique passive bonuses or flavor text per recruit (e.g. "Kalja-Pekka" occasionally brings extra beer).
  - Crew "stories" that appear in LOKI over time (based on total earnings or days survived).
  - Visual: small icons or name colors in PORUKKA tab.
- Acceptance: Hiring crew feels rewarding narratively, not just numerically. No new player decisions.

### 1.5 More Event Variety with Visible Player Choices
- **Goal**: World feels reactive and player has agency.
- Tasks:
  - Add 4–6 new ambient/random events (building on "stranger", "copscare").
  - At least 2–3 events with real choices using the existing modal system (e.g. "Help rival" vs "Report them", "Buy info from stranger").
  - Tie choices to lasting effects (maine, helperMult, temporary buffs/debuffs, new items).
  - Track "event memory" lightly (e.g. certain choices unlock future events).
  - Better log messages that mention the choice made.
- Acceptance: At least one choice event per ~10–15 minutes of play. Choices have clear short- and long-term impact.

### 1.6 Additional Gameplay Stretch Ideas (Pick 1–2)
- Simple day/night or weather cycle affecting yields/cop chance.
- New "special" areas or temporary events (e.g. market day in Keskustori).
- Basic trading (sell beer/tupakka for money at certain areas).
- "Wanted" level that escalates with low maine + high activity.

## 2. Desktop UI Improvements

See also: existing `DESKTOP-UI-PLAN.md` (use as base, expand here).

### 2.1 Layout & Responsiveness
- Implement two-column (or grid) desktop layout:
  - Left: Persistent scene + area tabs + cart + sign.
  - Right or bottom: Tab content (larger cards, 2–3 column grids).
  - Top bar remains compact receipt + maine.
- Add `desktop` body class when `min-width >= 900px` (controlled from `src/main.ts`).
- Move critical styles from inline `<style>` in `index.html` to `src/styles/main.css` where practical.
- Ensure scene SVGs look crisp and larger on big screens (preserve aspect).

### 2.2 Interaction & Keyboard
- Full keyboard support (already partially wired):
  - Action keys: `D` dig, `B` beg, `T` tupakka, `J` juo, `R` return.
  - Tab keys: `1–5` or `Q W E R T`.
  - `U` for Uusi Alku (with confirm).
  - `Esc` closes modals.
  - Arrow keys for area navigation (future).
- Hover tooltips on actions, areas, crew, items (use `title` + custom CSS or small div).
- Right-click or long-press on action = toggle auto (if owned).
- Focus management and visible focus states.

### 2.3 Visual & Information Density
- Larger fonts, more generous padding/spacing on desktop.
- Richer cards: progress bars for upgrades/levels, icons where missing.
- Persistent side panel option (e.g. crew summary always visible on right when PORUKKA not selected).
- Better log (LOKI): timestamps, color by type (event vs income vs crew), filter chips.
- Scene enhancements: subtle parallax or larger interactive elements on hover (desktop only).
- Optional "compact" vs "spacious" toggle stored in GameEngine state.

### 2.4 Polish & Accessibility
- Proper ARIA labels for tabs, actions, modals.
- High-contrast mode respect (prefers-contrast).
- Save indicator (subtle "Saved just now" text that fades).
- Toast notifications for important events (replaces some console.logs).

### 2.5 Implementation Order (Recommended)
1. CSS media queries + desktop class + basic grid (Mon).
2. Keyboard support + hover tooltips (Mon-Tue).
3. Move styles + richer card layouts (Tue-Wed).
4. Side panel / persistent info + log polish (Wed).
5. Testing across breakpoints + accessibility pass (Thu).

## 3. Other Features & Polish

### 3.1 Migration & Technical Completeness
- Finish any remaining parity items from TODO (full event modal integration, exact cooldown bar visuals, perfect SVG scene parity).
- Improve `GameEngine` public API (cleaner `getRecentLogs`, `onStateChange` callback for future UI reactivity).
- Better error handling / recovery in save/load.
- Expand smoke tests (more economy invariants, long-session parity checks).

### 3.2 PWA & Distribution
- Update service worker to better handle the new modular assets.
- Improve install prompt and offline messaging.
- Add simple "Share current run" (copy summary text).

### 3.3 Quality of Life
- Statistics / lifetime screen (expand HAHMO or new tab later).
- Multiple save slots (lightweight).
- Export / import save as JSON (with version).
- "Speed up" or fast-forward button for long idle periods (with limits).
- Sound toggle + very basic Web Audio (footsteps, bottle clink) — optional.

### 3.4 Documentation & Process
- Update `README.md` (if missing) with current architecture.
- Keep `WORKLOG.md` and this plan updated daily.
- Add inline JSDoc / comments on new gameplay systems.

## Suggested Week Schedule (Flexible)
- **Monday**: Gameplay balance review + beer/tradeoff work + tutorial hints.
- **Tuesday**: Event variety + juoksupojat flavor + area pacing tweaks.
- **Wednesday**: Desktop layout + CSS + keyboard foundation.
- **Thursday**: Desktop polish (tooltips, side panels, log) + accessibility.
- **Friday**: Cross-feature testing, smoke test expansion, remaining polish, desktop/mobile parity.
- **Weekend (optional)**: Stretch goals or bug fixing.

**Daily habits**:
- `npm run check && npm run build` before every commit.
- Update this plan + WORKLOG.md.
- Small, reviewable changes.
- Playtest the current build yourself (or have someone else).

## Risks & Mitigations
- Scope creep → Strict prioritization; cut to core 1.1–1.5 + desktop basics if needed.
- Breaking existing saves/behavior → Heavy use of smoke tests + manual verification notes.
- Desktop looking "tacked on" → Follow DESKTOP-UI-PLAN.md aesthetics; test on real hardware.
- Time on polish vs new features → Alternate days (gameplay morning, UI afternoon).

## Success Criteria (End of Week)
- At least 3 new meaningful gameplay systems live and fun.
- Desktop layout feels native and is the preferred way to play on big screens.
- No major regressions in mobile or existing saves.
- Clean, documented, buildable codebase.
- Team (you + me) has clear next steps documented.

---

**Let's keep the same high-quality, incremental style we've used so far.**  
This plan is a living document — we can reprioritize mid-week based on what feels best.

Ready when you are. What's the first ticket we tackle Monday?