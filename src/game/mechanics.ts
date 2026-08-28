/**
 * Pure game mechanics (no DOM, no global mutation, no rendering).
 * These can be unit-tested in the future and are safe to call from the new engine.
 *
 * Values and probabilities taken verbatim from the legacy implementation
 * where not explicitly rebalanced/extended below.
 *
 * FUN PASS additions (see CHANGES.md):
 * - rollLootItem: rarity-weighted loot roll (used by ticks.ts ambient
 *   'loot' event instead of a flat pick over ITEMS_POOL).
 * - checkAchievements: central place that inspects state after an action
 *   and returns any newly-unlocked achievement ids + updated state with
 *   rewards applied.
 */

import type { GameState, ItemRarity } from './types';
import { bigFindBonus, getCurrentArea, clamp, grantAchievement, hasAchievement } from './state';
import { ITEMS_POOL, ACHIEVEMENTS } from './data';

export interface BottleResult {
  value: number;
  label: string;
}

export function rollBottle(state: GameState): BottleResult {
  const bigBonus = bigFindBonus(state);
  const r = Math.random();

  if (r < 0.07 + bigBonus) return { value: 0.40, label: "iso muovipullo" };
  if (r < 0.18 + bigBonus) return { value: 0.20, label: "lasi-/erikoispullo" };
  if (r < 0.55 + bigBonus) return { value: 0.15, label: "0,33 l tölkki" };
  return { value: 0.10, label: "pieni pullo" };
}

export function computeDigValueWithMult(
  state: GameState,
  yieldMult: number,
  baseBottleValue: number
): number {
  const area = getCurrentArea(state);
  const heat = duoHeatActiveForCalc(state) ? 0.65 : 1;
  const police = policeActiveForCalc(state) ? 0.55 : 1;
  const drunk =
    1 +
    Math.min(state.drunkenness, 60) * 0.004 -
    Math.max(0, state.drunkenness - 70) * 0.01;
  const buff = buffActiveForCalc(state) ? 1.5 : 1;

  const mult = yieldMult * area.keraysMod * heat * buff * state.permMultiplier;
  return Math.max(0.01, baseBottleValue * mult * police * drunk);
}

// Small internal duplicates of status for pure calc (avoid importing full state flags if possible)
function duoHeatActiveForCalc(state: GameState): boolean {
  const a = getCurrentArea(state);
  return !!(a.guardLines && state.duoHeatUntil > Date.now());
}
function buffActiveForCalc(state: GameState): boolean {
  return state.buffUntil > Date.now();
}
function policeActiveForCalc(state: GameState): boolean {
  return state.debuffUntil > Date.now();
}

/**
 * Simple full-bottle event choice result applicator (pure).
 */
export function applyFullBottleChoice(
  state: GameState,
  choice: 'drink' | 'keep'
): GameState {
  const s = JSON.parse(JSON.stringify(state)) as GameState;

  if (choice === 'drink') {
    s.drunkenness = clamp(s.drunkenness + 12, 0, 100);
    s.buffUntil = Date.now() + 30000;
    s.maine = clamp(s.maine - 1, 0, 100);
    if (s.pullot.count < /* capacity would be passed in real usage */ 999) {
      s.pullot.count += 1;
      s.pullot.value += 0.15;
    }
  } else {
    s.beers += 1;
  }
  return s;
}

// --------------------------- FUN PASS: Rarity-weighted loot ---------------------------

const RARITY_WEIGHTS: Record<ItemRarity, number> = {
  common: 100,
  uncommon: 45,
  rare: 15,
  legendary: 3,
};

/**
 * Picks one loot item the player doesn't already own, weighted by rarity.
 * Returns undefined if the player already owns everything.
 */
export function rollLootItem(state: GameState): (typeof ITEMS_POOL)[number] | undefined {
  const notOwned = ITEMS_POOL.filter(it => !state.items.includes(it.id));
  if (notOwned.length === 0) return undefined;

  const weighted: { item: (typeof ITEMS_POOL)[number]; weight: number }[] = notOwned.map(it => ({
    item: it,
    weight: RARITY_WEIGHTS[it.rarity || 'common'],
  }));
  const total = weighted.reduce((s, w) => s + w.weight, 0);
  let roll = Math.random() * total;

  for (const w of weighted) {
    roll -= w.weight;
    if (roll <= 0) return w.item;
  }
  return weighted[weighted.length - 1].item;
}

// --------------------------- FUN PASS: Achievements ---------------------------

export interface AchievementCheckResult {
  newState: GameState;
  unlocked: string[]; // ids newly unlocked this check, in order
}

/**
 * Inspects the current state against all achievement conditions and
 * unlocks + applies rewards for any that are newly met. Safe to call
 * after every action; already-unlocked achievements are skipped cheaply.
 */
export function checkAchievements(state: GameState): AchievementCheckResult {
  let s = state;
  const unlocked: string[] = [];

  const tryUnlock = (id: string, condition: boolean) => {
    if (condition && !hasAchievement(s, id)) {
      s = grantAchievement(s, id);
      unlocked.push(id);
    }
  };

  tryUnlock('first_bottle', (s.totalDigs || 0) >= 1);
  tryUnlock('hundred_digs', (s.totalDigs || 0) >= 100);
  tryUnlock('thousand_digs', (s.totalDigs || 0) >= 1000);
  tryUnlock('streak_10', (s.bestStreak || 0) >= 10);
  tryUnlock('streak_25', (s.bestStreak || 0) >= 25);
  tryUnlock('first_recruit', (s.totalRecruits || 0) >= 1);
  tryUnlock('full_crew', s.crew.length >= 6);
  tryUnlock('all_areas', s.unlockedAreas.length >= 11);
  tryUnlock('first_prestige', s.uusiAlkuCount >= 1);
  tryUnlock('maine_100', s.maine >= 100);
  tryUnlock('legendary_item', s.items.some(id => {
    const it = ITEMS_POOL.find(x => x.id === id);
    return it?.rarity === 'legendary';
  }));
  tryUnlock('level_10', s.level >= 10);

  return { newState: s, unlocked };
}

export function achievementName(id: string): string {
  return ACHIEVEMENTS.find(a => a.id === id)?.name || id;
}
