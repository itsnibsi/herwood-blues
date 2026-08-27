/**
 * Game state defaults + pure selectors and calculation helpers.
 *
 * Extracted from the original monolithic code.
 * New code should prefer functions that take (state) as argument.
 * Legacy code (in index.html) continues to use its own copies for now.
 *
 * REBALANCE PASS (see CHANGES.md):
 * - Prestige threshold raised from 20 to 300 lifetime earnings-since-last-
 *   prestige, and the multiplier gain curve reworked to a sqrt curve so
 *   longer runs are meaningfully more rewarding than spamming prestige.
 * - XP curve steepened slightly (growth 1.35 -> 1.5, base 20 -> 25) and
 *   per-level bonus softened slightly (0.01 -> 0.008) so leveling stays
 *   relevant for longer instead of maxing out the multiplier early.
 * - Default cooldowns lengthened slightly across the board so early-game
 *   clicking isn't the single dominant strategy and automation upgrades
 *   (now pricier, see data.ts) feel like a real payoff.
 */

import type { GameState, ActionKey } from './types';
import { UPGRADES, getArea, ITEMS_POOL, AREA_ORDER, AREAS, RECRUITS } from './data';

// --------------------------- Default State ---------------------------

export const DEFAULT_STATE: GameState = {
  version: 1, // explicit version per DECISIONS.md
  money: 0,
  tupakat: 0,
  beers: 0,
  drunkenness: 0,
  maine: 50,
  lifetimeMoney: 0,
  lastPrestigeMoney: 0,
  area: "duo",
  pullot: { count: 0, value: 0 },
  unlockedAreas: ["duo"],
  upgrades: { karry: 0, kyltti: 0, pipo: 0, silma: 0, crewslot: 0 },
  autoOwned: { dig: false, beg: false, bum: false, return: false },
  autoOn: { dig: false, beg: false, bum: false, return: false },
  crew: [],
  items: [],
  xp: 0,
  level: 1,
  helperMult: 1,
  permMultiplier: 1,
  uusiAlkuCount: 0,
  cooldownEnd: { dig: 0, beg: 0, bum: 0, ret: 0, beer: 0 },
  // REBALANCE: was { dig: 2500, beg: 3000, bum: 4000, ret: 1200, beer: 1800 }
  cooldownTotal: { dig: 3200, beg: 3800, bum: 4800, ret: 1500, beer: 2200 },
  debuffUntil: 0,
  duoHeatUntil: 0,
  buffUntil: 0,
  travelUntil: 0,
  lastBattleAt: 0,
  log: []
};

// Deep clone helper (used for resets / initial load)
export function cloneState(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

// Create a fresh default state (used by new code paths)
export function createDefaultState(): GameState {
  return cloneState(DEFAULT_STATE);
}

// --------------------------- Pure Utils ---------------------------

export function euro(n: number): string {
  return n.toFixed(2).replace(".", ",") + " €";
}

export function now(): number {
  return Date.now();
}

export function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// --------------------------- State-dependent calculations (pure) ---------------------------

export function getCurrentArea(state: GameState) {
  return getArea(state.area);
}

export function upgLevel(state: GameState, id: string): number {
  return state.upgrades[id] || 0;
}

export function upgDef(id: string) {
  return UPGRADES.find(u => u.id === id);
}

export function upgCost(id: string, state: GameState): number {
  const u = upgDef(id);
  if (!u) return 0;
  const lvl = upgLevel(state, id);
  return Math.round(u.base * Math.pow(u.growth, lvl) * 100) / 100;
}

export function totalCash(state: GameState): number {
  return state.money;
}

export function itemsBonus(state: GameState, kind: string): number {
  return state.items.reduce((s, id) => {
    const it = ITEMS_POOL.find(x => x.id === id);
    return (it && it.kind === kind) ? s + it.amount : s;
  }, 0);
}

// REBALANCE: base 20 -> 25, growth 1.35 -> 1.5 (steeper curve, levels stay
// meaningful for longer instead of flying past quickly).
export function xpNeeded(lvl: number): number {
  return Math.round(25 * Math.pow(1.5, lvl - 1));
}

// REBALANCE: per-level multiplier softened slightly (0.01 -> 0.008) to
// match the steeper XP curve — total power growth over a run stays
// reasonable instead of compounding too fast alongside other bonuses.
export function charMult(state: GameState): number {
  return 1 + (state.level - 1) * 0.008;
}

export function capacity(state: GameState): number {
  const def = upgDef("karry");
  return 8 + upgLevel(state, "karry") * (def ? def.per : 0);
}

export function digYieldMult(state: GameState): number {
  return (1 + itemsBonus(state, "dig")) * charMult(state);
}

export function begYieldMult(state: GameState): number {
  const kyltti = upgDef("kyltti");
  return (1 + upgLevel(state, "kyltti") * (kyltti ? kyltti.per : 0)) *
         (1 + itemsBonus(state, "beg")) * charMult(state);
}

export function cooldownMult(state: GameState): number {
  const pipo = upgDef("pipo");
  const per = pipo ? pipo.per : 0.06;
  const base = Math.pow(1 - per, upgLevel(state, "pipo"));
  return base * (1 - itemsBonus(state, "cooldown"));
}

export function bigFindBonus(state: GameState): number {
  const silma = upgDef("silma");
  return upgLevel(state, "silma") * (silma ? silma.per : 0) + itemsBonus(state, "bigfind");
}

export function helperItemMult(state: GameState): number {
  const crewslot = upgDef("crewslot");
  return 1 + itemsBonus(state, "crew") + (upgLevel(state, "crewslot") * (crewslot ? crewslot.per : 0));
}

export function isAreaUnlocked(state: GameState, key: string): boolean {
  return state.unlockedAreas.includes(key);
}

export function nextLockedArea(state: GameState): string | undefined {
  return AREA_ORDER.find(key => !isAreaUnlocked(state, key));
}

// Status flags (pure)
export function duoHeatActive(state: GameState): boolean {
  const a = getCurrentArea(state);
  return !!(a.guardLines && state.duoHeatUntil > now());
}

export function buffActive(state: GameState): boolean {
  return state.buffUntil > now();
}

export function actionsLocked(state: GameState): boolean {
  return state.travelUntil > now();
}

export function policeActive(state: GameState): boolean {
  return state.debuffUntil > now();
}

// --------------------------- XP (pure + side-effect free except the log side effect is caller concern) ---------------------------

export function computeXpGain(state: GameState, n: number): { newState: GameState; leveled: boolean; newLevel?: number } {
  // Return a new state + info so caller can decide to addLog
  const s = cloneState(state);
  s.xp += n;
  let leveled = false;
  let newLevel: number | undefined;

  while (s.xp >= xpNeeded(s.level)) {
    s.xp -= xpNeeded(s.level);
    s.level += 1;
    leveled = true;
  }

  if (leveled) {
    newLevel = s.level;
  }

  return { newState: s, leveled, newLevel };
}

// --------------------------- Money helpers (pure versions) ---------------------------

export function earnMoneyPure(state: GameState, amount: number): GameState {
  const s = cloneState(state);
  s.money += amount;
  s.lifetimeMoney += amount;
  return s;
}

export function spendCashPure(state: GameState, amount: number): GameState {
  const s = cloneState(state);
  s.money = Math.max(0, s.money - amount);
  return s;
}

// --------------------------- Cooldown helpers ---------------------------

export function getCooldownRemaining(state: GameState, key: ActionKey | 'ret'): number {
  const end = state.cooldownEnd[key as keyof typeof state.cooldownEnd] ?? 0;
  return Math.max(0, end - now());
}

// --------------------------- Upgrade / Shop pure helpers ---------------------------

export function getUpgradeCost(id: string, state: GameState): number {
  const u = upgDef(id);
  if (!u) return Infinity;
  const lvl = upgLevel(state, id);
  if (lvl >= u.maxLvl) return Infinity;
  return Math.round(u.base * Math.pow(u.growth, lvl) * 100) / 100;
}

export function canBuyUpgrade(id: string, state: GameState): boolean {
  const cost = getUpgradeCost(id, state);
  return totalCash(state) >= cost && isFinite(cost);
}

export function buyUpgradePure(state: GameState, id: string): GameState {
  if (!canBuyUpgrade(id, state)) return state;
  const cost = getUpgradeCost(id, state);
  let s = spendCashPure(state, cost);
  const lvl = upgLevel(s, id);
  s.upgrades = { ...s.upgrades, [id]: lvl + 1 };

  const u = upgDef(id);
  if (u && u.stat.startsWith('auto_')) {
    const key = u.stat.replace('auto_', '');
    s.autoOwned = { ...s.autoOwned, [key]: true };
  }
  return s;
}

// --------------------------- Recruit pure helper ---------------------------

export function canRecruit(id: string, state: GameState): { ok: boolean; reason?: string } {
  const r = RECRUITS.find(x => x.id === id);  // need import
  if (!r) return { ok: false, reason: 'unknown' };
  if (state.crew.some(c => c.id === id)) return { ok: false, reason: 'already hired' };
  if (r.requireCrew && state.crew.length < r.requireCrew) return { ok: false, reason: 'need more crew' };
  if (r.requireAreaUnlocked && !isAreaUnlocked(state, r.requireAreaUnlocked)) return { ok: false, reason: 'area locked' };
  if (state.tupakat < r.costTupakat) return { ok: false, reason: 'not enough tupakat' };
  if (totalCash(state) < r.costCash) return { ok: false, reason: 'not enough money' };
  if ((r.costBeers || 0) > state.beers) return { ok: false, reason: 'not enough beers' };
  return { ok: true };
}

export function recruitPure(state: GameState, id: string): GameState {
  const check = canRecruit(id, state);
  if (!check.ok) return state;

  const r = RECRUITS.find(x => x.id === id)!;
  let s = cloneState(state);
  s.tupakat -= r.costTupakat;
  s.beers -= (r.costBeers || 0);
  s = spendCashPure(s, r.costCash);
  s.crew = [...s.crew, {
    id: r.id,
    name: r.name,
    bottles: r.bottles,
    coins: r.coins,
    smokes: r.smokes,
    beers: r.beers || 0
  }];
  return s;
}

// --------------------------- Prestige pure ---------------------------

// REBALANCE: threshold raised 20 -> 300. This is the single biggest lever
// for "the game ends too fast" — at 20 the player could prestige within
// a couple minutes of clicking, which reset everything before any of the
// shop/crew/area systems had a chance to matter.
export function canPrestige(state: GameState): boolean {
  const newSince = state.lifetimeMoney - state.lastPrestigeMoney;
  return newSince >= 300;
}

export function prestigePure(state: GameState): GameState {
  if (!canPrestige(state)) return state;
  const newSince = state.lifetimeMoney - state.lastPrestigeMoney;
  // REBALANCE: sqrt curve instead of flat floor(x/50)*0.1. This rewards
  // longer runs more than proportionally, so "prestige the instant it's
  // available" is no longer the optimal strategy — letting money and
  // crew income compound for longer produces a visibly bigger multiplier
  // gain, without making early small prestiges worthless (floor is 0.1).
  const gain = Math.max(0.1, Math.round(Math.sqrt(newSince / 300) * 10) / 10);

  const s = cloneState(state);
  s.permMultiplier = Math.round((s.permMultiplier + gain) * 10) / 10;
  s.lastPrestigeMoney = s.lifetimeMoney;
  s.uusiAlkuCount += 1;

  // Reset as per original
  s.money = 0;
  s.tupakat = 0;
  s.beers = 0;
  s.drunkenness = 0;
  s.pullot = { count: 0, value: 0 };
  s.crew = [];
  s.upgrades = { karry: 0, kyltti: 0, pipo: 0, silma: 0, crewslot: 0 };
  s.autoOwned = { dig: false, beg: false, bum: false, return: false };
  s.autoOn = { dig: false, beg: false, bum: false, return: false };
  s.helperMult = 1;
  s.maine = Math.round((s.maine + 50) / 2);
  s.cooldownEnd = { dig: 0, beg: 0, bum: 0, ret: 0, beer: 0 };
  s.debuffUntil = 0;
  s.duoHeatUntil = 0;
  s.buffUntil = 0;

  return s;
}

// --------------------------- Area / Travel ---------------------------

export function canTravel(state: GameState, key: string): boolean {
  if (key === state.area) return false;
  if (state.travelUntil > now()) return false;
  return isAreaUnlocked(state, key);
}

export function travelPure(state: GameState, key: string): GameState {
  if (!canTravel(state, key)) return state;
  const s = cloneState(state);
  const dur = 2600;
  s.travelUntil = now() + dur;
  s.travelTarget = key;
  return s;
}

export function completeTravel(state: GameState, key?: string): GameState {
  const target = key || state.travelTarget;
  if (!target || !isAreaUnlocked(state, target)) return state;
  const s = cloneState(state);
  s.area = target;
  s.travelUntil = 0;
  s.travelTarget = undefined;
  return s;
}

export function canUnlockArea(state: GameState, key: string): boolean {
  if (!AREAS[key]) return false;
  if (isAreaUnlocked(state, key)) return false;
  const next = nextLockedArea(state);
  if (key !== next) return false;
  const cost = AREAS[key].unlockCost;
  return totalCash(state) >= cost;
}

export function unlockAreaPure(state: GameState, key: string): GameState {
  if (!canUnlockArea(state, key)) return state;
  const cost = AREAS[key].unlockCost;
  let s = spendCashPure(state, cost);
  s.unlockedAreas = [...s.unlockedAreas, key];
  return s;
}
