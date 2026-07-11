/**
 * Tick systems extracted as pure(ish) functions.
 *
 * These represent the "background" simulation that used to live in the monolithic tick().
 * They return a new state + logs when changes occur.
 *
 * The goal is to allow the future engine to compose:
 *   state = tickVitals(state)
 *   state = tickPassiveIncome(state)
 *   ... etc.
 */

import type { GameState } from './types';
import { cloneState, now, clamp, earnMoneyPure, helperItemMult, getCurrentArea, actionsLocked, capacity } from './state';
import { pick } from './state';
import { COP_LINES, DEFAULT_GUARD_LINES, RIVALS, ITEMS_POOL } from './data';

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

export function tickPassiveIncome(state: GameState): TickResult {
  const result: TickResult = { newState: cloneState(state), logs: [] };

  if (state.crew.length === 0) {
    return result;
  }

  const mult = helperItemMult(state) * state.permMultiplier * state.helperMult;
  const bottlePower = state.crew.reduce((s, c) => s + c.bottles, 0);
  const coinPower = state.crew.reduce((s, c) => s + c.coins, 0);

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
    (s, c) => s + c.bottles + c.coins + c.smokes * 2 + (c.beers || 0) * 3,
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
    // xpGain would be called in real loop; here we just note it happened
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
      "Vinkki: Avaa uusia alueita kun sinulla on tarpeeksi rahaa seuraavaan."
    ];
    addLog(result.logs, pick(hints));
    return result;
  }

  // Note: In the modular future we will pass modalOpen and other UI state in.
  // For now we simulate the core random events.

  const area = getCurrentArea(state);
  const t = now();

  // Police
  const copChance = (area.copPerMin || 0) / 60;
  if (Math.random() < copChance) {
    result.newState.debuffUntil = t + 8000;
    result.newState.maine = clamp(result.newState.maine - 1, 0, 100);
    addLog(result.logs, pick(COP_LINES));
    return result;
  }

  // Guard heat
  const guardChance = (area.guardChancePerMin || 0.25) / 60;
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
      const notOwned = ITEMS_POOL.filter(it => !state.items.includes(it.id));
      if (notOwned.length > 0) {
        const it = pick(notOwned);
        result.newState.items = [...result.newState.items, it.id];
        addLog(result.logs, `Löysit jotain: ${it.name}. ${it.desc}`);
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
      if (state.pullot.count > 0) {
        const lossCount = Math.max(1, Math.ceil(state.pullot.count * (0.3 + Math.random() * 0.4)));
        const lossValue = state.pullot.value * (lossCount / state.pullot.count);
        result.newState.pullot = {
          count: Math.max(0, result.newState.pullot.count - lossCount),
          value: Math.max(0, result.newState.pullot.value - lossValue),
        };
        addLog(result.logs, `Joku toinen porukka kävi läpi pussisi. Menetit ${lossCount} kpl.`);
      }
    } else if (kind === "stranger") {
      // More event variety with visible "choice" flavor in log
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
