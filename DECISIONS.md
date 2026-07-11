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

