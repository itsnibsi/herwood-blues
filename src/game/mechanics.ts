/**
 * Pure game mechanics (no DOM, no global mutation, no rendering).
 * These can be unit-tested in the future and are safe to call from the new engine.
 *
 * Values and probabilities taken verbatim from the legacy implementation.
 */

import type { GameState } from './types';
import { bigFindBonus, getCurrentArea, clamp } from './state';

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
