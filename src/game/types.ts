/**
 * Core domain types for Herwood Blues.
 * These are derived from the original monolithic implementation to ensure
 * we can preserve exact behavior during the migration.
 *
 * Do not change numeric values, formulas, or shapes here without explicit
 * review — gameplay parity is mandatory.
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

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  kind: 'dig' | 'cooldown' | 'beg' | 'bigfind' | 'crew';
  amount: number;
}

// Runtime crew member (after hiring)
export interface CrewMember {
  id: string;
  name: string;
  bottles: number;
  coins: number;
  smokes: number;
  beers: number;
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
