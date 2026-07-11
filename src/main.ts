import "./styles/main.css";

// During the incremental migration the legacy game still lives in root index.html.
// We import game modules here so they participate in the TypeScript/Vite build
// and we can gradually move logic into them.
import { AREAS, UPGRADES, DEFAULT_STATE, capacity, loadGame, rollBottle, runSmokeChecks } from './game';

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app root");
}

// Temporary: show that modules are loaded (will be replaced by real UI bootstrap later)
app.textContent = "Herwood Blues (modules loaded)";

// Example of using extracted data at runtime (harmless for now)
if (typeof window !== 'undefined') {
  (window as any).__HERWOOD_DATA = {
    areas: Object.keys(AREAS).length,
    upgrades: UPGRADES.length,
    defaultCapacity: capacity(DEFAULT_STATE)
  };

  // Exercise save module (async, fire-and-forget for now)
  loadGame().then(s => {
    (window as any).__HERWOOD_LOADED_VERSION = s.version;
  }).catch(() => {});

  // Exercise mechanics (example)
  const exampleBottle = rollBottle(DEFAULT_STATE);
  (window as any).__HERWOOD_EXAMPLE_BOTTLE = exampleBottle;

  // Run smoke checks on module load (new modular path)
  try {
    const smoke = runSmokeChecks();
    (window as any).__HERWOOD_SMOKE = smoke;
  } catch (e) {
    console.error('Herwood smoke checks failed:', e);
    (window as any).__HERWOOD_SMOKE = { ok: false, error: String(e) };
  }

}

