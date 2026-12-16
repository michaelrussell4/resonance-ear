import { describe, it, expect } from 'vitest';
import {
  midiToFreq,
  midiToNoteName,
  buildChordNotes,
  voiceLeadChord,
  getChordPool,
  chordDisplayName,
  getKeyById,
  detectCadence,
  generateIntervalQuestion,
  generateProgressionQuestion,
  generateScaleDegreeQuestion,
  INTERVALS,
  MAJOR_CHORDS,
} from '../src/theory/music';
import { DEFAULT_STATE, pickAdaptive, getWeakItems } from '../src/state/store';

describe('music theory primitives', () => {
  it('computes A4 = 440Hz and middle C accurately', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 5);
    expect(midiToFreq(57)).toBeCloseTo(220, 5);
    expect(midiToNoteName(60)).toBe('C4');
    expect(midiToNoteName(70, true)).toBe('B♭4');
    expect(midiToNoteName(70, false)).toBe('A♯4');
  });

  it('builds root and inverted chords in ascending pitch order', () => {
    expect(buildChordNotes(60, [0, 4, 7], 0)).toEqual([60, 64, 67]);
    expect(buildChordNotes(60, [0, 4, 7], 1)).toEqual([64, 67, 72]);
    expect(buildChordNotes(60, [0, 4, 7], 2)).toEqual([67, 72, 76]);
  });

  it('voice-leads chord progressions smoothly within comfortable register', () => {
    const I = MAJOR_CHORDS.find((c) => c.id === 'I')!;
    const V = MAJOR_CHORDS.find((c) => c.id === 'V')!;
    const v1 = voiceLeadChord(0, I, null);
    const v2 = voiceLeadChord(0, V, v1.slice(1));

    expect(v1.length).toBe(4);
    expect(v2.length).toBe(4);
    // Bass should stay in warm register
    expect(v1[0]).toBeGreaterThanOrEqual(40);
    expect(v1[0]).toBeLessThanOrEqual(56);
    // Upper voices should stay close to previous upper voices (smooth voice leading)
    const avg1 = v1.slice(1).reduce((a, b) => a + b, 0) / 3;
    const avg2 = v2.slice(1).reduce((a, b) => a + b, 0) / 3;
    expect(Math.abs(avg1 - avg2)).toBeLessThan(6);
  });

  it('formats Roman numeral chord names cleanly in sharp and flat keys', () => {
    const gMaj = getKeyById('G');
    const fMaj = getKeyById('F');
    const pool = getChordPool('major', 'diatonic');
    const vi = pool.find((c) => c.id === 'vi')!;
    const IV = pool.find((c) => c.id === 'IV')!;

    expect(chordDisplayName(vi, gMaj)).toBe('Em');
    expect(chordDisplayName(IV, fMaj)).toBe('B♭');
  });

  it('detects authentic, plagal, deceptive, and half cadences', () => {
    const byId = new Map(MAJOR_CHORDS.map((c) => [c.id, c]));
    expect(detectCadence([byId.get('I')!, byId.get('V')!, byId.get('I')!])).toContain('Authentic');
    expect(detectCadence([byId.get('I')!, byId.get('IV')!, byId.get('I')!])).toContain('Plagal');
    expect(detectCadence([byId.get('I')!, byId.get('V')!, byId.get('vi')!])).toContain('Deceptive');
    expect(detectCadence([byId.get('I')!, byId.get('IV')!, byId.get('V')!])).toContain('Half');
  });

  it('generates valid interval, progression, and scale degree questions', () => {
    const iq = generateIntervalQuestion(['P5', 'M3'], 'ascending', (arr) => arr[0]);
    expect(iq.targetMidi - iq.rootMidi).toBe(iq.interval.semitones);

    const pq = generateProgressionQuestion('C', 'major', 'foundations', 4, true, false);
    expect(pq.chords).toHaveLength(4);
    expect(pq.chords[0].id).toBe('I');
    expect(pq.voicings).toHaveLength(4);

    const dq = generateScaleDegreeQuestion('G', false, (arr) => arr[4]);
    expect(dq.degree.id).toBe('5');
    expect(dq.targetMidi - dq.tonicMidi).toBe(7);
  });
});

describe('adaptive mastery helpers', () => {
  it('identifies weak items below 85% accuracy with at least 2 attempts', () => {
    const st = {
      ...DEFAULT_STATE,
      mastery: {
        'interval:m6': { correct: 1, attempts: 4, recentMisses: 3 },
        'interval:P5': { correct: 10, attempts: 10, recentMisses: 0 },
        'interval:TT': { correct: 0, attempts: 1, recentMisses: 2 },
      },
    };
    const weak = getWeakItems(st, 'interval');
    expect(weak.map((w) => w.id)).toEqual(['m6']);
    const picked = pickAdaptive(INTERVALS.slice(0, 5), 'interval', st);
    expect(picked).toBeDefined();
  });
});
