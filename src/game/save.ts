/**
 * Save / Load / Migration module.
 *
 * Responsibilities:
 * - Storage abstraction (localStorage + optional window.storage for special envs)
 * - Save with debounced timer
 * - Load with full backwards-compatibility migration
 * - Explicit version field (per DECISIONS.md)
 * - Pre-migration backup of raw save when needed
 *
 * FUN PASS: migration now fills sensible defaults for all new fields
 * (streak, bestStreak, achievements, weather, weatherUntil, totalDigs,
 * totalRecruits) so existing saves load cleanly with no crashes and no
 * retroactive achievement spam. Crew members from old saves get
 * xp:0/level:1 filled in.
 */

import type { GameState } from './types';
import { createDefaultState, cloneState } from './state';
import { AREAS, AREA_ORDER } from './data';

const SAVE_KEY = "herwood-save";
const LEGACY_SAVE_KEY = "save"; // early build key
const MIGRATION_BACKUP_KEY = "herwood-save-before-money-v2";

type StorageValue = string | null;

async function storageSet(key: string, value: string): Promise<void> {
  if (typeof window !== 'undefined' &&
      (window as any).storage &&
      typeof (window as any).storage.set === 'function') {
    try {
      await (window as any).storage.set(key, value, false);
      return;
    } catch (e) {
      /* fall through to localStorage */
    }
  }
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* storage unavailable */
  }
}

async function storageGetValue(key: string): Promise<StorageValue> {
  if (typeof window !== 'undefined' &&
      (window as any).storage &&
      typeof (window as any).storage.get === 'function') {
    try {
      const r = await (window as any).storage.get(key, false);
      if (r) return r.value ?? null;
    } catch (e) {
      /* fall through */
    }
  }
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

async function storageDelete(key: string): Promise<void> {
  if (typeof window !== 'undefined' &&
      (window as any).storage &&
      typeof (window as any).storage.delete === 'function') {
    try { await (window as any).storage.delete(key, false); } catch (e) { /* ignore */ }
  }
  try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
}

// --------------------------- Migration ---------------------------

/**
 * Applies all known legacy migrations and returns a normalized GameState.
 * Always starts from a clone of DEFAULT_STATE then overlays + fixes.
 */
export async function migrateAndNormalize(raw: any): Promise<GameState> {
  const base = createDefaultState();

  // Detect whether we need to take a raw backup of the old save
  const hasModernMoney = typeof raw.money === 'number';
  const hasUnlockedAreas = Array.isArray(raw.unlockedAreas);
  const needsMoneyMigration = !hasModernMoney || !hasUnlockedAreas;

  if (needsMoneyMigration) {
    const existingBackup = await storageGetValue(MIGRATION_BACKUP_KEY);
    if (!existingBackup) {
      try {
        await storageSet(MIGRATION_BACKUP_KEY, JSON.stringify(raw));
      } catch (e) { /* best effort */ }
    }
  }

  // Start with merged shape
  const merged: any = { ...base, ...raw };

  // Money migration (pantit + kolikot)
  if (typeof raw.money === 'number') {
    merged.money = raw.money;
  } else {
    merged.money = (raw.pantit || 0) + (raw.kolikot || 0);
  }

  // Lifetime
  if (typeof raw.lifetimeMoney === 'number') {
    merged.lifetimeMoney = raw.lifetimeMoney;
  } else {
    merged.lifetimeMoney = Math.max(raw.lifetimePantit || 0, merged.money);
  }

  // Last prestige
  if (typeof raw.lastPrestigeMoney === 'number') {
    merged.lastPrestigeMoney = raw.lastPrestigeMoney;
  } else {
    merged.lastPrestigeMoney = raw.lastPrestigePantit || 0;
  }

  merged.beers = raw.beers || 0;
  merged.drunkenness = raw.drunkenness || 0;
  merged.helperMult = raw.helperMult || raw.battleMult || 1;

  // pullot / legacy kerays
  merged.pullot = {
    count: 0,
    value: 0,
    ...(raw.pullot || raw.kerays || {})
  };

  // Upgrades + autos (with defaults)
  merged.upgrades = {
    karry: 0, kyltti: 0, pipo: 0, silma: 0, crewslot: 0,
    ...(raw.upgrades || {})
  };
  merged.autoOwned = {
    dig: false, beg: false, bum: false, return: false,
    ...(raw.autoOwned || {})
  };
  merged.autoOn = {
    dig: false, beg: false, bum: false, return: false,
    ...(raw.autoOn || {})
  };

  // Unlocked areas (filter to known + ensure duo)
  if (Array.isArray(raw.unlockedAreas)) {
    merged.unlockedAreas = raw.unlockedAreas.filter((k: string) => AREAS[k]);
  } else {
    // legacy heuristic
    const lifetimeForUnlock = raw.lifetimePantit || merged.lifetimeMoney || 0;
    merged.unlockedAreas = AREA_ORDER.filter(
      key => (AREAS[key]?.unlockCost ?? Infinity) <= lifetimeForUnlock
    );
  }
  if (!merged.unlockedAreas.includes("duo")) {
    merged.unlockedAreas.unshift("duo");
  }

  // Crew migration (old fields: nokke, puhe, sisu). FUN PASS: also fills
  // in xp/level defaults for crew members from saves that predate crew
  // leveling.
  merged.crew = (raw.crew || []).map((c: any) => {
    if (typeof c.bottles === 'number') {
      return {
        ...c,
        xp: typeof c.xp === 'number' ? c.xp : 0,
        level: typeof c.level === 'number' ? c.level : 1,
      };
    }
    return {
      id: c.id,
      name: c.name,
      bottles: c.nokke || 1,
      coins: c.puhe || 1,
      smokes: Math.max(0, Math.round((c.sisu || 0) / 5)),
      beers: 0,
      xp: 0,
      level: 1,
    };
  });

  // Reset transient timers on load (as original)
  merged.debuffUntil = 0;
  merged.duoHeatUntil = 0;
  merged.travelUntil = 0;
  merged.cooldownEnd = { dig: 0, beg: 0, bum: 0, ret: 0, beer: 0 };

  // Area rename + validation
  if (merged.area === "ranta") merged.area = "ibiza";
  if (!AREAS[merged.area]) merged.area = "duo";
  if (!merged.unlockedAreas.includes(merged.area)) merged.area = "duo";

  // FUN PASS: default new fields for saves that predate them. Deliberately
  // NOT retroactively unlocking achievements here — a returning player's
  // achievement list starts empty and they earn them going forward, which
  // is simpler and avoids weird one-time reward floods on migration.
  merged.streak = typeof raw.streak === 'number' ? raw.streak : 0;
  merged.bestStreak = typeof raw.bestStreak === 'number' ? raw.bestStreak : 0;
  merged.achievements = Array.isArray(raw.achievements) ? raw.achievements : [];
  merged.weather = typeof raw.weather === 'string' ? raw.weather : 'clear';
  merged.weatherUntil = typeof raw.weatherUntil === 'number' ? raw.weatherUntil : 0;
  merged.totalDigs = typeof raw.totalDigs === 'number' ? raw.totalDigs : 0;
  merged.totalRecruits = typeof raw.totalRecruits === 'number' ? raw.totalRecruits : merged.crew.length;

  // Ensure version
  merged.version = typeof raw.version === 'number' ? raw.version : 1;

  // Final clone to guarantee shape
  return cloneState(merged as GameState);
}

// --------------------------- Public API ---------------------------

let saveTimer: ReturnType<typeof setTimeout> | null = null;

export async function saveGame(state: GameState, immediate = false): Promise<void> {
  const serialized = JSON.stringify(state);

  if (immediate) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    await storageSet(SAVE_KEY, serialized);
    return;
  }

  if (saveTimer) return;
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    await storageSet(SAVE_KEY, serialized);
  }, 4000);
}

export async function loadGame(): Promise<GameState> {
  try {
    let value = await storageGetValue(SAVE_KEY);
    if (!value) value = await storageGetValue(LEGACY_SAVE_KEY);

    if (value) {
      const loaded = JSON.parse(value);
      return await migrateAndNormalize(loaded);
    }
  } catch (e) {
    // no save or corrupted — fall through to default
  }
  return createDefaultState();
}

export async function hardReset(): Promise<GameState> {
  const fresh = createDefaultState();
  await storageDelete(SAVE_KEY);
  await storageDelete(LEGACY_SAVE_KEY);
  // Note: we intentionally do NOT delete the migration backup
  return fresh;
}

export const SAVE_KEYS = {
  SAVE_KEY,
  LEGACY_SAVE_KEY,
  MIGRATION_BACKUP_KEY
} as const;
