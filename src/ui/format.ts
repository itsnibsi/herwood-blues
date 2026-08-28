/**
 * Pure formatting and view helper functions.
 * These have no side effects and can be used by both legacy and new UI.
 *
 * FUN PASS additions: formatStreak, formatWeather, formatAchievementProgress.
 */

import type { GameState } from '../game/types';
import { euro as gameEuro, capacity, getCurrentArea, getCurrentWeather } from '../game/state';
import { ACHIEVEMENTS } from '../game/data';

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

// FUN PASS: streak display helper
export function formatStreak(state: GameState): { current: number; best: number; label: string } {
  const current = state.streak || 0;
  const best = state.bestStreak || 0;
  let label = '';
  if (current === 0) label = 'Ei putkea';
  else if (current < 5) label = `Putki: ${current}`;
  else if (current < 10) label = `Putki: ${current} 🔥`;
  else if (current < 25) label = `Putki: ${current} 🔥🔥`;
  else label = `Putki: ${current} 🔥🔥🔥`;
  return { current, best, label };
}

// FUN PASS: weather display helper
export function formatWeather(state: GameState) {
  const w = getCurrentWeather(state);
  return { name: w.name, desc: w.desc, key: w.key };
}

// FUN PASS: achievement progress summary (for tab badge / header)
export function formatAchievementProgress(state: GameState): string {
  const unlocked = (state.achievements || []).length;
  const total = ACHIEVEMENTS.length;
  return `${unlocked} / ${total}`;
}
