/**
 * Core domain types for Herwood Blues.
 * These are derived from the original monolithic implementation to ensure
 * we can preserve exact behavior during the migration.
 *
 * Do not change numeric values, formulas, or shapes here without explicit
 * review — gameplay parity is mandatory.
 *
 * FUN PASS additions (see CHANGES.md):
 * - `streak` / `bestStreak`: consecutive-success combo system for dig.
 * - `achievements`: unlocked achievement ids, each grants a small
 *   permanent bonus once.
 * - `crew[].xp` / `crew[].level`: juoksupojat now level up from passive
 *   work instead of being static forever.
 * - `weather`: a rotating condition that shifts which areas/actions are
 *   best right now, refreshed periodically by the engine.
 * All new fields are optional on SavedState so old saves still load fine;
 * migration in save.ts fills sensible defaults.
 */

export interface Area {
  key: string;
  name: string;
  desc: string;
  keraysMod: number;
  begMod: number;
  copPerMin: number;
  unlockCost: number;
  returnPoint?: boolean;
  jamChance?: number;
  guardLines?: string[];
  guardChancePerMin?: number;
  contested?: boolean;
}

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  stat: string;
  base: number;
  growth: number;
  per: number;
  maxLvl: number;
}

export interface RecruitDef {
  id: string;
  name: string;
  blurb: string;
  bottles: number;
  coins: number;
  smokes: number;
  costTupakat: number;
  costCash: number;
  beers?: number;
  costBeers?: number;
  requireCrew?: number;
  requireAreaUnlocked?: string;
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  kind: 'dig' | 'cooldown' | 'beg' | 'bigfind' | 'crew';
  amount: number;
  rarity?: ItemRarity; // defaults to 'common' if unset (legacy items)
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  // what it rewards, applied once on unlock via applyAchievementReward
  rewardKind: 'permMultiplier' | 'maine' | 'money' | 'tupakat';
  rewardAmount: number;
}

export type WeatherKind = 'clear' | 'rain' | 'cold' | 'festival' | 'foggy';

export interface WeatherDef {
  key: WeatherKind;
  name: string;
  desc: string;
  // multiplicative modifiers applied on top of area mods
  digMod: number;
  begMod: number;
  copMod: number; // multiplies copPerMin/guardChancePerMin
}

// Runtime crew member (after hiring)
export interface CrewMember {
  id: string;
  name: string;
  bottles: number;
  coins: number;
  smokes: number;
  beers: number;
  xp?: number;    // FUN PASS: accumulated passive-work xp
  level?: number; // FUN PASS: crew member level, starts at 1
}

// Pullot (bottles in bag)
export interface Pullot {
  count: number;
  value: number;
}

// Log entry
export interface LogEntry {
  t: number;
  msg: string;
  kind?: 'info' | 'good' | 'bad' | 'levelup' | 'achievement'; // FUN PASS: for toast styling
}

// The shape we expect in localStorage (current + legacy tolerant)
export interface SavedState {
  version?: number;
  money?: number;
  tupakat?: number;
  beers?: number;
  drunkenness?: number;
  maine?: number;
  lifetimeMoney?: number;
  lastPrestigeMoney?: number;
  area?: string;
  pullot?: Pullot;
  // legacy fields handled in migration
  pantit?: number;
  kolikot?: number;
  lifetimePantit?: number;
  lastPrestigePantit?: number;
  unlockedAreas?: string[];
  upgrades?: Record<string, number>;
  autoOwned?: Record<string, boolean>;
  autoOn?: Record<string, boolean>;
  crew?: any[]; // will be normalized on load
  items?: string[];
  xp?: number;
  level?: number;
  helperMult?: number;
  permMultiplier?: number;
  uusiAlkuCount?: number;
  cooldownEnd?: Record<string, number>;
  cooldownTotal?: Record<string, number>;
  debuffUntil?: number;
  duoHeatUntil?: number;
  buffUntil?: number;
  travelUntil?: number;
  travelTarget?: string;  // for pending travel completion
  lastBattleAt?: number;
  log?: LogEntry[];
  // old experimental names
  kerays?: Pullot;
  battleMult?: number;
  nokke?: number;
  puhe?: number;
  sisu?: number;
  // FUN PASS fields (all optional for backward compat)
  streak?: number;
  bestStreak?: number;
  achievements?: string[];
  weather?: WeatherKind;
  weatherUntil?: number;
  totalDigs?: number;
  totalRecruits?: number;
}

// Core mutable game state (in-memory)
export interface GameState extends Omit<SavedState, 'crew'> {
  version: number;
  money: number;
  tupakat: number;
  beers: number;
  drunkenness: number;
  maine: number;
  lifetimeMoney: number;
  lastPrestigeMoney: number;
  area: string;
  pullot: Pullot;
  unlockedAreas: string[];
  upgrades: Record<string, number>;
  autoOwned: Record<string, boolean>;
  autoOn: Record<string, boolean>;
  crew: CrewMember[];
  items: string[];
  xp: number;
  level: number;
  helperMult: number;
  permMultiplier: number;
  uusiAlkuCount: number;
  cooldownEnd: Record<string, number>;
  cooldownTotal: Record<string, number>;
  debuffUntil: number;
  duoHeatUntil: number;
  buffUntil: number;
  travelUntil: number;
  travelTarget?: string;
  lastBattleAt: number;
  log: LogEntry[];
  // FUN PASS
  streak: number;
  bestStreak: number;
  achievements: string[];
  weather: WeatherKind;
  weatherUntil: number;
  totalDigs: number;
  totalRecruits: number;
}

// Cooldown action keys used by the game
export type ActionKey = 'dig' | 'beg' | 'bum' | 'ret' | 'beer';

export type PlayerCommand =
  | { type: 'dig' | 'beg' | 'bum' | 'beer' | 'return' }
  | { type: 'buyUpgrade'; id: string }
  | { type: 'recruit'; id: string }
  | { type: 'travel'; area: string }
  | { type: 'unlockArea'; area: string }
  | { type: 'prestige' }
  | { type: 'resolveFullBottle'; choice: 'drink' | 'keep' }
  | { type: 'toggleAuto'; key: 'dig' | 'beg' | 'bum' | 'return'; on: boolean };
