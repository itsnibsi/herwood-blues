import { defineConfig } from 'vite';

// Minimal Vite config for Herwood Blues (modular TS + GameEngine).
// The app has been migrated from monolithic index.html to engine-driven src/.
//
// - index.html is now a thin shell (DOM + styles).
// - All logic via GameEngine in src/main.ts.
// - Prepares for clean PWA builds.
//
// Future: add PWA plugin, optimize assets if needed.
// Update WORKLOG + TODO for changes.

export default defineConfig({
  // Default behavior is sufficient for now:
  // - index.html in project root is the app entry (Vite convention).
  // - TypeScript is handled via esbuild + tsc --noEmit in the build script.
  // - Assets referenced in HTML (icons, manifest) are processed/copied.
  //
  // Future candidates (added only when needed):
  // - plugins: [ /* vitePWA or manual */ ]
  // - build: { rollupOptions: { ... } }
  // - server: { ... }
  // - publicDir: 'public' (if we move static files)
});
