/**
 * Game state defaults + pure selectors and calculation helpers.
 *
 * Extracted from the original monolithic code.
 * New code should prefer functions that take (state) as argument.
 * Legacy code (in index.html) continues to use its own copies for now.
 */

import type { GameState, ActionKey } from './types';
import { UPGRADES, getArea, ITEMS_POOL, AREA_ORDER } from './data';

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
  cooldownTotal: { dig: 2500, beg: 3000, bum: 4000, ret: 1200, beer: 1800 },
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

export function xpNeeded(lvl: number): number {
  return Math.round(20 * Math.pow(1.35, lvl - 1));
}

export function charMult(state: GameState): number {
  return 1 + (state.level - 1) * 0.01;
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
