/**
 * Core player actions, extracted as (mostly) pure functions.
 *
 * Design:
 * - Each perform* function takes the current GameState.
 * - Returns an ActionResult describing the new state + side effects (logs, events).
 * - Side effects like opening modals, rendering, or saving are *not* performed here.
 *
 * FUN PASS additions (see CHANGES.md):
 * - performDig now tracks streaks (increment on success, break on police/
 *   guard interruption), rolls rarity-weighted loot via mechanics.ts, and
 *   bumps totalDigs for achievement tracking.
 * - Every perform* that can plausibly unlock an achievement runs
 *   checkAchievements at the end and appends unlock logs.
 * - performRecruit grants the recruited member starting xp/level and
 *   passive ticks (in ticks.ts) feed crew xp back via addCrewXp.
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
  buyUpgradePure,
  canBuyUpgrade,
  prestigePure,
  canPrestige,
  recruitPure,
  canRecruit,
  travelPure,
  completeTravel,
  canTravel,
  unlockAreaPure,
  canUnlockArea,
  upgLevel,
  incrementStreak,
  breakStreak,
} from './state';
import { rollBottle, checkAchievements, achievementName } from './mechanics';
import { UPGRADES, RECRUITS, AREAS } from './data';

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

// FUN PASS: shared helper — runs achievement checks and appends any
// unlock messages to the result's log list. Called at the end of actions
// that could plausibly trigger a new achievement.
function applyAchievementChecks(result: ActionResult): void {
  const check = checkAchievements(result.newState);
  result.newState = check.newState;
  for (const id of check.unlocked) {
    addLogToResult(result, `🏆 Saavutus: ${achievementName(id)}!`);
  }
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

  const cd = 3200 * cooldownMult(state);
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, dig: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, dig: cd };

  // Small chance of full bottle event (only when not silent)
  if (!silent && Math.random() < 0.045) {
    result.triggeredEvent = 'fullBottle';
    // FUN PASS: a full-bottle event is a neutral surprise, not a failure —
    // it doesn't break the streak.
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

  // FUN PASS: streak system. If police or guard heat is currently active,
  // treat this dig as an "interrupted" one that breaks any streak instead
  // of building it — that keeps the streak meaningful (avoiding being
  // caught) rather than just "clicked N times".
  const interrupted = policeActive(state) || duoHeatActive(state);
  if (interrupted) {
    result.newState = breakStreak(result.newState);
  } else {
    result.newState = incrementStreak(result.newState);
  }

  const yieldMult = digYieldMult(result.newState);
  const mult = yieldMult * area.keraysMod * heat * buff * state.permMultiplier;

  const bottle = rollBottle(state);
  const amount = Math.max(0.01, bottle.value * mult * police * drunk);

  result.newState.pullot = {
    count: result.newState.pullot.count + 1,
    value: result.newState.pullot.value + amount,
  };
  result.newState.totalDigs = (result.newState.totalDigs || 0) + 1;

  const xpRes = applyXpGain(result.newState, 1);
  result.newState = xpRes.state;
  result.logs.push(...xpRes.logs);
  result.xpGained = 1;

  if (!silent) {
    const streakSuffix = result.newState.streak >= 5
      ? ` [Putki: ${result.newState.streak}]`
      : '';
    addLogToResult(
      result,
      `Löysit: ${bottle.label} (pantti ${amount.toFixed(2).replace('.', ',')} €). Kassissa nyt ${result.newState.pullot.count}/${cap}.${streakSuffix}`
    );
  }

  if (!silent) applyAchievementChecks(result);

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

  const cd = 3800 * cooldownMult(state);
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

  const cd = 4800 * cooldownMult(state);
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
// FUN PASS: the buff/risk tradeoff is now clearer and slightly stronger —
// the buff duration scales a little with how "in control" the player is
// (lower current drunkenness = more reliable buff), turning drinking into
// an actual timing decision instead of a flat button to press whenever a
// beer is available.

export function performDrinkBeer(state: GameState, silent = false): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    cooldownKey: 'beer',
  };

  if (actionsLocked(state) || now() < (state.cooldownEnd.beer || 0) || state.beers <= 0) {
    return result;
  }

  const cd = 2200 * cooldownMult(state);
  result.newState.cooldownEnd = { ...result.newState.cooldownEnd, beer: now() + cd };
  result.newState.cooldownTotal = { ...result.newState.cooldownTotal, beer: cd };

  result.newState.beers -= 1;

  // FUN PASS: drinking at low drunkenness is a clean, mostly-safe buff.
  // Drinking while already tipsy is where the risk lives — this rewards
  // players who pace their beers instead of chaining them.
  const preDrunk = result.newState.drunkenness;
  result.newState.drunkenness = clamp(preDrunk + 12, 0, 100);
  const buffDuration = preDrunk < 30 ? 32000 : 22000;
  result.newState.buffUntil = Math.max(result.newState.buffUntil, now() + buffDuration);

  const drunkRisk = Math.min(0.5, result.newState.drunkenness / 150);
  if (Math.random() < 0.2 + drunkRisk) {
    result.newState.debuffUntil = Math.max(result.newState.debuffUntil, now() + 10000 + drunkRisk * 10000);
    result.newState.maine = clamp(result.newState.maine - 1, 0, 100);
    if (!silent) {
      addLogToResult(result, "Humala teki sinut huolimattomaksi. Huomio kiinnittyi ja maine laski.");
    }
  }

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

  if (result.newState.crew.length > 0 && Math.random() < 0.4) {
    result.newState.helperMult = Math.min(2.0, result.newState.helperMult + 0.05);
    if (!silent) {
      addLogToResult(result, "Jaoit oluen porukan kanssa — he työskentelivät paremmin hetkeksi.");
    }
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

  const cd = 1500;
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

  if (!silent) applyAchievementChecks(result);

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

// --------------------------- Shop / Crew / Meta actions (return new state + logs) ---------------------------

export interface ShopActionResult {
  newState: GameState;
  logs: string[];
  success: boolean;
}

export function performBuyUpgrade(state: GameState, id: string): ShopActionResult {
  const logs: string[] = [];
  if (!canBuyUpgrade(id, state)) {
    return { newState: cloneState(state), logs: ['Ei varaa tai max taso.'], success: false };
  }
  const u = UPGRADES.find(x => x.id === id)!;
  const oldLvl = upgLevel(state, id);
  let s = buyUpgradePure(state, id);

  if (u.stat.startsWith('auto_')) {
    logs.push(`Otit käyttöön: ${u.name}. Löydät päälle/pois-kytkimen toiminnon vierestä.`);
  } else {
    logs.push(`Ostit tason ${oldLvl + 1} varusteen: ${u.name}.`);
  }

  const check = checkAchievements(s);
  s = check.newState;
  for (const id2 of check.unlocked) {
    logs.push(`🏆 Saavutus: ${achievementName(id2)}!`);
  }

  return { newState: s, logs, success: true };
}

export function performRecruit(state: GameState, id: string): ShopActionResult {
  const logs: string[] = [];
  const check = canRecruit(id, state);
  if (!check.ok) {
    return { newState: cloneState(state), logs: [check.reason || 'Ei voi palkata.'], success: false };
  }
  const r = RECRUITS.find(x => x.id === id)!;
  let s = recruitPure(state, id);
  logs.push(`${r.name} aloitti juoksupoikana.`);

  const achCheck = checkAchievements(s);
  s = achCheck.newState;
  for (const id2 of achCheck.unlocked) {
    logs.push(`🏆 Saavutus: ${achievementName(id2)}!`);
  }

  return { newState: s, logs, success: true };
}

export function performTravel(state: GameState, key: string): { newState: GameState; logs: string[]; success: boolean } {
  const logs: string[] = [];
  if (!canTravel(state, key)) {
    return { newState: cloneState(state), logs: [], success: false };
  }
  const s = travelPure(state, key);
  logs.push(`Aloitit matkan kohti ${key}.`);
  return { newState: s, logs, success: true };
}

export function performCompleteTravel(state: GameState, key: string): { newState: GameState; logs: string[]; success: boolean } {
  if (!canTravel(state, key) && state.area !== key) {  // relaxed
    const s = completeTravel(state, key);
    return { newState: s, logs: [`Saavuit paikkaan ${key}.`], success: true };
  }
  const s = completeTravel(state, key);
  return { newState: s, logs: [`Saavuit paikkaan ${key}.`], success: true };
}

export function performUnlockArea(state: GameState, key: string): ShopActionResult {
  const logs: string[] = [];
  if (!canUnlockArea(state, key)) {
    return { newState: cloneState(state), logs: [], success: false };
  }
  const a = AREAS[key];
  let s = unlockAreaPure(state, key);
  logs.push(`Avasit uuden paikan: ${a.name} (${a.unlockCost.toFixed(2).replace('.', ',')} €).`);

  const check = checkAchievements(s);
  s = check.newState;
  for (const id2 of check.unlocked) {
    logs.push(`🏆 Saavutus: ${achievementName(id2)}!`);
  }

  return { newState: s, logs, success: true };
}

export function performPrestige(state: GameState): { newState: GameState; logs: string[]; success: boolean } {
  const logs: string[] = [];
  if (!canPrestige(state)) {
    return { newState: cloneState(state), logs: [], success: false };
  }
  let s = prestigePure(state);
  logs.push(`Uusi alku. Kerroin nyt ×${s.permMultiplier.toFixed(1)}.`);

  const check = checkAchievements(s);
  s = check.newState;
  for (const id2 of check.unlocked) {
    logs.push(`🏆 Saavutus: ${achievementName(id2)}!`);
  }

  return { newState: s, logs, success: true };
}

export function performResolveFullBottle(state: GameState, choice: 'drink' | 'keep'): ActionResult {
  const result: ActionResult = {
    newState: cloneState(state),
    logs: [],
    triggeredEvent: null,
    cooldownKey: null,
  };

  if (choice === 'drink') {
    result.newState.drunkenness = clamp(result.newState.drunkenness + 12, 0, 100);
    result.newState.buffUntil = now() + 30000;
    result.newState.maine = clamp(result.newState.maine - 1, 0, 100);
    const cap = capacity(result.newState);
    if (result.newState.pullot.count < cap) {
      result.newState.pullot = {
        count: result.newState.pullot.count + 1,
        value: result.newState.pullot.value + 0.15,
      };
      addLogToResult(result, 'Joit täyden tölkin. Humala nousi ja tyhjä 0,33 l tölkki meni kassiin (+0,15 €).');
    } else {
      addLogToResult(result, 'Joit täyden tölkin. Humala nousi, mutta kassi oli täynnä.');
    }
  } else {
    result.newState.beers += 1;
    addLogToResult(result, 'Laitoit täyden 0,33 l tölkin talteen. Sen voi juoda myöhemmin ja palauttaa tyhjänä.');
    const xpRes = applyXpGain(result.newState, 2);
    result.newState = xpRes.state;
    result.logs.push(...xpRes.logs);
    result.xpGained = 2;
  }
  return result;
}

// Auto toggle (simple)
export function performToggleAuto(state: GameState, key: 'dig' | 'beg' | 'bum' | 'return', on: boolean): GameState {
  if (!state.autoOwned[key]) return state;
  const s = cloneState(state);
  s.autoOn = { ...s.autoOn, [key]: on };
  return s;
}
