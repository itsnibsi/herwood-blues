/**
 * View model builders.
 * These turn GameState into plain serializable objects that
 * a renderer (current or future) can consume without knowing internals.
 *
 * FUN PASS: buildStreakView, buildWeatherView, buildAchievementsView.
 */

import type { GameState } from '../game/types';
import {
  formatMoney,
  formatLifetime,
  formatDrunk,
  formatBottleValue,
  getAreaDisplay,
  formatMultiplier,
  formatStreak,
  formatWeather,
} from './format';
import { capacity, hasAchievement } from '../game/state';
import { ACHIEVEMENTS, ITEMS_POOL } from '../game/data';

export interface ReceiptView {
  money: string;
  beers: string;
  tupakat: string;
  drunk: string;
  lifetime: string;
  multiplier: string;
}

export interface CartView {
  count: number;
  capacity: number;
  value: string;
  hasReturnPoint: boolean;
}

export interface AreaView {
  name: string;
  desc: string;
}

export function buildReceiptView(state: GameState): ReceiptView {
  return {
    money: formatMoney(state),
    beers: Math.floor(state.beers) + ' tölkkiä',
    tupakat: Math.floor(state.tupakat) + ' kpl',
    drunk: formatDrunk(state),
    lifetime: formatLifetime(state),
    multiplier: formatMultiplier(state),
  };
}

export function buildCartView(state: GameState): CartView {
  const area = state.area; // we could enrich later
  const hasReturn = ['duo', 'prisma', 'ratina', 'keskustori'].includes(area); // simplified from original logic

  return {
    count: state.pullot.count,
    capacity: capacity(state),
    value: formatBottleValue(state),
    hasReturnPoint: hasReturn,
  };
}

export function buildAreaView(state: GameState): AreaView {
  return getAreaDisplay(state);
}

export interface PrestigeView {
  currentMult: number;
  newSince: number;
  canGo: boolean;
  gain: number;
}

export function buildPrestigeView(state: GameState): PrestigeView {
  const newSince = state.lifetimeMoney - state.lastPrestigeMoney;
  const canGo = newSince >= 300;
  const gain = Math.max(0.1, Math.round(Math.sqrt(newSince / 300) * 10) / 10);
  return {
    currentMult: state.permMultiplier,
    newSince,
    canGo,
    gain
  };
}

// --------------------------- FUN PASS view models ---------------------------

export interface StreakView {
  current: number;
  best: number;
  label: string;
  bonusPercent: number;
}

export function buildStreakView(state: GameState): StreakView {
  const f = formatStreak(state);
  const bonusPercent = Math.min(35, (state.streak || 0) * 1);
  return { ...f, bonusPercent };
}

export interface WeatherView {
  name: string;
  desc: string;
  key: string;
}

export function buildWeatherView(state: GameState): WeatherView {
  return formatWeather(state);
}

export interface AchievementItemView {
  id: string;
  name: string;
  desc: string;
  unlocked: boolean;
}

export interface AchievementsView {
  items: AchievementItemView[];
  unlockedCount: number;
  totalCount: number;
}

export function buildAchievementsView(state: GameState): AchievementsView {
  const items = ACHIEVEMENTS.map(a => ({
    id: a.id,
    name: a.name,
    desc: a.desc,
    unlocked: hasAchievement(state, a.id),
  }));
  return {
    items,
    unlockedCount: items.filter(i => i.unlocked).length,
    totalCount: items.length,
  };
}

export interface ItemView {
  id: string;
  name: string;
  desc: string;
  rarity: string;
}

export function buildOwnedItemsView(state: GameState): ItemView[] {
  return state.items.map(id => {
    const it = ITEMS_POOL.find(x => x.id === id);
    return {
      id,
      name: it?.name || id,
      desc: it?.desc || '',
      rarity: it?.rarity || 'common',
    };
  });
}
