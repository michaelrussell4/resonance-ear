import { midiToFreq } from '../theory/music';

export type InstrumentTimbre = 'piano' | 'epiano' | 'pluck' | 'pad';

export interface PlaybackCallbacks {
  onNotesStart?: (midis: number[], stepIndex?: number) => void;
  onComplete?: () => void;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private timers: number[] = [];
  public timbre: InstrumentTimbre = 'piano';
  public volume = 0.72;
  public bpm = 92;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      // Subtle master compressor to prevent clipping on rich 4-5 note chords
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.15;

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public stopAll(): void {
    for (const t of this.timers) {
      window.clearTimeout(t);
    }
    this.timers = [];
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
  }

  public playNote(midi: number, durationSec = 1.1, delaySec = 0, velocity = 0.8): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const startTime = ctx.currentTime + delaySec;
    const freq = midiToFreq(midi);

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    voiceGain.connect(filter);
    filter.connect(this.masterGain);

    const peak = Math.min(0.36, 0.28 * velocity);

    if (this.timbre === 'piano') {
      // Warm acoustic grand piano approximation: fundamental + soft 2nd & 3rd harmonics + subtle hammer click
      filter.frequency.setValueAtTime(Math.min(5200, freq * 7), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.1), startTime + durationSec * 0.85);

      voiceGain.gain.setValueAtTime(0.0001, startTime);
      voiceGain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.48, startTime + 0.24);
      voiceGain.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec + 0.35);

      const partials: Array<{ mult: number; gain: number; type: OscillatorType; detune?: number }> = [
        { mult: 1, gain: 0.72, type: 'triangle' },
        { mult: 1, gain: 0.28, type: 'sine', detune: 3 },
        { mult: 2, gain: 0.22, type: 'sine' },
        { mult: 3, gain: 0.08, type: 'sine' },
      ];

      for (const p of partials) {
        const osc = ctx.createOscillator();
        const pg = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(freq * p.mult, startTime);
        if (p.detune) osc.detune.setValueAtTime(p.detune, startTime);
        pg.gain.value = p.gain;
        osc.connect(pg);
        pg.connect(voiceGain);
        osc.start(startTime);
        osc.stop(startTime + durationSec + 0.4);
        this.activeNodes.push(osc);
      }
    } else if (this.timbre === 'epiano') {
      // Rhodes-like electric piano with tine bell transient
      filter.frequency.setValueAtTime(Math.min(4000, freq * 5.5), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 1.8), startTime + durationSec);

      voiceGain.gain.setValueAtTime(0.0001, startTime);
      voiceGain.gain.linearRampToValueAtTime(peak, startTime + 0.008);
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.55, startTime + 0.3);
      voiceGain.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec + 0.35);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      const tine = ctx.createOscillator();
      const tineGain = ctx.createGain();
      tine.type = 'sine';
      tine.frequency.setValueAtTime(freq * 4, startTime);
      tineGain.gain.setValueAtTime(0.18, startTime);
      tineGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);

      osc1.connect(voiceGain);
      tine.connect(tineGain);
      tineGain.connect(voiceGain);

      osc1.start(startTime);
      tine.start(startTime);
      osc1.stop(startTime + durationSec + 0.4);
      tine.stop(startTime + 0.2);
      this.activeNodes.push(osc1, tine);
    } else if (this.timbre === 'pluck') {
      // Nylon-string acoustic pluck
      filter.frequency.setValueAtTime(Math.min(4800, freq * 8), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(350, freq * 1.4), startTime + durationSec * 0.65);

      voiceGain.gain.setValueAtTime(0.0001, startTime);
      voiceGain.gain.linearRampToValueAtTime(peak * 1.05, startTime + 0.006);
      voiceGain.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec * 0.9 + 0.15);

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);

      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq, startTime);
      subG.gain.value = 0.5;

      osc.connect(voiceGain);
      sub.connect(subG);
      subG.connect(voiceGain);

      osc.start(startTime);
      sub.start(startTime);
      osc.stop(startTime + durationSec + 0.2);
      sub.stop(startTime + durationSec + 0.2);
      this.activeNodes.push(osc, sub);
    } else {
      // Warm pad
      filter.frequency.setValueAtTime(Math.min(2400, freq * 3.5), startTime);

      voiceGain.gain.setValueAtTime(0.0001, startTime);
      voiceGain.gain.linearRampToValueAtTime(peak * 0.78, startTime + 0.12);
      voiceGain.gain.setValueAtTime(peak * 0.72, startTime + Math.max(0.15, durationSec - 0.2));
      voiceGain.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec + 0.4);

      for (const detune of [-7, 0, 7]) {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime(detune, startTime);
        og.gain.value = 0.33;
        osc.connect(og);
        og.connect(voiceGain);
        osc.start(startTime);
        osc.stop(startTime + durationSec + 0.45);
        this.activeNodes.push(osc);
      }
    }
  }

  public playChord(
    midis: number[],
    durationSec = 1.35,
    delaySec = 0,
    style: 'block' | 'arpeggio' | 'strum' = 'strum',
  ): void {
    const velocityScale = Math.min(0.85, 1.55 / Math.sqrt(Math.max(1, midis.length)));
    midis.forEach((midi, idx) => {
      const offset =
        style === 'arpeggio'
          ? idx * 0.16
          : style === 'strum'
            ? idx * 0.018
            : 0;
      this.playNote(midi, durationSec - offset * 0.3, delaySec + offset, velocityScale);
    });
  }

  public playInterval(
    rootMidi: number,
    targetMidi: number,
    direction: 'ascending' | 'descending' | 'harmonic',
    callbacks?: PlaybackCallbacks,
  ): void {
    this.stopAll();
    const beatSec = 60 / this.bpm;
    const noteGap = Math.max(0.45, Math.min(0.95, beatSec * 0.95));

    if (direction === 'harmonic') {
      this.playNote(rootMidi, 1.45, 0, 0.75);
      this.playNote(targetMidi, 1.45, 0, 0.75);
      callbacks?.onNotesStart?.([rootMidi, targetMidi], 0);
      this.timers.push(window.setTimeout(() => callbacks?.onComplete?.(), 1500));
    } else {
      this.playNote(rootMidi, noteGap * 1.1, 0, 0.8);
      callbacks?.onNotesStart?.([rootMidi], 0);

      this.playNote(targetMidi, 1.25, noteGap, 0.8);
      this.timers.push(
        window.setTimeout(() => callbacks?.onNotesStart?.([targetMidi], 1), noteGap * 1000),
      );
      this.timers.push(
        window.setTimeout(() => callbacks?.onComplete?.(), (noteGap + 1.3) * 1000),
      );
    }
  }

  public playProgression(
    voicings: number[][],
    tonicCue?: number[] | null,
    callbacks?: PlaybackCallbacks,
  ): void {
    this.stopAll();
    const beatSec = 60 / this.bpm;
    const chordDur = Math.max(0.65, Math.min(1.6, beatSec * 1.6));
    let cursorSec = 0;

    if (tonicCue && tonicCue.length > 0) {
      this.playChord(tonicCue, chordDur * 0.85, 0, 'strum');
      callbacks?.onNotesStart?.(tonicCue, -1);
      cursorSec += chordDur * 1.15;
    }

    voicings.forEach((notes, idx) => {
      const startAt = cursorSec;
      this.playChord(notes, chordDur * 0.96, startAt, 'strum');
      this.timers.push(
        window.setTimeout(() => callbacks?.onNotesStart?.(notes, idx), startAt * 1000),
      );
      cursorSec += chordDur;
    });

    this.timers.push(
      window.setTimeout(() => callbacks?.onComplete?.(), (cursorSec + 0.2) * 1000),
    );
  }

  public playSequence(
    steps: Array<{ notes: number[]; durationSec: number; style?: 'block' | 'arpeggio' | 'strum' }>,
    callbacks?: PlaybackCallbacks,
  ): void {
    this.stopAll();
    let cursorSec = 0;
    steps.forEach((step, idx) => {
      const startAt = cursorSec;
      this.playChord(step.notes, step.durationSec * 0.95, startAt, step.style ?? 'strum');
      this.timers.push(
        window.setTimeout(() => callbacks?.onNotesStart?.(step.notes, idx), startAt * 1000),
      );
      cursorSec += step.durationSec;
    });
    this.timers.push(
      window.setTimeout(() => callbacks?.onComplete?.(), (cursorSec + 0.15) * 1000),
    );
  }
}

export const synth = new SoundEngine();
