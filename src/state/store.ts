import type { InstrumentTimbre } from '../audio/synth';
import type { IntervalDirection, ModeKey, ProgressionTier } from '../theory/music';

export type AppMode = 'intervals' | 'progressions' | 'chords' | 'degrees' | 'sandbox';
export type ThemeMode = 'light' | 'dark';

export interface ItemStat {
  correct: number;
  attempts: number;
  recentMisses: number;
}

export interface PersistedState {
  theme: ThemeMode;
  timbre: InstrumentTimbre;
  volume: number;
  bpm: number;
  autoAdvance: boolean;
  adaptiveMode: boolean;
  showMnemonics: boolean;

  // Interval settings
  intervalIds: string[];
  intervalDirection: IntervalDirection;

  // Progression settings
  progKey: string; // 'random' or KeySignature.id
  progMode: ModeKey;
  progTier: ProgressionTier;
  progLength: number;
  progStartTonic: boolean;
  progTonicCue: boolean;
  progFamousOnly: boolean;
  progLabelMode: 'roman' | 'names';

  // Chord quality settings
  chordIds: string[];
  chordPlayback: 'strum' | 'arpeggio' | 'block';
  chordInversions: boolean;

  // Scale degree settings
  degreeKey: string;
  degreeChromatic: boolean;
  degreeLabelMode: 'numbers' | 'solfege';
  degreePlayResolution: boolean;

  // Stats
  streak: number;
  bestStreak: number;
  totalCorrect: number;
  totalAttempts: number;
  mastery: Record<string, ItemStat>; // keyed by e.g. "interval:P5", "chord:maj7", "prog:V7", "degree:4"
}

const STORAGE_KEY = 'resonance_ear_state_v1';

export const DEFAULT_STATE: PersistedState = {
  theme: 'light',
  timbre: 'piano',
  volume: 0.72,
  bpm: 92,
  autoAdvance: false,
  adaptiveMode: true,
  showMnemonics: true,

  intervalIds: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'],
  intervalDirection: 'ascending',

  progKey: 'C',
  progMode: 'major',
  progTier: 'foundations',
  progLength: 4,
  progStartTonic: true,
  progTonicCue: true,
  progFamousOnly: false,
  progLabelMode: 'roman',

  chordIds: ['maj', 'min', 'dim', 'aug', 'maj7', 'dom7', 'min7'],
  chordPlayback: 'strum',
  chordInversions: false,

  degreeKey: 'C',
  degreeChromatic: false,
  degreeLabelMode: 'solfege',
  degreePlayResolution: true,

  streak: 0,
  bestStreak: 0,
  totalCorrect: 0,
  totalAttempts: 0,
  mastery: {},
};

export function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      return { ...DEFAULT_STATE, theme: prefersDark ? 'dark' : 'light' };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      mastery: { ...(parsed.mastery ?? {}) },
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordResult(state: PersistedState, masteryKey: string, isCorrect: boolean): void {
  state.totalAttempts += 1;
  if (isCorrect) {
    state.totalCorrect += 1;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
  } else {
    state.streak = 0;
  }

  const prev = state.mastery[masteryKey] ?? { correct: 0, attempts: 0, recentMisses: 0 };
  prev.attempts += 1;
  if (isCorrect) {
    prev.correct += 1;
    prev.recentMisses = Math.max(0, prev.recentMisses - 1);
  } else {
    prev.recentMisses = Math.min(5, prev.recentMisses + 2);
  }
  state.mastery[masteryKey] = prev;
  saveState(state);
}

/**
 * Adaptive weighted picker: items with lower accuracy or recent misses are drawn more often.
 */
export function pickAdaptive<T extends { id: string }>(
  items: T[],
  prefix: string,
  state: PersistedState,
): T {
  if (!state.adaptiveMode || items.length <= 1) {
    return items[Math.floor(Math.random() * items.length)];
  }
  const weights = items.map((item) => {
    const stat = state.mastery[`${prefix}:${item.id}`];
    if (!stat || stat.attempts === 0) return 3; // Slight boost for unseen items
    const acc = stat.correct / stat.attempts;
    const missBoost = stat.recentMisses * 1.4;
    return Math.max(1, 1 + (1 - acc) * 4 + missBoost);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function getWeakItems(state: PersistedState, prefix: string, limit = 5): Array<{ id: string; acc: number; attempts: number }> {
  const out: Array<{ id: string; acc: number; attempts: number }> = [];
  for (const [key, stat] of Object.entries(state.mastery)) {
    if (!key.startsWith(`${prefix}:`) || stat.attempts < 2) continue;
    const acc = stat.correct / stat.attempts;
    if (acc < 0.85) {
      out.push({ id: key.slice(prefix.length + 1), acc, attempts: stat.attempts });
    }
  }
  return out.sort((a, b) => a.acc - b.acc).slice(0, limit);
}
