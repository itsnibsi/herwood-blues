import { defineConfig } from 'vite';

// Minimal Vite config for Herwood Blues modular rewrite.
// We are migrating incrementally from a monolithic index.html game.
//
// Goals during migration:
// - Keep the legacy index.html (root) fully functional as the reference implementation.
// - Prepare for clean built output (dist) that still works as a PWA.
// - Service worker (sw.js) and static assets (icons, manifest) are currently
//   co-located in the project root and referenced from index.html.
// - We will evolve this config and/or sw.js as modules are extracted and
//   the entry point moves into src/main.ts.
//
// Keep changes here small and documented. Update WORKLOG + TODO when modifying.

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
