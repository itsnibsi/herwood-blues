/**
 * Tick systems extracted as pure(ish) functions.
 *
 * These represent the "background" simulation that used to live in the
 * monolithic tick(). They return a new state + logs when changes occur.
 *
 * FUN PASS additions (see CHANGES.md):
 * - tickWeather: periodically rolls a new weather condition and logs it,
 *   so dig/beg yields and cop risk shift over time instead of staying
 *   static forever.
 * - tickCrewXp: crew members quietly gain xp each tick and can level up,
 *   logged the same way a player level-up is.
 * - tickPassiveIncome now applies each crew member's own level multiplier
 *   (crewMemberMult) on top of the flat bottlePower/coinPower sums, so
 *   leveled-up crew are visibly better than fresh recruits.
 * - tickAmbientEvents: 'loot' now rolls via the new rarity-weighted
 *   rollLootItem instead of a flat pick, and legendary drops get their
 *   own celebratory log line. 'rivalsteal' chance now scales down with
 *   maine (a well-liked player is targeted less) instead of being a flat
 *   punishment with no way to mitigate it.
 */

import type { GameState } from './types';
import { cloneState, now, clamp, earnMoneyPure, helperItemMult, getCurrentArea, actionsLocked, capacity, crewMemberMult, addCrewXp, needsWeatherRoll, rollNewWeather, getCurrentWeather } from './state';
import { pick } from './state';
import { COP_LINES, DEFAULT_GUARD_LINES, RIVALS, ITEMS_POOL, getWeather } from './data';
import { rollLootItem } from './mechanics';

export interface TickResult {
  newState: GameState;
  logs: string[];
}

function addLog(logs: string[], msg: string) {
  logs.push(msg);
}

export function tickVitals(state: GameState): GameState {
  if (state.drunkenness <= 0) return state;
  const s = cloneState(state);
  s.drunkenness = Math.max(0, s.drunkenness - 0.35);
  return s;
}

// FUN PASS: weather rotation. Runs roughly every tick but only actually
// changes anything once the current window has expired (see
// needsWeatherRoll / WEATHER_DURATION_MS in state.ts).
export function tickWeather(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  if (!needsWeatherRoll(state)) {
    return result;
  }

  result.newState = rollNewWeather(result.newState);
  const w = getCurrentWeather(result.newState);
  // Don't spam this on the very first roll from a fresh save (weatherUntil
  // starts at 0, so the very first tick after load will always roll — only
  // log it if we're not right at game start with zero playtime signals).
  if (state.totalDigs > 0 || state.money > 0 || state.crew.length > 0) {
    addLog(result.logs, `Sää vaihtuu: ${w.name.toLowerCase()}. ${w.desc}`);
  }
  return result;
}

export function tickPassiveIncome(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  if (state.crew.length === 0) {
    return result;
  }

  const mult = helperItemMult(state) * state.permMultiplier * state.helperMult;
  // FUN PASS: each member's own level multiplier now scales their
  // individual contribution before summing, so a leveled-up Ville is
  // meaningfully better than a fresh one instead of every crew member
  // being permanently identical after hiring.
  const bottlePower = state.crew.reduce((s, c) => s + c.bottles * crewMemberMult(c), 0);
  const coinPower = state.crew.reduce((s, c) => s + c.coins * crewMemberMult(c), 0);

  const income = (bottlePower * 0.006 + coinPower * 0.004) * mult;
  if (income > 0) {
    result.newState = earnMoneyPure(result.newState, income);
  }

  // Random crew contributions (tupakka / olut)
  const smokePower = state.crew.reduce((s, c) => s + c.smokes, 0);
  if (Math.random() < smokePower * 0.006) {
    result.newState.tupakat += 1;
  }

  const beerPower = state.crew.reduce((s, c) => s + (c.beers || 0), 0);
  if (Math.random() < beerPower * 0.004) {
    result.newState.beers += 1;
  }

  // Slow drift back toward 1.0 reliability
  result.newState.helperMult += (1 - result.newState.helperMult) * 0.01;

  return result;
}

// FUN PASS: crew leveling. Each tick, every crew member has a small
// chance to gain xp from "doing their job" — turns hired crew into
// something that grows over a session instead of a static number.
export function tickCrewXp(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  if (state.crew.length === 0) return result;

  for (const member of state.crew) {
    if (Math.random() < 0.15) {
      const before = member.level || 1;
      result.newState = addCrewXp(result.newState, member.id, 3 + Math.floor(Math.random() * 4));
      const updated = result.newState.crew.find(c => c.id === member.id);
      if (updated && (updated.level || 1) > before) {
        addLog(result.logs, `${member.name} oppi hommat paremmin. Nyt taso ${updated.level}.`);
      }
    }
  }

  return result;
}

export function tickCrewBattle(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  if (state.crew.length === 0) return result;

  const area = getCurrentArea(state);
  const interval = area.contested ? 37500 : 75000;

  if (now() - state.lastBattleAt < interval) {
    return result;
  }

  result.newState.lastBattleAt = now();

  const basePower = state.crew.reduce(
    (s, c) => s + (c.bottles + c.coins + c.smokes * 2 + (c.beers || 0) * 3) * crewMemberMult(c),
    0
  );
  const yourPower = basePower * helperItemMult(state);

  const swing = area.contested ? [0.55, 0.85] : [0.55, 0.6];
  const rivalPower = Math.round(yourPower * (swing[0] + Math.random() * swing[1]));
  const rivalName = pick(RIVALS);

  const top = state.crew.reduce((a, b) =>
    a.bottles + a.coins + a.smokes + (a.beers || 0) >
    b.bottles + b.coins + b.smokes + (b.beers || 0)
      ? a
      : b
  );

  const swingAmt = area.contested ? 0.22 : 0.15;

  if (yourPower >= rivalPower) {
    result.newState.helperMult = Math.min(2.0, result.newState.helperMult * (1 + swingAmt));
    result.newState.maine = clamp(result.newState.maine + 2, 0, 100);
    addLog(result.logs, `${top.name} piti palautusreitin rauhallisena, vaikka ${rivalName} pyöri lähellä.`);
  } else {
    result.newState.helperMult = Math.max(0.65, result.newState.helperMult * (1 - swingAmt * 0.6));
    result.newState.maine = clamp(result.newState.maine - 2, 0, 100);
    addLog(result.logs, `${rivalName} sotki palautusreittiä. ${top.name} joutui kiertämään pidempää kautta.`);
  }

  return result;
}

export function tickAmbientEvents(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  // Early tutorial hints for clarity
  if (state.level <= 3 && Math.random() < 0.05) {
    const hints = [
      "Vinkki: Kerää pulloja ensin, sitten palauta automaateilla (Duo, Prisma jne).",
      "Vinkki: Juoksupojat tuovat rahaa taustalla - rekrytoi tupakoilla.",
      "Vinkki: Humala auttaa keruussa mutta haittaa kerjuuta korkeana.",
      "Vinkki: Avaa uusia alueita kun sinulla on tarpeeksi rahaa seuraavaan.",
      "Vinkki: Peräkkäiset onnistuneet keräykset kasvattavat putkea ja tuottoa hetkeksi.",
      "Vinkki: Sää vaihtuu ajoittain - tarkista mikä alue on juuri nyt paras."
    ];
    addLog(result.logs, pick(hints));
    return result;
  }

  const area = getCurrentArea(state);
  const weather = getWeather(state.weather);
  const t = now();

  // Police — FUN PASS: cop chance now scales with current weather's copMod
  const copChance = ((area.copPerMin || 0) * weather.copMod) / 60;
  if (Math.random() < copChance) {
    result.newState.debuffUntil = t + 8000;
    result.newState.maine = clamp(result.newState.maine - 1, 0, 100);
    addLog(result.logs, pick(COP_LINES));
    return result;
  }

  // Guard heat — same weather scaling applied
  const guardChance = ((area.guardChancePerMin || 0.25) * weather.copMod) / 60;
  if (area.guardLines && Math.random() < guardChance) {
    result.newState.duoHeatUntil = t + 20000;
    result.newState.maine = clamp(result.newState.maine - 1, 0, 100);
    addLog(result.logs, pick(area.guardLines || DEFAULT_GUARD_LINES));
    return result;
  }

  // Crew flavor without micromanagement
  if (state.crew.length > 0 && Math.random() < 0.03) {
    const crewFlavor = [
      `${pick(state.crew).name} kertoi hauskan tarinan eilispäivästä.`,
      "Juoksupojat nauroivat yhdessä jollekin vitsille.",
      "Porukka jakoi savukkeen keskenään tauolla."
    ];
    addLog(result.logs, pick(crewFlavor));
  }

  // Rare ambient events
  if (Math.random() < 0.006) {
    const pool: string[] = ['tourist', 'kela', 'foundcash', 'nicebag'];
    if (state.crew.length > 0) pool.push('route');
    if (state.items.length < ITEMS_POOL.length) pool.push('loot');
    // FUN PASS: rivalsteal chance is gated more strictly by maine below,
    // so it's still in the pool but no longer purely punishing.
    if (state.pullot.count > 0) pool.push('rivalsteal');
    pool.push('stranger', 'copscare');

    const kind = pick(pool);

    if (kind === 'tourist') {
      const amount = (0.5 + Math.random() * 1.5) * state.permMultiplier;
      result.newState = earnMoneyPure(result.newState, amount);
      addLog(result.logs, `Turisti luulee sinua katusoittajaksi ja pudottaa ${amount.toFixed(2).replace('.', ',')} € käteen.`);
    } else if (kind === 'kela') {
      if (state.maine < 30) {
        const total = state.money;
        if (total > 0) {
          const loss = total * 0.2;
          result.newState.money = Math.max(0, result.newState.money - loss);
          addLog(result.logs, `Kelan tarkastaja soittaa yllättäen etkä osaa selittää kaikkea. Tukia leikataan: -${loss.toFixed(2).replace('.', ',')} €.`);
        }
      } else {
        result.newState.maine = clamp(result.newState.maine + 3, 0, 100);
        addLog(result.logs, 'Kelan tarkastaja soittaa. Selvisit puhtain paperein.');
      }
    } else if (kind === 'route') {
      const unit = pick(state.crew);
      if (Math.random() < 0.65) {
        const amount = (0.15 + Math.random() * 0.6) * state.permMultiplier * helperItemMult(state);
        result.newState = earnMoneyPure(result.newState, amount);
        addLog(result.logs, `${unit.name} teki ylimääräisen palautuslenkin: ${amount.toFixed(2).replace('.', ',')} €.`);
      } else {
        result.newState.helperMult = Math.max(0.75, result.newState.helperMult * 0.96);
        addLog(result.logs, `${unit.name} jäi suustaan kiinni ja palautusreitti hidastui hetkeksi.`);
      }
    } else if (kind === 'loot') {
      // FUN PASS: rarity-weighted roll instead of flat pick.
      const it = rollLootItem(state);
      if (it) {
        result.newState.items = [...result.newState.items, it.id];
        if (it.rarity === 'legendary') {
          addLog(result.logs, `✨ HARVINAINEN LÖYTÖ! ${it.name}. ${it.desc}`);
        } else {
          addLog(result.logs, `Löysit jotain: ${it.name}. ${it.desc}`);
        }
      }
    } else if (kind === 'foundcash') {
      const amount = (0.8 + Math.random() * 2.2) * state.permMultiplier;
      result.newState = earnMoneyPure(result.newState, amount);
      addLog(result.logs, `Löysit maasta rypistyneen setelin! ${amount.toFixed(2).replace('.', ',')} € suoraan taskuun.`);
    } else if (kind === 'nicebag') {
      if (Math.random() < 0.35) {
        result.newState.beers += 1;
        addLog(result.logs, 'Vanha tuttu ojentaa yhden avaamattoman oluen: "ota tää, palautat tölkin sit."');
      } else {
        const extra = Math.floor(1 + Math.random() * 2);
        result.newState.tupakat += extra;
        addLog(result.logs, 'Vanha tuttu tuputtaa lisää tupakkaa: "ota nääkin, maksat sit joskus takas."');
      }
    } else if (kind === 'rivalsteal') {
      // FUN PASS: high maine now meaningfully protects against this —
      // being well-liked in the area means less gets stolen from you.
      // At maine 100 the chance is roughly halved vs. maine 0.
      const maineProtection = 1 - (state.maine / 100) * 0.5;
      if (state.pullot.count > 0 && Math.random() < maineProtection) {
        const lossCount = Math.max(1, Math.ceil(state.pullot.count * (0.3 + Math.random() * 0.4)));
        const lossValue = state.pullot.value * (lossCount / state.pullot.count);
        result.newState.pullot = {
          count: Math.max(0, result.newState.pullot.count - lossCount),
          value: Math.max(0, result.newState.pullot.value - lossValue),
        };
        addLog(result.logs, `Joku toinen porukka kävi läpi pussisi. Menetit ${lossCount} kpl.`);
      } else if (state.pullot.count > 0) {
        addLog(result.logs, "Joku yritti tulla pussisi kimppuun, mutta täällä tunnetaan sinut - jäi rauhaan.");
      }
    } else if (kind === "stranger") {
      if (Math.random() < 0.5) {
        const amt = (0.3 + Math.random() * 0.7) * state.permMultiplier;
        result.newState = earnMoneyPure(result.newState, amt);
        addLog(result.logs, `Outo tyyppi tarjosi rahaa - otit sen: ${amt.toFixed(2).replace('.', ',')} €.`);
      } else {
        result.newState.maine = clamp(result.newState.maine - 2, 0, 100);
        addLog(result.logs, "Kieltäydyit oudosta tarjouksesta. Maine laski hiukan.");
      }
    } else if (kind === "copscare") {
      result.newState.debuffUntil = t + 15000;
      addLog(result.logs, "Näit poliisin kaukaa ja piilouduit - tuotot heikkenivät hetkeksi.");
    }
  }

  return result;
}

// Simple automation tick (calls into perform* )
import { performDig, performBeg, performBum, performReturn } from './actions';

export function tickAutomation(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  if (actionsLocked(state)) return result;

  let current = result.newState;

  if (state.autoOwned.dig && state.autoOn.dig) {
    const r = performDig(current, true);
    current = r.newState;
  }
  if (state.autoOwned.beg && state.autoOn.beg) {
    const r = performBeg(current, true);
    current = r.newState;
  }
  if (state.autoOwned.bum && state.autoOn.bum) {
    const r = performBum(current, true);
    current = r.newState;
  }
  const area = getCurrentArea(current);
  if (state.autoOwned.return && state.autoOn.return && area.returnPoint && current.pullot.count >= capacity(current)) {
    const r = performReturn(current, true);
    current = r.newState;
  }

  result.newState = current;
  return result;
}
