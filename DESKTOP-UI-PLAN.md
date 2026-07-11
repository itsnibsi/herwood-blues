# Desktop UI Plan for Herwood Blues

## Current State
- Mobile-first design (max-width: 480px, portrait orientation, touch-friendly cards, small fonts).
- Tab-based navigation (KAUPPA, PORUKKA, HAHMO, LOKI, UUSI ALKU).
- Key elements: Receipt (top stats), Scene (SVG areas), Actions (cooldown cards), Area tabs, Cart status, Sign bubble, Modals.
- Powered by GameEngine + view models in TS.

## Goals for Desktop Version
- Maintain core gameplay and Finnish "street" aesthetic (gritty, receipt-style UI, asfaltti colors).
- Leverage larger screens for better information density without overwhelming.
- Improve usability: keyboard support, hover states, clearer layouts.
- Keep it a PWA-capable web app (no native desktop app unless later Electron).
- Responsive: Graceful degradation; base remains mobile.
- Performance: Same engine, just CSS/ layout changes.

## High-Level Layout Changes (CSS Media Queries)
Use `@media (min-width: 768px)` and `@media (min-width: 1024px)`.

### Overall Structure
- **Header/Topbar**: Keep as-is or make slightly taller. Add window controls hint if framed.
- **Main Container** (#app): Remove max-width or set higher (e.g. 960px-1200px centered). Add subtle box-shadow or border for "window" feel.
- **Two-column or Grid Layout** for desktop:
  - Left column (~55-60%): Scene + Area tabs + Cart + Sign bubble + Actions row (vertical or 2-col).
  - Right column (~40-45%): Tabs nav + Tab content (larger, scrollable panels).
  - Or full top: Receipt + Maine bar (persistent).
  - Bottom or side: Quick log or notifications.

Alternative "Desktop Dashboard":
```
+-----------------------------------------------+
| Receipt (money/beers/tupakat/drunk/lifetime)  |  Maine bar
+---------------+-------------------------------+
|               |  Tabs: KAUPPA | PORUKKA | ...  |
|   SCENE       |                               |
|   (larger SVG)|  Tab content (spacious cards) |
|   + Area tabs |  (e.g. shop grid 2-col)       |
|               |                               |
| Actions       |                               |
| (cards grid)  |  Persistent side: Crew summary|
+---------------+-------------------------------+
| Sign bubble / Quick log                       |
+-----------------------------------------------+
```

### Specific Element Polish
- **Scene Box**: Larger aspect or fixed bigger size (e.g. 640x300). Add subtle borders/shadows. SVGs scale nicely.
- **Actions**: Grid of 2-3 columns. Larger icons/text. Show exact current yield based on state (use engine pure fns). Keyboard hints (e.g. "D" for dig).
- **Area Tabs**: Horizontal scroll ok, or wrap into a mini-map/pills with better hover (show desc on hover).
- **Tabs Content**:
  - Use CSS Grid for cards (2-3 columns).
  - Larger fonts, more padding.
  - HAHMO: Side-by-side XP + items grid.
  - LOKI: Scrollable list with timestamps, filter by type (future).
- **Receipt**: Can stay compact or expand with icons.
- **Modals**: Center on screen, larger max-width (600px), backdrop blur if modern.
- **Crew/Shop cards**: Richer stats display, progress bars for levels.

## Keyboard & Interaction
- Global shortcuts:
  - `D` / `1`: Dig
  - `B` / `2`: Beg
  - `T` / `3`: Bum (tupakka)
  - `R` / `4`: Return (if available)
  - `J` / `5`: Juo olut
  - `U`: Uusi Alku (prestige confirm)
  - `Tab` or numbers 1-5: Switch tabs
  - `Esc`: Close modal
- Hover tooltips on actions/areas (use title or custom).
- Drag to reorder? (no, keep simple).
- Auto-toggle with right-click or key combo.

## Visual & Theming Enhancements
- Larger base font (16-18px).
- More breathing room (padding 16-24px).
- Subtle animations (CSS for cooldown bars, scene sway already has).
- Optional "Desktop mode" toggle or auto-detect (save preference in localStorage via engine).
- Better contrast, focus states (already has :focus-visible).
- Darker/more immersive if wanted, but keep current palette (asfaltti, kuitti, ratikka).
- SVG scenes: Add zoom/pan on desktop? Or multiple small previews.
- Add footer with version or "Hervanta Blues vX (Desktop enhanced)".

## Responsive Strategy
- Mobile (<768px): Current single-column, touch optimized, portrait.
- Tablet (768-1024px): 2-col partial.
- Desktop (>1024px): Full layout above.
- Use CSS custom properties for sizes.
- Test with dev tools; ensure no horizontal scroll.

## Future / Nice-to-Haves
- Split view: Keep scene + actions always visible, tabs as overlay or bottom drawer.
- Stats dashboard sidebar (lifetime graphs? future).
- Theming (light "day" mode?).
- Fullscreen mode button (for immersion).
- Better accessibility: ARIA labels, screen reader friendly receipts.
- If Electron later: Menu bar (File > New Game, Save, etc.), window controls.
- Multi-monitor: But keep simple single window.

## Implementation Steps (Post-UI-Polish)
1. Enhance `src/styles/main.css` (move more from inline HTML if possible) + add media queries.
2. Update `src/main.ts` render functions for desktop classes (e.g. add `desktop` body class).
3. Add keyboard listeners in init().
4. Update index.html meta or add desktop-specific meta if PWA.
5. Add preference in GameEngine state (e.g. `uiMode: 'mobile' | 'desktop'`).
6. Polish one tab at a time, test parity.
7. Update sw.js / manifest for desktop PWA install (installable as "app").

## Risks / Constraints
- Preserve exact mobile experience.
- No new gameplay in UI changes.
- Keep bundle small.
- Finnish language throughout.

This plan keeps the soul of the game while making it feel native and powerful on desktop.
