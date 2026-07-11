/**
 * Core player actions, extracted as (mostly) pure functions.
 *
 * Design:
 * - Each perform* function takes the current GameState.
 * - Returns an ActionResult describing the new state + side effects (logs, events).
 * - The legacy monolithic code is left completely untouched.
 * - These are the building blocks for the future modular engine.
 *
 * Side effects like opening modals, rendering, or saving are *not* performed here.
 * The caller (future engine or legacy bridge) decides what to do with the result.
 */

import type { GameState, ActionKey } from './types';
import {
  cloneState,
  now,
  clamp,
  capacity,
  cooldownMult,
  digYieldMult,
  begYieldMult,
  xpNeeded,
  charMult,
  getCurrentArea,
  duoHeatActive,
  policeActive,
  buffActive,
  actionsLocked,
} from './state';
import { rollBottle } from './mechanics';

export interface ActionResult {
  newState: GameState;
  logs: string[];
  triggeredEvent?: 'fullBottle' | null;
  cooldownKey?: ActionKey | 'ret' | null;
  xpGained?: number;
}

function addLogToResult(result: ActionResult, msg: string) {
  result.logs.push(msg);
}

function applyXpGain(state: GameState, n: number): { state: GameState; logs: string[] } {
  const logs: string[] = [];
  const s = cloneState(state);
  s.xp += n;

  let leveled = false;
  while (s.xp >= xpNeeded(s.level)) {
    s.xp -= xpNeeded(s.level);
    s.level += 1;
    leveled = true;
  }

  if (leveled) {
    logs.push(`Nousit tasolle ${s.level}! Kaikki tuotot hieman parempia (×${charMult(s).toFixed(2)}).`);
  }
  return { state: s, logs };
}

function earnMoney(state: GameState, amount: number): GameState {
  const s = cloneState(state);
  s.money += amount;
  s.lifetimeMoney += amount;
  return s;
}

// --------------------------- DIG ---------------------------

export function performDig(state: GameState, silent = false): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    triggeredEvent: null,
    cooldownKey: 'dig',
  };

  if (actionsLocked(state) || now() < (state.cooldownEnd.dig || 0)) {
    return result; // no change
  }

  const cap = capacity(state);
  if (state.pullot.count >= cap) {
    if (!silent) {
      addLogToResult(result, "Kassi on täynnä. Käy viemässä pullot pantille.");
    }
    return result;
  }

  const cd = 2500 * cooldownMult(state);
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, dig: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, dig: cd };

  // Small chance of full bottle event (only when not silent)
  if (!silent && Math.random() < 0.045) {
    result.triggeredEvent = 'fullBottle';
    return result;
  }

  const area = getCurrentArea(state);
  const heat = duoHeatActive(state) ? 0.65 : 1;
  const police = policeActive(state) ? 0.55 : 1;
  const drunk =
    1 +
    Math.min(state.drunkenness, 60) * 0.004 -
    Math.max(0, state.drunkenness - 70) * 0.01;
  const buff = buffActive(state) ? 1.5 : 1;

  const yieldMult = digYieldMult(state);
  const mult = yieldMult * area.keraysMod * heat * buff * state.permMultiplier;

  const bottle = rollBottle(state);
  const amount = Math.max(0.01, bottle.value * mult * police * drunk);

  result.newState.pullot = {
    count: result.newState.pullot.count + 1,
    value: result.newState.pullot.value + amount,
  };

  const xpRes = applyXpGain(result.newState, 1);
  result.newState = xpRes.state;
  result.logs.push(...xpRes.logs);
  result.xpGained = 1;

  if (!silent) {
    addLogToResult(
      result,
      `Löysit: ${bottle.label} (pantti ${amount.toFixed(2).replace('.', ',')} €). Kassissa nyt ${result.newState.pullot.count}/${cap}.`
    );
  }

  return result;
}

// --------------------------- BEG ---------------------------

export function performBeg(state: GameState, silent = false): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    cooldownKey: 'beg',
  };

  if (actionsLocked(state) || now() < (state.cooldownEnd.beg || 0)) {
    return result;
  }

  const cd = 3000 * cooldownMult(state);
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, beg: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, beg: cd };

  const area = getCurrentArea(state);
  const heat = duoHeatActive(state) ? 0.65 : 1;
  const police = policeActive(state) ? 0.55 : 1;
  const drunk = state.drunkenness > 75 ? 0.65 : state.drunkenness > 45 ? 0.85 : 1;
  const maineMult = 0.7 + (state.maine / 100) * 0.6;
  const base = 0.05 + Math.random() * 0.25;

  const yieldMult = begYieldMult(state);
  const amount =
    base *
    yieldMult *
    area.begMod *
    maineMult *
    heat *
    police *
    drunk *
    state.permMultiplier;

  result.newState = earnMoney(result.newState, amount);

  const xpRes = applyXpGain(result.newState, 1);
  result.newState = xpRes.state;
  result.logs.push(...xpRes.logs);
  result.xpGained = 1;

  if (!silent) {
    addLogToResult(result, `Sait ${amount.toFixed(2).replace('.', ',')} € rahaa ohikulkijoilta.`);
  }

  return result;
}

// --------------------------- BUM (tupakka) ---------------------------

export function performBum(state: GameState, silent = false): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    cooldownKey: 'bum',
  };

  if (actionsLocked(state) || now() < (state.cooldownEnd.bum || 0)) {
    return result;
  }

  const cd = 4000 * cooldownMult(state);
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, bum: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, bum: cd };

  const r = Math.random();
  if (r < 0.15) {
    if (!silent) addLogToResult(result, "Kukaan ei suostunut antamaan tupakkaa. Nöyryyttävää.");
  } else if (r < 0.85) {
    result.newState.tupakat += 1;
    if (!silent) addLogToResult(result, "Pummasit 1 tupakan.");
  } else {
    result.newState.tupakat += 2;
    if (!silent) addLogToResult(result, "Joku antoi kokonaisen parin tupakkaa. Hyvä päivä.");
  }

  const xpRes = applyXpGain(result.newState, 0.5);
  result.newState = xpRes.state;
  result.logs.push(...xpRes.logs);
  result.xpGained = 0.5;

  return result;
}

// --------------------------- DRINK BEER ---------------------------

export function performDrinkBeer(state: GameState, silent = false): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    cooldownKey: 'beer',
  };

  if (actionsLocked(state) || now() < (state.cooldownEnd.beer || 0) || state.beers <= 0) {
    return result;
  }

  const cd = 1800 * cooldownMult(state);
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, beer: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, beer: cd };

  result.newState.beers -= 1;
  result.newState.drunkenness = clamp(result.newState.drunkenness + 12, 0, 100);
  result.newState.buffUntil = Math.max(result.newState.buffUntil, now() + 25000);

  const cap = capacity(result.newState);
  if (result.newState.pullot.count < cap) {
    result.newState.pullot = {
      count: result.newState.pullot.count + 1,
      value: result.newState.pullot.value + 0.15,
    };
    if (!silent) {
      addLogToResult(result, "Joit oluen. Humala nousi ja tyhjä 0,33 l tölkki meni kassiin (+0,15 € panttia).");
    }
  } else if (!silent) {
    addLogToResult(result, "Joit oluen. Humala nousi, mutta kassi oli täynnä ja tyhjä tölkki jäi matkalle.");
  }

  const xpRes = applyXpGain(result.newState, 0.5);
  result.newState = xpRes.state;
  result.logs.push(...xpRes.logs);
  result.xpGained = 0.5;

  return result;
}

// --------------------------- RETURN BOTTLES ---------------------------

export function performReturn(state: GameState, silent = false): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    cooldownKey: 'ret',
  };

  const area = getCurrentArea(state);

  if (actionsLocked(state) || now() < (state.cooldownEnd.ret || 0)) {
    return result;
  }
  if (!area.returnPoint || state.pullot.count <= 0) {
    return result;
  }

  const cd = 1200;
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, ret: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, ret: cd };

  const jam = Math.random() < (area.jamChance || 0.1);
  let value = state.pullot.value;
  const count = state.pullot.count;

  if (jam) {
    value = value * 0.5;
    if (!silent) {
      addLogToResult(result, `Palautusautomaatti jumiutuu kesken kaiken. Saat vain osan: ${value.toFixed(2).replace('.', ',')} €.`);
    }
  } else if (!silent) {
    addLogToResult(result, `Veit ${count} pulloa palautukseen: ${value.toFixed(2).replace('.', ',')} €.`);
  }

  result.newState = earnMoney(result.newState, value);
  result.newState.pullot = { count: 0, value: 0 };

  const xpRes = applyXpGain(result.newState, 4);
  result.newState = xpRes.state;
  result.logs.push(...xpRes.logs);
  result.xpGained = 4;

  return result;
}

// --------------------------- Convenience: perform by key ---------------------------

export function performAction(
  state: GameState,
  action: 'dig' | 'beg' | 'bum' | 'beer' | 'return',
  silent = false
): ActionResult {
  switch (action) {
    case 'dig': return performDig(state, silent);
    case 'beg': return performBeg(state, silent);
    case 'bum': return performBum(state, silent);
    case 'beer': return performDrinkBeer(state, silent);
    case 'return': return performReturn(state, silent);
    default:
      return { newState: cloneState(state), logs: [], triggeredEvent: null, cooldownKey: null };
  }
}
