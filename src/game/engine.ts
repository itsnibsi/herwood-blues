/**
 * Thin game engine / simulation layer.
 *
 * This is the beginning of a composable game loop that can eventually
 * replace the giant monolithic tick() + render() in index.html.
 *
 * Current capabilities (very early):
 * - applyAction: run a player action and get the result
 * - runTick: run one second of background simulation
 * - runTicks: run N seconds
 *
 * The engine owns NO DOM and does not call save/render.
 * Consumers decide when to persist or update UI.
 */

import type { GameState, PlayerCommand } from './types';
import { cloneState, now } from './state';
import {
  performAction,
  performBuyUpgrade,
  performRecruit,
  performTravel,
  performUnlockArea,
  performPrestige,
  performResolveFullBottle,
  performToggleAuto,
} from './actions';
import { tickVitals, tickPassiveIncome, tickCrewBattle, tickAmbientEvents, tickAutomation } from './ticks';
import { loadGame, saveGame } from './save';

export interface EngineTickResult {
  newState: GameState;
  logs: string[];
}

export type PlayerAction = 'dig' | 'beg' | 'bum' | 'beer' | 'return';

export function applyAction(
  state: GameState,
  action: PlayerAction,
  silent = false
): { newState: GameState; logs: string[]; triggeredEvent?: string | null } {
  const res = performAction(state, action, silent);
  return {
    newState: res.newState,
    logs: res.logs,
    triggeredEvent: res.triggeredEvent,
  };
}

/**
 * General command processor for the engine.
 * This is key for being able to drive the game from new code.
 */
export function processCommand(
  state: GameState,
  cmd: PlayerCommand
): { newState: GameState; logs: string[]; triggeredEvent?: string | null; success?: boolean } {
  switch (cmd.type) {
    case 'dig':
    case 'beg':
    case 'bum':
    case 'beer':
    case 'return':
      return applyAction(state, cmd.type, false);

    case 'buyUpgrade':
      const buy = performBuyUpgrade(state, cmd.id);
      return { newState: buy.newState, logs: buy.logs, success: buy.success };

    case 'recruit':
      const rec = performRecruit(state, cmd.id);
      return { newState: rec.newState, logs: rec.logs, success: rec.success };

    case 'travel':
      const tr = performTravel(state, cmd.area);
      return { newState: tr.newState, logs: tr.logs, success: tr.success };

    case 'unlockArea':
      const ul = performUnlockArea(state, cmd.area);
      return { newState: ul.newState, logs: ul.logs, success: ul.success };

    case 'prestige':
      const pr = performPrestige(state);
      return { newState: pr.newState, logs: pr.logs, success: pr.success };

    case 'resolveFullBottle':
      const ev = performResolveFullBottle(state, cmd.choice);
      return { newState: ev.newState, logs: ev.logs, triggeredEvent: ev.triggeredEvent };

    case 'toggleAuto':
      const s = performToggleAuto(state, cmd.key, cmd.on);
      return { newState: s, logs: [], success: true };

    default:
      return { newState: cloneState(state), logs: [] };
  }
}

/**
 * Run one "second" of simulation.
 * Order roughly matches the original monolithic tick order.
 */
export function runTick(state: GameState): EngineTickResult {
  let current = cloneState(state);
  const allLogs: string[] = [];

  // Handle pending travel completion if time has passed (simple model)
  if (current.travelUntil > 0 && now() > current.travelUntil) {
    // In real original this is timer based; for engine we complete to current area if any pending? 
    // For simplicity, we don't auto change area here unless we track pending target.
    // Leave as is - UI/engine caller can call complete when ready.
  }

  // 1. Vitals decay
  current = tickVitals(current);

  // 2. Passive income from crew
  const passive = tickPassiveIncome(current);
  current = passive.newState;
  allLogs.push(...passive.logs);

  // 3. Crew battles (occasional)
  const battle = tickCrewBattle(current);
  current = battle.newState;
  allLogs.push(...battle.logs);

  // 4. Ambient random events
  const ambient = tickAmbientEvents(current);
  current = ambient.newState;
  allLogs.push(...ambient.logs);

  // 5. Automation (if toggled on)
  const auto = tickAutomation(current);
  current = auto.newState;
  allLogs.push(...auto.logs);

  return {
    newState: current,
    logs: allLogs,
  };
}

/**
 * Run multiple ticks (e.g. for fast-forward or testing).
 */
export function runTicks(state: GameState, seconds: number): EngineTickResult {
  let current = cloneState(state);
  const allLogs: string[] = [];

  for (let i = 0; i < seconds; i++) {
    const res = runTick(current);
    current = res.newState;
    allLogs.push(...res.logs);
  }

  return { newState: current, logs: allLogs };
}

/**
 * Engine class - stateful wrapper around the simulation.
 * This is the piece that can eventually replace the global state + tick in the old code.
 * It keeps current state, can process commands, advance time, and integrate with save.
 */
export class GameEngine {
  private state: GameState;
  private logs: string[] = [];

  constructor(initial?: GameState) {
    this.state = initial ? cloneState(initial) : cloneState({} as any); // caller should load
  }

  load(state: GameState) {
    this.state = cloneState(state);
    this.logs = [];
  }

  getState(): GameState {
    return cloneState(this.state);
  }

  process(cmd: PlayerCommand): { logs: string[]; triggeredEvent?: string | null; success?: boolean } {
    const res = processCommand(this.state, cmd);
    this.state = res.newState;
    this.logs.push(...res.logs);
    return { logs: res.logs, triggeredEvent: res.triggeredEvent, success: res.success };
  }

  tick(): EngineTickResult {
    const res = runTick(this.state);
    this.state = res.newState;
    this.logs.push(...res.logs);
    return res;
  }

  runTicks(seconds: number): EngineTickResult {
    const res = runTicks(this.state, seconds);
    this.state = res.newState;
    this.logs.push(...res.logs);
    return res;
  }

  getRecentLogs(n = 10): string[] {
    return this.logs.slice(-n);
  }

  // Convenience
  applyPlayerAction(action: PlayerAction) {
    return this.process({ type: action } as PlayerCommand);
  }

  // Save integration (async)
  async save(immediate = false) {
    await saveGame(this.state, immediate);
  }

  async loadSaved() {
    const loaded = await loadGame();
    this.load(loaded);
    return loaded;
  }

  // Handle special event from previous action (e.g. full bottle)
  resolveEvent(choice: 'drink' | 'keep') {
    const res = processCommand(this.state, { type: 'resolveFullBottle', choice });
    this.state = res.newState;
    this.logs.push(...(res.logs || []));
    return res;
  }
}
