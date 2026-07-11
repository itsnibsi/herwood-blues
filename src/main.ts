import "./styles/main.css";

// During the incremental migration the legacy game still lives in root index.html.
// We import game modules here so they participate in the TypeScript/Vite build
// and we can gradually move logic into them.
import {
  DEFAULT_STATE,
  AREAS,
  UPGRADES,
  capacity,
  loadGame,
  rollBottle,
  runSmokeChecks,
  performDig,
  performAction,
  tickPassiveIncome,
  tickAmbientEvents,
  runTick,
  applyAction,
  processCommand,
  GameEngine,
} from './game';
import { buildReceiptView, buildCartView } from './ui';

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

  // Exercise new actions API (pure - does not mutate original state)
  const digResult = performDig(DEFAULT_STATE, true);
  const begResult = performAction(DEFAULT_STATE, 'beg', true);
  (window as any).__HERWOOD_ACTION_TEST = {
    digBottles: digResult.newState.pullot.count,
    begMoney: begResult.newState.money.toFixed(2),
    logsFromDig: digResult.logs,
  };

  // Exercise tick systems (pure)
  const afterPassive = tickPassiveIncome(DEFAULT_STATE);
  const afterAmbient = tickAmbientEvents(DEFAULT_STATE);
  (window as any).__HERWOOD_TICK_TEST = {
    passiveIncome: afterPassive.newState.money,
    ambientLogs: afterAmbient.logs.length,
  };

  // Exercise thin engine
  let engState = DEFAULT_STATE;
  engState = applyAction(engState, 'dig', true).newState;
  const tickRes = runTick(engState);
  engState = tickRes.newState;
  const fast = runTick(engState); // another tick
  (window as any).__HERWOOD_ENGINE_TEST = {
    afterActionAndTicksMoney: fast.newState.money,
    logsGenerated: tickRes.logs.length,
  };

  // Exercise new command processor
  let cmdState = DEFAULT_STATE;
  const digCmd = processCommand(cmdState, { type: 'dig' });
  cmdState = digCmd.newState;
  const buyAttempt = processCommand(cmdState, { type: 'buyUpgrade', id: 'karry' });
  const prestigeAttempt = processCommand(cmdState, { type: 'prestige' });
  (window as any).__HERWOOD_COMMAND_TEST = {
    digSuccess: digCmd.logs.length > 0 || cmdState.pullot.count > 0,
    buySuccess: buyAttempt.success,
    prestigeReady: prestigeAttempt.success,
  };

  // Exercise GameEngine class
  const engine = new GameEngine(DEFAULT_STATE);
  engine.applyPlayerAction('dig');
  engine.tick();
  engine.process({ type: 'buyUpgrade', id: 'karry' });
  (window as any).__HERWOOD_ENGINE_CLASS_TEST = {
    stateBottles: engine.getState().pullot.count,
    recentLogs: engine.getRecentLogs(3).length,
  };

  // Exercise UI view models (pure)
  const receipt = buildReceiptView(DEFAULT_STATE);
  const cart = buildCartView(DEFAULT_STATE);
  (window as any).__HERWOOD_UI_TEST = { receiptMoney: receipt.money, cartBottles: cart.count };

  // Run smoke checks on module load (new modular path)
  try {
    const smoke = runSmokeChecks();
    (window as any).__HERWOOD_SMOKE = smoke;
  } catch (e) {
    console.error('Herwood smoke checks failed:', e);
    (window as any).__HERWOOD_SMOKE = { ok: false, error: String(e) };
  }

}

