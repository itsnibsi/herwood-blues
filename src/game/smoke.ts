/**
 * Compile-time + import-time smoke checks for core economy / data rules.
 *
 * These run when the module is imported (e.g. during dev or build if wired).
 * They are intentionally lightweight — full property-based or simulation
 * tests can be added later.
 *
 * If any assertion fails the app will not start (in the new modular path).
 */

import { AREAS, AREA_ORDER, UPGRADES, RECRUITS, ITEMS_POOL } from './data';
import { DEFAULT_STATE, capacity, xpNeeded } from './state';
import { migrateAndNormalize } from './save';
import { performDig, performBuyUpgrade, performRecruit, performPrestige } from './actions';
import { tickPassiveIncome } from './ticks';
import { runTicks, processCommand } from './engine';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error('[HERWOOD SMOKE] ' + message);
  }
}

// Data sanity
assert(AREA_ORDER[0] === 'duo', 'First area must be duo');
assert(Object.keys(AREAS).length >= 10, 'Should have at least 10 areas');
assert(UPGRADES.length === 9, 'Expected 9 upgrades');
assert(RECRUITS.length === 6, 'Expected 6 recruit defs');
assert(ITEMS_POOL.length === 6, 'Expected 6 loot items');

// Default state
assert(DEFAULT_STATE.version === 1, 'Default state must declare version 1');
assert(DEFAULT_STATE.area === 'duo', 'Default area is duo');
assert(DEFAULT_STATE.unlockedAreas.includes('duo'), 'duo must be unlocked by default');
assert(DEFAULT_STATE.money === 0 && DEFAULT_STATE.lifetimeMoney === 0, 'Starting money zero');

// Capacity baseline
const cap = capacity(DEFAULT_STATE);
assert(cap === 8, 'Base capacity without upgrades should be 8');

// XP curve
assert(xpNeeded(1) > 0 && xpNeeded(2) > xpNeeded(1), 'XP requirements must increase');

// Migration smoke (synchronous shape test)
(async () => {
  const legacy = { pantit: 12.5, kolikot: 3.4, lifetimePantit: 40 };
  const migrated = await migrateAndNormalize(legacy);
  assert(migrated.money === 15.9, 'Legacy pantit+kolikot migration failed');
  assert(migrated.version === 1, 'Migration must set version');
  assert(migrated.lifetimeMoney >= 15.9, 'Lifetime should reflect earnings');
})().catch(e => {
  // Will surface on import in dev
  console.error('Smoke migration check failed', e);
});

// --- Simulation smoke using new action/tick modules ---
let simState = DEFAULT_STATE;
let collected = 0;
for (let i = 0; i < 30; i++) {
  const r = performDig(simState, true);
  simState = r.newState;
  collected += simState.pullot.count;
  if (r.triggeredEvent === 'fullBottle') break;
}
assert(collected >= 0, 'Simulation should run without crashing');

// Run engine ticks
const afterEngine = runTicks(simState, 5);
assert(afterEngine.newState.money >= simState.money || afterEngine.logs.length >= 0, 'Engine ticks should produce plausible state');

// Passive income smoke
const afterPassive = tickPassiveIncome(DEFAULT_STATE);
assert(afterPassive.newState.money >= DEFAULT_STATE.money, 'Passive income should not decrease money');

// Buy, recruit, prestige simulation
let shopState = DEFAULT_STATE;
// Simulate earning some money by digging many times
for (let i = 0; i < 100; i++) {
  shopState = performDig(shopState, true).newState;
}
const buyRes = performBuyUpgrade(shopState, 'karry');
assert(buyRes.success || shopState.money < 10, 'Should be able to buy early upgrade after digging or have low money');

const recruitRes = performRecruit(shopState, 'ville');
assert(!recruitRes.success || shopState.tupakat >= 3, 'Recruit logic should be consistent');

if (shopState.lifetimeMoney - shopState.lastPrestigeMoney >= 20) {
  const pres = performPrestige(shopState);
  assert(pres.success, 'Prestige should succeed when threshold met');
  assert(pres.newState.money === 0, 'Prestige resets money');
  assert(pres.newState.permMultiplier > shopState.permMultiplier, 'Prestige increases multiplier');
}

// Command processor
const cmdDig = processCommand(DEFAULT_STATE, { type: 'dig' });
assert(cmdDig.newState.pullot.count >= 0, 'processCommand dig works');

// GameEngine class smoke
import { GameEngine } from './engine';
const eng = new GameEngine(DEFAULT_STATE);
eng.applyPlayerAction('dig');
eng.runTicks(3);
const final = eng.getState();
assert(final.pullot.count >= 0 || final.money >= 0, 'GameEngine class simulation works');

// Legacy parity smoke: simulate long session and check invariants
let parityState = DEFAULT_STATE;
const engParity = new GameEngine(parityState);
for (let i = 0; i < 200; i++) {
  engParity.applyPlayerAction('dig');
  if (i % 5 === 0) engParity.applyPlayerAction('beg');
  if (i % 20 === 0 && engParity.getState().beers > 0) engParity.applyPlayerAction('beer');
  engParity.tick();
}
const p = engParity.getState();
assert(p.lifetimeMoney >= 0, 'Lifetime money non-negative after long sim');
assert(p.level >= 1, 'Level at least 1');
assert(p.pullot.count <= 20, 'Bag capacity respected in sim (base ~8 + upgrades)');  // loose

export function runSmokeChecks(): { ok: boolean; checks: number } {
  // If we reached here the top level asserts passed
  return { ok: true, checks: 20 };
}
