export type ModeKey = 'major' | 'minor';

export interface KeySignature {
  id: string;
  label: string;
  pitchClass: number; // 0 = C ... 11 = B
  preferFlats: boolean;
}

export const KEYS: KeySignature[] = [
  { id: 'C', label: 'C', pitchClass: 0, preferFlats: false },
  { id: 'Db', label: 'D♭', pitchClass: 1, preferFlats: true },
  { id: 'D', label: 'D', pitchClass: 2, preferFlats: false },
  { id: 'Eb', label: 'E♭', pitchClass: 3, preferFlats: true },
  { id: 'E', label: 'E', pitchClass: 4, preferFlats: false },
  { id: 'F', label: 'F', pitchClass: 5, preferFlats: true },
  { id: 'Gb', label: 'F♯ / G♭', pitchClass: 6, preferFlats: true },
  { id: 'G', label: 'G', pitchClass: 7, preferFlats: false },
  { id: 'Ab', label: 'A♭', pitchClass: 8, preferFlats: true },
  { id: 'A', label: 'A', pitchClass: 9, preferFlats: false },
  { id: 'Bb', label: 'B♭', pitchClass: 10, preferFlats: true },
  { id: 'B', label: 'B', pitchClass: 11, preferFlats: false },
];

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToNoteName(midi: number, preferFlats = false, includeOctave = true): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = preferFlats ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
  return includeOctave ? `${name}${octave}` : name;
}

export function pitchClassName(pc: number, preferFlats = false): string {
  const norm = ((pc % 12) + 12) % 12;
  return preferFlats ? FLAT_NAMES[norm] : SHARP_NAMES[norm];
}

export function getKeyById(id: string): KeySignature {
  return KEYS.find((k) => k.id === id) ?? KEYS[0];
}

// ============================================================================
// INTERVALS
// ============================================================================

export interface IntervalDef {
  id: string;
  shortName: string;
  name: string;
  semitones: number;
  compound: boolean;
  ascMnemonic: string;
  descMnemonic: string;
  quality: 'perfect' | 'major' | 'minor' | 'tritone';
}

export const INTERVALS: IntervalDef[] = [
  {
    id: 'm2',
    shortName: 'm2',
    name: 'Minor 2nd',
    semitones: 1,
    compound: false,
    ascMnemonic: 'Jaws Theme / Pink Panther',
    descMnemonic: 'Für Elise / Joy to the World',
    quality: 'minor',
  },
  {
    id: 'M2',
    shortName: 'M2',
    name: 'Major 2nd',
    semitones: 2,
    compound: false,
    ascMnemonic: 'Happy Birthday / Frère Jacques',
    descMnemonic: 'Three Blind Mice / Mary Had a Little Lamb',
    quality: 'major',
  },
  {
    id: 'm3',
    shortName: 'm3',
    name: 'Minor 3rd',
    semitones: 3,
    compound: false,
    ascMnemonic: 'Greensleeves / Seven Nation Army',
    descMnemonic: 'Hey Jude / Frosty the Snowman',
    quality: 'minor',
  },
  {
    id: 'M3',
    shortName: 'M3',
    name: 'Major 3rd',
    semitones: 4,
    compound: false,
    ascMnemonic: 'When the Saints Go Marching In / Kumbaya',
    descMnemonic: "Beethoven's 5th / Swing Low, Sweet Chariot",
    quality: 'major',
  },
  {
    id: 'P4',
    shortName: 'P4',
    name: 'Perfect 4th',
    semitones: 5,
    compound: false,
    ascMnemonic: 'Here Comes the Bride / Amazing Grace',
    descMnemonic: "Eine Kleine Nachtmusik / O Come All Ye Faithful",
    quality: 'perfect',
  },
  {
    id: 'TT',
    shortName: 'TT',
    name: 'Tritone (Aug 4 / Dim 5)',
    semitones: 6,
    compound: false,
    ascMnemonic: 'The Simpsons / Maria (West Side Story)',
    descMnemonic: 'Blue Seven / YYZ',
    quality: 'tritone',
  },
  {
    id: 'P5',
    shortName: 'P5',
    name: 'Perfect 5th',
    semitones: 7,
    compound: false,
    ascMnemonic: 'Star Wars / Twinkle, Twinkle Little Star',
    descMnemonic: 'Flintstones Theme / Minuet in G',
    quality: 'perfect',
  },
  {
    id: 'm6',
    shortName: 'm6',
    name: 'Minor 6th',
    semitones: 8,
    compound: false,
    ascMnemonic: 'The Entertainer (leap) / In My Life',
    descMnemonic: 'Love Story Theme / Please Don’t Go',
    quality: 'minor',
  },
  {
    id: 'M6',
    shortName: 'M6',
    name: 'Major 6th',
    semitones: 9,
    compound: false,
    ascMnemonic: 'My Bonnie Lies Over the Ocean / NBC Chimes',
    descMnemonic: 'Nobody Knows the Trouble I’ve Seen / Music of the Night',
    quality: 'major',
  },
  {
    id: 'm7',
    shortName: 'm7',
    name: 'Minor 7th',
    semitones: 10,
    compound: false,
    ascMnemonic: 'Star Trek Theme / Somewhere (West Side Story)',
    descMnemonic: 'Watermelon Man / An American in Paris',
    quality: 'minor',
  },
  {
    id: 'M7',
    shortName: 'M7',
    name: 'Major 7th',
    semitones: 11,
    compound: false,
    ascMnemonic: 'Take On Me / Somewhere Over the Rainbow (1→3)',
    descMnemonic: 'I Love You (Cole Porter)',
    quality: 'major',
  },
  {
    id: 'P8',
    shortName: 'P8',
    name: 'Perfect Octave',
    semitones: 12,
    compound: false,
    ascMnemonic: 'Somewhere Over the Rainbow / Singing in the Rain',
    descMnemonic: 'Willow Weep for Me / There’s No Business Like Show Business',
    quality: 'perfect',
  },
  {
    id: 'm9',
    shortName: 'm9',
    name: 'Minor 9th',
    semitones: 13,
    compound: true,
    ascMnemonic: 'Octave + minor 2nd (tense jazz color)',
    descMnemonic: 'Octave + minor 2nd descending',
    quality: 'minor',
  },
  {
    id: 'M9',
    shortName: 'M9',
    name: 'Major 9th',
    semitones: 14,
    compound: true,
    ascMnemonic: 'Octave + major 2nd (open, lush add9)',
    descMnemonic: 'Octave + major 2nd descending',
    quality: 'major',
  },
  {
    id: 'm10',
    shortName: 'm10',
    name: 'Minor 10th',
    semitones: 15,
    compound: true,
    ascMnemonic: 'Octave + minor 3rd (wide minor warmth)',
    descMnemonic: 'Octave + minor 3rd descending',
    quality: 'minor',
  },
  {
    id: 'M10',
    shortName: 'M10',
    name: 'Major 10th',
    semitones: 16,
    compound: true,
    ascMnemonic: 'Octave + major 3rd (piano stride bass-to-top)',
    descMnemonic: 'Octave + major 3rd descending',
    quality: 'major',
  },
];

export const INTERVAL_PRESETS: Record<string, { label: string; ids: string[] }> = {
  beginner: {
    label: 'Foundations',
    ids: ['M2', 'm3', 'M3', 'P4', 'P5', 'P8'],
  },
  diatonic: {
    label: 'Major Scale',
    ids: ['M2', 'M3', 'P4', 'P5', 'M6', 'M7', 'P8'],
  },
  allSimple: {
    label: 'All Simple (m2–P8)',
    ids: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'],
  },
  tricky: {
    label: 'Tricky Pairs',
    ids: ['m2', 'M2', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7'],
  },
  compound: {
    label: 'With Compound (9th–10th)',
    ids: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8', 'm9', 'M9', 'm10', 'M10'],
  },
};

export type IntervalDirection = 'ascending' | 'descending' | 'harmonic' | 'mixed';

export interface IntervalQuestion {
  interval: IntervalDef;
  rootMidi: number;
  targetMidi: number;
  direction: 'ascending' | 'descending' | 'harmonic';
  preferFlats: boolean;
}

export function generateIntervalQuestion(
  allowedIds: string[],
  directionPref: IntervalDirection,
  pickFn: <T extends { id: string }>(items: T[]) => T,
): IntervalQuestion {
  const pool = INTERVALS.filter((i) => allowedIds.includes(i.id));
  const interval = pickFn(pool.length > 0 ? pool : INTERVALS.slice(0, 12));

  const dir: 'ascending' | 'descending' | 'harmonic' =
    directionPref === 'mixed'
      ? (['ascending', 'descending', 'harmonic'] as const)[Math.floor(Math.random() * 3)]
      : directionPref;

  let rootMidi: number;
  let targetMidi: number;

  if (dir === 'descending') {
    // Keep within C3 (48) .. C6 (84), mostly C4..G5
    const minRoot = 48 + interval.semitones;
    const maxRoot = 79;
    rootMidi = randomInt(Math.max(55, minRoot), Math.max(Math.max(55, minRoot), maxRoot));
    targetMidi = rootMidi - interval.semitones;
  } else {
    const maxRoot = Math.min(72, 84 - interval.semitones);
    rootMidi = randomInt(50, Math.max(50, maxRoot));
    targetMidi = rootMidi + interval.semitones;
  }

  const preferFlats = [1, 3, 5, 8, 10].includes(rootMidi % 12);
  return { interval, rootMidi, targetMidi, direction: dir, preferFlats };
}

// ============================================================================
// CHORD QUALITIES
// ============================================================================

export interface ChordQualityDef {
  id: string;
  symbol: string;
  name: string;
  intervals: number[]; // semitones from root
  tier: 'triads' | 'suspended' | 'sevenths';
  formula: string;
}

export const CHORD_QUALITIES: ChordQualityDef[] = [
  { id: 'maj', symbol: 'Maj', name: 'Major Triad', intervals: [0, 4, 7], tier: 'triads', formula: '1 – 3 – 5' },
  { id: 'min', symbol: 'Min', name: 'Minor Triad', intervals: [0, 3, 7], tier: 'triads', formula: '1 – ♭3 – 5' },
  { id: 'dim', symbol: 'Dim', name: 'Diminished Triad', intervals: [0, 3, 6], tier: 'triads', formula: '1 – ♭3 – ♭5' },
  { id: 'aug', symbol: 'Aug', name: 'Augmented Triad', intervals: [0, 4, 8], tier: 'triads', formula: '1 – 3 – ♯5' },
  { id: 'sus2', symbol: 'Sus2', name: 'Suspended 2nd', intervals: [0, 2, 7], tier: 'suspended', formula: '1 – 2 – 5' },
  { id: 'sus4', symbol: 'Sus4', name: 'Suspended 4th', intervals: [0, 5, 7], tier: 'suspended', formula: '1 – 4 – 5' },
  { id: 'maj7', symbol: 'Maj7', name: 'Major 7th', intervals: [0, 4, 7, 11], tier: 'sevenths', formula: '1 – 3 – 5 – 7' },
  { id: 'dom7', symbol: '7', name: 'Dominant 7th', intervals: [0, 4, 7, 10], tier: 'sevenths', formula: '1 – 3 – 5 – ♭7' },
  { id: 'min7', symbol: 'm7', name: 'Minor 7th', intervals: [0, 3, 7, 10], tier: 'sevenths', formula: '1 – ♭3 – 5 – ♭7' },
  { id: 'm7b5', symbol: 'ø7', name: 'Half-Diminished 7th', intervals: [0, 3, 6, 10], tier: 'sevenths', formula: '1 – ♭3 – ♭5 – ♭7' },
  { id: 'dim7', symbol: '°7', name: 'Diminished 7th', intervals: [0, 3, 6, 9], tier: 'sevenths', formula: '1 – ♭3 – ♭5 – 𝄫7' },
];

export const CHORD_PRESETS: Record<string, { label: string; ids: string[] }> = {
  triads: { label: 'Triads', ids: ['maj', 'min', 'dim', 'aug'] },
  triadsSus: { label: 'Triads + Sus', ids: ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4'] },
  sevenths: { label: '7th Chords', ids: ['maj7', 'dom7', 'min7', 'm7b5', 'dim7'] },
  all: { label: 'All Qualities', ids: CHORD_QUALITIES.map((c) => c.id) },
};

export interface ChordQualityQuestion {
  quality: ChordQualityDef;
  rootMidi: number;
  inversion: number; // 0 = root, 1 = 1st, 2 = 2nd
  notes: number[];
  preferFlats: boolean;
}

export function buildChordNotes(rootMidi: number, intervals: number[], inversion = 0): number[] {
  const notes = intervals.map((i) => rootMidi + i);
  const inv = inversion % notes.length;
  for (let i = 0; i < inv; i++) {
    const low = notes.shift()!;
    notes.push(low + 12);
  }
  return notes.sort((a, b) => a - b);
}

export function generateChordQualityQuestion(
  allowedIds: string[],
  allowInversions: boolean,
  pickFn: <T extends { id: string }>(items: T[]) => T,
): ChordQualityQuestion {
  const pool = CHORD_QUALITIES.filter((c) => allowedIds.includes(c.id));
  const quality = pickFn(pool.length > 0 ? pool : CHORD_QUALITIES.slice(0, 4));
  const rootMidi = randomInt(52, 67); // E3 .. G4
  const maxInv = allowInversions ? Math.min(2, quality.intervals.length - 1) : 0;
  const inversion = allowInversions ? randomInt(0, maxInv) : 0;
  const notes = buildChordNotes(rootMidi, quality.intervals, inversion);
  const preferFlats = [1, 3, 5, 8, 10].includes(rootMidi % 12);
  return { quality, rootMidi, inversion, notes, preferFlats };
}

// ============================================================================
// CHORD PROGRESSIONS & VOICE LEADING
// ============================================================================

export type ProgressionTier = 'foundations' | 'diatonic' | 'extended';

export interface RomanChordDef {
  id: string; // e.g. "I", "vi", "V7", "bVII"
  roman: string;
  degreeOffset: number; // semitones above key tonic
  intervals: number[]; // chord tones from chord root
  qualitySuffix: string; // "", "m", "°", "7", "maj7", "m7"
  functionGroup: 'tonic' | 'subdominant' | 'dominant' | 'borrowed';
  tiers: ProgressionTier[];
}

export const MAJOR_CHORDS: RomanChordDef[] = [
  { id: 'I', roman: 'I', degreeOffset: 0, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'tonic', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'ii', roman: 'ii', degreeOffset: 2, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'subdominant', tiers: ['diatonic', 'extended'] },
  { id: 'iii', roman: 'iii', degreeOffset: 4, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'tonic', tiers: ['diatonic', 'extended'] },
  { id: 'IV', roman: 'IV', degreeOffset: 5, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'subdominant', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'V', roman: 'V', degreeOffset: 7, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'dominant', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'vi', roman: 'vi', degreeOffset: 9, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'tonic', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'viio', roman: 'vii°', degreeOffset: 11, intervals: [0, 3, 6], qualitySuffix: '°', functionGroup: 'dominant', tiers: ['diatonic', 'extended'] },
  // Extended / Pop & Jazz
  { id: 'V7', roman: 'V7', degreeOffset: 7, intervals: [0, 4, 7, 10], qualitySuffix: '7', functionGroup: 'dominant', tiers: ['extended'] },
  { id: 'ii7', roman: 'ii7', degreeOffset: 2, intervals: [0, 3, 7, 10], qualitySuffix: 'm7', functionGroup: 'subdominant', tiers: ['extended'] },
  { id: 'iv', roman: 'iv', degreeOffset: 5, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'borrowed', tiers: ['extended'] },
  { id: 'bVII', roman: '♭VII', degreeOffset: 10, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'borrowed', tiers: ['extended'] },
  { id: 'V/V', roman: 'V/V', degreeOffset: 2, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'borrowed', tiers: ['extended'] },
];

export const MINOR_CHORDS: RomanChordDef[] = [
  { id: 'i', roman: 'i', degreeOffset: 0, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'tonic', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'iio', roman: 'ii°', degreeOffset: 2, intervals: [0, 3, 6], qualitySuffix: '°', functionGroup: 'subdominant', tiers: ['diatonic', 'extended'] },
  { id: 'III', roman: 'III', degreeOffset: 3, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'tonic', tiers: ['diatonic', 'extended'] },
  { id: 'iv', roman: 'iv', degreeOffset: 5, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'subdominant', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'v', roman: 'v', degreeOffset: 7, intervals: [0, 3, 7], qualitySuffix: 'm', functionGroup: 'dominant', tiers: ['diatonic', 'extended'] },
  { id: 'V', roman: 'V', degreeOffset: 7, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'dominant', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'VI', roman: 'VI', degreeOffset: 8, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'subdominant', tiers: ['foundations', 'diatonic', 'extended'] },
  { id: 'VII', roman: 'VII', degreeOffset: 10, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'dominant', tiers: ['diatonic', 'extended'] },
  { id: 'V7', roman: 'V7', degreeOffset: 7, intervals: [0, 4, 7, 10], qualitySuffix: '7', functionGroup: 'dominant', tiers: ['extended'] },
  { id: 'IV', roman: 'IV', degreeOffset: 5, intervals: [0, 4, 7], qualitySuffix: '', functionGroup: 'borrowed', tiers: ['extended'] },
];

export function getChordPool(mode: ModeKey, tier: ProgressionTier): RomanChordDef[] {
  const list = mode === 'major' ? MAJOR_CHORDS : MINOR_CHORDS;
  return list.filter((c) => c.tiers.includes(tier));
}

export function chordDisplayName(chord: RomanChordDef, key: KeySignature): string {
  const rootPc = (key.pitchClass + chord.degreeOffset) % 12;
  const preferFlats = key.preferFlats || chord.id.startsWith('b') || chord.id === 'iv';
  return `${pitchClassName(rootPc, preferFlats)}${chord.qualitySuffix}`;
}

/**
 * Generates a musical 4-voice voicing (1 bass note + 3/4 upper voices) with smooth voice leading
 * relative to the previous voicing so chord progressions sound natural and pianistic.
 */
export function voiceLeadChord(
  keyPitchClass: number,
  chord: RomanChordDef,
  prevUpperVoices: number[] | null,
): number[] {
  const chordRootPc = (keyPitchClass + chord.degreeOffset) % 12;
  // Place bass comfortably between C3 (48) and B3 (59), preferring E2-F3 range (43..55)
  let bassMidi = 48 + chordRootPc;
  if (bassMidi > 55) bassMidi -= 12;

  const pitchClasses = chord.intervals.map((iv) => (chordRootPc + iv) % 12);

  // Build candidate voicings in upper range C4 (60) .. G5 (79)
  const candidates: number[][] = [];
  for (let baseOctave = 4; baseOctave <= 5; baseOctave++) {
    const baseRoot = (baseOctave + 1) * 12 + chordRootPc;
    for (let inv = 0; inv < pitchClasses.length; inv++) {
      const voiced = buildChordNotes(baseRoot, chord.intervals, inv);
      // Transpose down an octave if top note is too high
      const shifted = voiced[voiced.length - 1] > 79 ? voiced.map((n) => n - 12) : voiced;
      const avg = shifted.reduce((a, b) => a + b, 0) / shifted.length;
      if (shifted[0] >= 57 && shifted[shifted.length - 1] <= 79 && avg >= 60 && avg <= 74) {
        candidates.push(shifted);
      }
    }
  }

  if (candidates.length === 0) {
    const fallback = chord.intervals.map((iv) => 60 + ((chordRootPc + iv) % 12)).sort((a, b) => a - b);
    return [bassMidi, ...fallback];
  }

  let bestUpper = candidates[0];
  if (prevUpperVoices && prevUpperVoices.length > 0) {
    const prevAvg = prevUpperVoices.reduce((a, b) => a + b, 0) / prevUpperVoices.length;
    let bestCost = Infinity;
    for (const cand of candidates) {
      let cost = 0;
      for (const note of cand) {
        const minDist = Math.min(...prevUpperVoices.map((p) => Math.abs(p - note)));
        cost += minDist;
      }
      const candAvg = cand.reduce((a, b) => a + b, 0) / cand.length;
      cost += Math.abs(candAvg - prevAvg) * 0.4;
      if (cost < bestCost) {
        bestCost = cost;
        bestUpper = cand;
      }
    }
  } else {
    // Prefer center around E4 (64) - G4 (67)
    let bestDist = Infinity;
    for (const cand of candidates) {
      const avg = cand.reduce((a, b) => a + b, 0) / cand.length;
      const dist = Math.abs(avg - 65.5);
      if (dist < bestDist) {
        bestDist = dist;
        bestUpper = cand;
      }
    }
  }

  return [bassMidi, ...bestUpper];
}

export interface FamousProgression {
  id: string;
  name: string;
  mode: ModeKey;
  chords: string[]; // RomanChordDef IDs
  tier: ProgressionTier;
  examples: string;
  character: string;
}

export const FAMOUS_PROGRESSIONS: FamousProgression[] = [
  {
    id: 'axis',
    name: 'Pop Axis',
    mode: 'major',
    chords: ['I', 'V', 'vi', 'IV'],
    tier: 'foundations',
    examples: 'Let It Be, No Woman No Cry, Don’t Stop Believin’',
    character: 'Anthemic, uplifting pop staple',
  },
  {
    id: 'fifties',
    name: '50s Doo-Wop',
    mode: 'major',
    chords: ['I', 'vi', 'IV', 'V'],
    tier: 'foundations',
    examples: 'Stand By Me, Earth Angel, Heart and Soul',
    character: 'Nostalgic, warm circular resolution',
  },
  {
    id: 'classic-cadence',
    name: 'Classical Authentic',
    mode: 'major',
    chords: ['I', 'IV', 'V', 'I'],
    tier: 'foundations',
    examples: 'Twist and Shout, La Bamba, countless hymns',
    character: 'Clear tonic → subdominant → dominant → tonic',
  },
  {
    id: 'sensitive',
    name: 'Sensitive / Emotional',
    mode: 'major',
    chords: ['vi', 'IV', 'I', 'V'],
    tier: 'foundations',
    examples: 'Despacito, Zombie (major-relative), Grenade',
    character: 'Bittersweet minor opening resolving upward',
  },
  {
    id: 'jazz-turnaround',
    name: 'Jazz ii–V–I Turnaround',
    mode: 'major',
    chords: ['I', 'vi', 'ii', 'V'],
    tier: 'diatonic',
    examples: 'Blue Moon, I Got Rhythm, Autumn Leaves',
    character: 'Smooth circle-of-fifths motion',
  },
  {
    id: 'jazz-251',
    name: 'Jazz ii7–V7–I',
    mode: 'major',
    chords: ['ii7', 'V7', 'I', 'vi'],
    tier: 'extended',
    examples: 'Fly Me to the Moon, Sunday Morning',
    character: 'Lush seventh-chord tension & release',
  },
  {
    id: 'plagal-minor',
    name: 'Borrowed Minor iv',
    mode: 'major',
    chords: ['I', 'IV', 'iv', 'I'],
    tier: 'extended',
    examples: 'Creep, In My Life, Wake Me Up When September Ends',
    character: 'Poignant modal interchange pull back to I',
  },
  {
    id: 'rock-mixolydian',
    name: 'Classic Rock ♭VII',
    mode: 'major',
    chords: ['I', 'bVII', 'IV', 'I'],
    tier: 'extended',
    examples: 'Sweet Child O’ Mine, Hey Jude (outro), Royals',
    character: 'Bold Mixolydian rock cadence',
  },
  {
    id: 'epic-minor',
    name: 'Epic Minor',
    mode: 'minor',
    chords: ['i', 'VI', 'III', 'VII'],
    tier: 'diatonic',
    examples: 'Pirates of the Caribbean, Hello, Numb',
    character: 'Cinematic, driving natural-minor loop',
  },
  {
    id: 'minor-cadence',
    name: 'Harmonic Minor Cadence',
    mode: 'minor',
    chords: ['i', 'iv', 'V', 'i'],
    tier: 'foundations',
    examples: 'Classical minor themes, Bach preludes',
    character: 'Strong leading-tone pull from major V to i',
  },
  {
    id: 'andalusian',
    name: 'Andalusian Descent',
    mode: 'minor',
    chords: ['i', 'VII', 'VI', 'V'],
    tier: 'diatonic',
    examples: 'Hit the Road Jack, Sultans of Swing, Smooth Criminal',
    character: 'Dramatic stepwise descending bass line',
  },
  {
    id: 'minor-ballad',
    name: 'Minor Ballad',
    mode: 'minor',
    chords: ['i', 'VI', 'iv', 'V'],
    tier: 'foundations',
    examples: 'Billie Jean (bridge), House of the Rising Sun',
    character: 'Melancholic descent into dominant tension',
  },
];

export interface ProgressionQuestion {
  key: KeySignature;
  mode: ModeKey;
  chords: RomanChordDef[];
  voicings: number[][];
  cadenceLabel: string | null;
  matchedFamous: FamousProgression | null;
}

export function detectCadence(chords: RomanChordDef[]): string | null {
  if (chords.length < 2) return null;
  const prev = chords[chords.length - 2].id;
  const last = chords[chords.length - 1].id;

  if ((prev === 'V' || prev === 'V7' || prev === 'viio') && (last === 'I' || last === 'i')) {
    return 'Authentic Cadence (V → I)';
  }
  if ((prev === 'IV' || prev === 'iv') && (last === 'I' || last === 'i')) {
    return 'Plagal Cadence (IV → I)';
  }
  if ((prev === 'V' || prev === 'V7') && (last === 'vi' || last === 'VI')) {
    return 'Deceptive Cadence (V → vi)';
  }
  if (last === 'V' || last === 'V7') {
    return 'Half Cadence (→ V)';
  }
  return null;
}

export function generateProgressionQuestion(
  keyPref: string, // 'random' or KeySignature.id
  mode: ModeKey,
  tier: ProgressionTier,
  length: number,
  startOnTonic: boolean,
  famousOnly = false,
): ProgressionQuestion {
  const key = keyPref === 'random' ? KEYS[Math.floor(Math.random() * KEYS.length)] : getKeyById(keyPref);
  const pool = getChordPool(mode, tier);
  const byId = new Map(pool.map((c) => [c.id, c]));

  let selected: RomanChordDef[] = [];
  let matchedFamous: FamousProgression | null = null;

  if (famousOnly) {
    const eligible = FAMOUS_PROGRESSIONS.filter(
      (p) => p.mode === mode && p.chords.every((cid) => byId.has(cid)),
    );
    if (eligible.length > 0) {
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      selected = picked.chords.map((cid) => byId.get(cid)!);
      matchedFamous = picked;
    }
  }

  if (selected.length === 0) {
    const tonicId = mode === 'major' ? 'I' : 'i';
    const tonic = byId.get(tonicId) ?? pool[0];

    for (let i = 0; i < length; i++) {
      if (i === 0 && startOnTonic) {
        selected.push(tonic);
        continue;
      }
      const prev = selected[selected.length - 1];
      // Avoid repeating the exact same chord consecutively
      const candidates = pool.filter((c) => !prev || c.id !== prev.id);
      // Musical weighting: slightly favor strong functional motion
      const weighted: RomanChordDef[] = [];
      for (const c of candidates) {
        let w = 2;
        if (prev) {
          if (prev.functionGroup === 'tonic' && (c.functionGroup === 'subdominant' || c.functionGroup === 'dominant')) w = 4;
          if (prev.functionGroup === 'subdominant' && c.functionGroup === 'dominant') w = 5;
          if (prev.functionGroup === 'dominant' && c.functionGroup === 'tonic') w = 5;
          if (prev.id === 'V/V' && (c.id === 'V' || c.id === 'V7')) w = 8;
        }
        // On last chord, slightly boost tonic or dominant for clear phrase endings
        if (i === length - 1 && (c.id === tonicId || c.id === 'V' || c.id === 'IV')) w += 2;
        for (let k = 0; k < w; k++) weighted.push(c);
      }
      selected.push(weighted[Math.floor(Math.random() * weighted.length)]);
    }

    // Check if randomly generated progression matches a famous one
    const sig = selected.map((c) => c.id).join('-');
    matchedFamous = FAMOUS_PROGRESSIONS.find((p) => p.mode === mode && p.chords.join('-') === sig) ?? null;
  }

  // Voice-lead the progression
  const voicings: number[][] = [];
  let prevUpper: number[] | null = null;
  for (const chord of selected) {
    const v = voiceLeadChord(key.pitchClass, chord, prevUpper);
    voicings.push(v);
    prevUpper = v.slice(1);
  }

  return {
    key,
    mode,
    chords: selected,
    voicings,
    cadenceLabel: detectCadence(selected),
    matchedFamous,
  };
}

// ============================================================================
// SCALE DEGREES (FUNCTIONAL EAR TRAINING)
// ============================================================================

export interface ScaleDegreeDef {
  id: string;
  degree: string;
  solfege: string;
  semitones: number;
  chromatic: boolean;
  resolutionSteps: number[]; // semitone offsets walking back to tonic (0 or 12)
}

export const SCALE_DEGREES_MAJOR: ScaleDegreeDef[] = [
  { id: '1', degree: '1', solfege: 'Do', semitones: 0, chromatic: false, resolutionSteps: [0] },
  { id: '2', degree: '2', solfege: 'Re', semitones: 2, chromatic: false, resolutionSteps: [2, 0] },
  { id: '3', degree: '3', solfege: 'Mi', semitones: 4, chromatic: false, resolutionSteps: [4, 2, 0] },
  { id: '4', degree: '4', solfege: 'Fa', semitones: 5, chromatic: false, resolutionSteps: [5, 4, 2, 0] },
  { id: '5', degree: '5', solfege: 'Sol', semitones: 7, chromatic: false, resolutionSteps: [7, 12] },
  { id: '6', degree: '6', solfege: 'La', semitones: 9, chromatic: false, resolutionSteps: [9, 11, 12] },
  { id: '7', degree: '7', solfege: 'Ti', semitones: 11, chromatic: false, resolutionSteps: [11, 12] },
  { id: 'b3', degree: '♭3', solfege: 'Me', semitones: 3, chromatic: true, resolutionSteps: [3, 2, 0] },
  { id: '#4', degree: '♯4', solfege: 'Fi', semitones: 6, chromatic: true, resolutionSteps: [6, 7, 12] },
  { id: 'b6', degree: '♭6', solfege: 'Le', semitones: 8, chromatic: true, resolutionSteps: [8, 7, 12] },
  { id: 'b7', degree: '♭7', solfege: 'Te', semitones: 10, chromatic: true, resolutionSteps: [10, 9, 7, 12] },
];

export interface ScaleDegreeQuestion {
  key: KeySignature;
  tonicMidi: number;
  degree: ScaleDegreeDef;
  targetMidi: number;
  resolutionMidis: number[];
}

export function generateScaleDegreeQuestion(
  keyPref: string,
  includeChromatic: boolean,
  pickFn: <T extends { id: string }>(items: T[]) => T,
): ScaleDegreeQuestion {
  const key = keyPref === 'random' ? KEYS[Math.floor(Math.random() * KEYS.length)] : getKeyById(keyPref);
  const pool = includeChromatic ? SCALE_DEGREES_MAJOR : SCALE_DEGREES_MAJOR.filter((d) => !d.chromatic);
  const degree = pickFn(pool);
  // Tonic around C4 (60) - B4 (71)
  const tonicMidi = 60 + key.pitchClass - (key.pitchClass > 7 ? 12 : 0);
  const targetMidi = tonicMidi + degree.semitones;
  const resolutionMidis = degree.resolutionSteps.map((s) => tonicMidi + s);
  return { key, tonicMidi, degree, targetMidi, resolutionMidis };
}

export function getCadenceVoicings(key: KeySignature, mode: ModeKey = 'major'): number[][] {
  const pool = mode === 'major' ? MAJOR_CHORDS : MINOR_CHORDS;
  const ids = mode === 'major' ? ['I', 'IV', 'V', 'I'] : ['i', 'iv', 'V', 'i'];
  const voicings: number[][] = [];
  let prev: number[] | null = null;
  for (const id of ids) {
    const def = pool.find((c) => c.id === id)!;
    const v = voiceLeadChord(key.pitchClass, def, prev);
    voicings.push(v);
    prev = v.slice(1);
  }
  return voicings;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
