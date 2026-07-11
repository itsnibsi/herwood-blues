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

import type { GameState } from './types';
import { cloneState } from './state';
import { performAction } from './actions';
import { tickVitals, tickPassiveIncome, tickCrewBattle, tickAmbientEvents, tickAutomation } from './ticks';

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
 * Run one "second" of simulation.
 * Order roughly matches the original monolithic tick order.
 */
export function runTick(state: GameState): EngineTickResult {
  let current = cloneState(state);
  const allLogs: string[] = [];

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
