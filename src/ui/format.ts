/**
 * Pure formatting and view helper functions.
 * These have no side effects and can be used by both legacy and new UI.
 */

import type { GameState } from '../game/types';
import { euro as gameEuro, capacity, getCurrentArea } from '../game/state';

export const formatEuro = gameEuro;

export function formatMoney(state: GameState): string {
  return formatEuro(state.money);
}

export function formatLifetime(state: GameState): string {
  return formatEuro(state.lifetimeMoney);
}

export function formatDrunk(state: GameState): string {
  return `${Math.round(state.drunkenness)} / 100`;
}

export function formatBottles(state: GameState): string {
  const cap = capacity(state);
  return `${state.pullot.count} / ${cap}`;
}

export function formatBottleValue(state: GameState): string {
  return formatEuro(state.pullot.value);
}

export function formatMaine(state: GameState): { percent: number; color: 'danger' | 'warning' | 'good' } {
  const p = Math.round(state.maine);
  let color: 'danger' | 'warning' | 'good' = 'good';
  if (p < 30) color = 'danger';
  else if (p < 65) color = 'warning';
  return { percent: p, color };
}

export function getAreaDisplay(state: GameState) {
  const a = getCurrentArea(state);
  return {
    name: a.name.toUpperCase(),
    desc: a.desc,
  };
}

export function formatMultiplier(state: GameState): string {
  return `Uusi alku ×${state.permMultiplier.toFixed(1)}`;
}
