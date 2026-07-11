/**
 * View model builders.
 * These turn GameState into plain serializable objects that
 * a renderer (current or future) can consume without knowing internals.
 */

import type { GameState } from '../game/types';
import {
  formatMoney,
  formatLifetime,
  formatDrunk,
  formatBottleValue,
  getAreaDisplay,
  formatMultiplier,
} from './format';
import { capacity } from '../game/state';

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
