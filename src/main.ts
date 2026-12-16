import './styles.css';
import { synth, type InstrumentTimbre } from './audio/synth';
import {
  loadState,
  saveState,
  recordResult,
  pickAdaptive,
  getWeakItems,
  type AppMode,
  type PersistedState,
} from './state/store';
import {
  KEYS,
  INTERVALS,
  INTERVAL_PRESETS,
  CHORD_QUALITIES,
  CHORD_PRESETS,
  FAMOUS_PROGRESSIONS,
  SCALE_DEGREES_MAJOR,
  getKeyById,
  getChordPool,
  chordDisplayName,
  voiceLeadChord,
  midiToNoteName,
  generateIntervalQuestion,
  generateChordQualityQuestion,
  generateProgressionQuestion,
  generateScaleDegreeQuestion,
  getCadenceVoicings,
  type IntervalQuestion,
  type ChordQualityQuestion,
  type ProgressionQuestion,
  type ScaleDegreeQuestion,
  type IntervalDirection,
  type ModeKey,
  type ProgressionTier,
  type RomanChordDef,
} from './theory/music';
import { InteractivePiano } from './ui/piano';
import { renderStaffSvg } from './ui/staff';

// ============================================================================
// APP STATE
// ============================================================================

const state: PersistedState = loadState();
let currentMode: AppMode = 'intervals';
let refTab: 'intervals' | 'progressions' | 'chords' = 'intervals';
let refKeyId = 'C';
let refMode: ModeKey = 'major';

// Active question states
let intervalQ: IntervalQuestion | null = null;
let intervalAnswered: string | null = null;

let progQ: ProgressionQuestion | null = null;
let progInput: Array<string | null> = [];
let progActiveSlot = 0;
let progChecked = false;
let progPlayingSlot = -2;

let chordQ: ChordQualityQuestion | null = null;
let chordAnswered: string | null = null;

let degreeQ: ScaleDegreeQuestion | null = null;
let degreeAnswered: string | null = null;

let autoAdvanceTimer: number | null = null;

// DOM refs
const settingsPanel = document.getElementById('settings-panel')!;
const stageContent = document.getElementById('stage-content')!;
const pianoContainer = document.getElementById('piano-container')!;
const pianoReadout = document.getElementById('piano-readout')!;
const statAccuracy = document.getElementById('stat-accuracy')!;
const statStreak = document.getElementById('stat-streak')!;
const statBest = document.getElementById('stat-best')!;
const statTotal = document.getElementById('stat-total')!;
const timbreSelect = document.getElementById('timbre-select') as HTMLSelectElement;
const bpmSlider = document.getElementById('bpm-slider') as HTMLInputElement;
const bpmVal = document.getElementById('bpm-val')!;
const volSlider = document.getElementById('vol-slider') as HTMLInputElement;
const themeToggle = document.getElementById('theme-toggle')!;
const btnStats = document.getElementById('btn-stats')!;
const statsModal = document.getElementById('stats-modal')!;
const statsModalBody = document.getElementById('stats-modal-body')!;
const btnCloseStats = document.getElementById('btn-close-stats')!;
const btnDoneStats = document.getElementById('btn-done-stats')!;
const btnResetStats = document.getElementById('btn-reset-stats')!;

const piano = new InteractivePiano(pianoContainer, {
  startMidi: 48,
  endMidi: 84,
  onNoteClick: (midi) => {
    synth.playNote(midi, 1.0);
    pianoReadout.textContent = midiToNoteName(midi, false, true);
  },
});

// ============================================================================
// INIT & GLOBAL CONTROLS
// ============================================================================

function applyTheme(): void {
  document.documentElement.setAttribute('data-theme', state.theme);
}

function updateStatsRibbon(): void {
  const acc =
    state.totalAttempts > 0 ? `${Math.round((state.totalCorrect / state.totalAttempts) * 100)}%` : '—';
  statAccuracy.textContent = acc;
  statStreak.textContent = String(state.streak);
  statBest.textContent = String(state.bestStreak);
  statTotal.textContent = String(state.totalAttempts);
}

function clearAutoAdvance(): void {
  if (autoAdvanceTimer !== null) {
    window.clearTimeout(autoAdvanceTimer);
    autoAdvanceTimer = null;
  }
}

function scheduleAutoAdvance(fn: () => void): void {
  clearAutoAdvance();
  if (!state.autoAdvance) return;
  autoAdvanceTimer = window.setTimeout(() => {
    autoAdvanceTimer = null;
    fn();
  }, 1500);
}

function init(): void {
  applyTheme();
  synth.timbre = state.timbre;
  synth.setVolume(state.volume);
  synth.bpm = state.bpm;

  timbreSelect.value = state.timbre;
  bpmSlider.value = String(state.bpm);
  bpmVal.textContent = String(state.bpm);
  volSlider.value = String(Math.round(state.volume * 100));
  updateStatsRibbon();

  // Mode tabs
  document.querySelectorAll<HTMLButtonElement>('.mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode as AppMode;
      if (mode === currentMode) return;
      switchMode(mode);
    });
  });

  timbreSelect.addEventListener('change', () => {
    state.timbre = timbreSelect.value as InstrumentTimbre;
    synth.timbre = state.timbre;
    saveState(state);
    synth.playChord([60, 64, 67], 0.9, 0, 'strum');
  });

  bpmSlider.addEventListener('input', () => {
    state.bpm = Number(bpmSlider.value);
    bpmVal.textContent = String(state.bpm);
    synth.bpm = state.bpm;
    saveState(state);
  });

  volSlider.addEventListener('input', () => {
    state.volume = Number(volSlider.value) / 100;
    synth.setVolume(state.volume);
    saveState(state);
  });

  themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    saveState(state);
  });

  btnStats.addEventListener('click', openStatsModal);
  btnCloseStats.addEventListener('click', closeStatsModal);
  btnDoneStats.addEventListener('click', closeStatsModal);
  statsModal.addEventListener('click', (e) => {
    if (e.target === statsModal) closeStatsModal();
  });
  btnResetStats.addEventListener('click', () => {
    state.streak = 0;
    state.bestStreak = 0;
    state.totalCorrect = 0;
    state.totalAttempts = 0;
    state.mastery = {};
    saveState(state);
    updateStatsRibbon();
    renderStatsModalBody();
    renderSettings();
  });

  window.addEventListener('keydown', handleKeyDown);

  // Start on intervals with a ready question (no autoplay before user gesture)
  nextIntervalQuestion(false);
  renderAll();
}

function switchMode(mode: AppMode): void {
  clearAutoAdvance();
  synth.stopAll();
  piano.clearHighlights();
  pianoReadout.textContent = 'C3 – C6';
  currentMode = mode;

  document.querySelectorAll<HTMLButtonElement>('.mode-tab').forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  if (mode === 'intervals' && !intervalQ) nextIntervalQuestion(false);
  if (mode === 'progressions' && !progQ) nextProgressionQuestion(false);
  if (mode === 'chords' && !chordQ) nextChordQuestion(false);
  if (mode === 'degrees' && !degreeQ) nextDegreeQuestion(false);

  renderAll();
}

function renderAll(): void {
  renderSettings();
  renderStage();
}

// ============================================================================
// INTERVALS MODE
// ============================================================================

function nextIntervalQuestion(autoplay = true): void {
  clearAutoAdvance();
  intervalAnswered = null;
  intervalQ = generateIntervalQuestion(state.intervalIds, state.intervalDirection, (items) =>
    pickAdaptive(items, 'interval', state),
  );
  piano.clearHighlights();
  renderStage();
  if (autoplay) playCurrentInterval();
}

function playCurrentInterval(): void {
  if (!intervalQ) return;
  const q = intervalQ;
  synth.playInterval(q.rootMidi, q.targetMidi, q.direction, {
    onNotesStart: (midis) => {
      if (intervalAnswered !== null) {
        piano.setHighlights({ root: [q.rootMidi], active: midis, preferFlats: q.preferFlats });
      }
    },
  });
}

function answerInterval(id: string): void {
  if (!intervalQ || intervalAnswered !== null) return;
  intervalAnswered = id;
  const isCorrect = id === intervalQ.interval.id;
  recordResult(state, `interval:${intervalQ.interval.id}`, isCorrect);
  updateStatsRibbon();

  piano.setHighlights({
    root: [intervalQ.rootMidi],
    correct: [intervalQ.targetMidi],
    preferFlats: intervalQ.preferFlats,
  });
  pianoReadout.textContent = `${midiToNoteName(intervalQ.rootMidi, intervalQ.preferFlats)} → ${midiToNoteName(intervalQ.targetMidi, intervalQ.preferFlats)}`;

  renderStage();
  renderSettings();
  if (isCorrect) scheduleAutoAdvance(() => nextIntervalQuestion(true));
}

// ============================================================================
// PROGRESSIONS MODE
// ============================================================================

function nextProgressionQuestion(autoplay = true): void {
  clearAutoAdvance();
  progQ = generateProgressionQuestion(
    state.progKey,
    state.progMode,
    state.progTier,
    state.progLength,
    state.progStartTonic,
    state.progFamousOnly,
  );
  progInput = new Array<string | null>(progQ.chords.length).fill(null);
  progActiveSlot = 0;
  progChecked = false;
  progPlayingSlot = -2;
  if (state.progStartTonic && progQ.chords.length > 0 && !state.progFamousOnly) {
    // Pre-fill tonic hint in slot 0? Let user hear & confirm or leave blank for pure ear test
    progActiveSlot = 0;
  }
  piano.clearHighlights();
  renderStage();
  if (autoplay) playCurrentProgression();
}

function playCurrentProgression(): void {
  if (!progQ) return;
  const q = progQ;
  const tonicDef = getChordPool(q.mode, state.progTier)[0];
  const tonicCue = state.progTonicCue ? voiceLeadChord(q.key.pitchClass, tonicDef, null) : null;

  synth.playProgression(q.voicings, tonicCue, {
    onNotesStart: (midis, stepIdx) => {
      progPlayingSlot = stepIdx ?? -2;
      highlightProgressionSlot(progPlayingSlot);
      if (progChecked) {
        piano.setHighlights({ active: midis, preferFlats: q.key.preferFlats });
      }
    },
    onComplete: () => {
      progPlayingSlot = -2;
      highlightProgressionSlot(-2);
    },
  });
}

function highlightProgressionSlot(idx: number): void {
  stageContent.querySelectorAll<HTMLElement>('.prog-slot').forEach((el) => {
    el.classList.toggle('is-playing', Number(el.dataset.slot) === idx);
  });
}

function playProgressionTonic(): void {
  if (!progQ) return;
  const tonicDef = getChordPool(progQ.mode, state.progTier)[0];
  const voicing = voiceLeadChord(progQ.key.pitchClass, tonicDef, null);
  synth.stopAll();
  synth.playChord(voicing, 1.15, 0, 'strum');
  piano.setHighlights({ root: voicing, preferFlats: progQ.key.preferFlats });
  pianoReadout.textContent = `Key of ${progQ.key.label} ${progQ.mode}`;
}

function fillProgressionSlot(chordId: string): void {
  if (!progQ || progChecked) return;
  progInput[progActiveSlot] = chordId;
  // Advance to next unfilled slot
  const nextEmpty = progInput.findIndex((v, i) => i > progActiveSlot && v === null);
  if (nextEmpty !== -1) {
    progActiveSlot = nextEmpty;
  } else {
    const anyEmpty = progInput.findIndex((v) => v === null);
    if (anyEmpty !== -1) progActiveSlot = anyEmpty;
  }
  renderStage();
}

function checkProgression(): void {
  if (!progQ || progChecked) return;
  if (progInput.some((v) => v === null)) return;
  progChecked = true;

  let allRight = true;
  progQ.chords.forEach((chord, idx) => {
    const ok = progInput[idx] === chord.id;
    if (!ok) allRight = false;
    recordResult(state, `prog:${chord.id}`, ok);
  });
  updateStatsRibbon();
  renderStage();
  if (allRight) scheduleAutoAdvance(() => nextProgressionQuestion(true));
}

// ============================================================================
// CHORD QUALITIES MODE
// ============================================================================

function nextChordQuestion(autoplay = true): void {
  clearAutoAdvance();
  chordAnswered = null;
  chordQ = generateChordQualityQuestion(state.chordIds, state.chordInversions, (items) =>
    pickAdaptive(items, 'chord', state),
  );
  piano.clearHighlights();
  renderStage();
  if (autoplay) playCurrentChord();
}

function playCurrentChord(forceStyle?: 'strum' | 'arpeggio' | 'block'): void {
  if (!chordQ) return;
  synth.stopAll();
  synth.playChord(chordQ.notes, 1.5, 0, forceStyle ?? state.chordPlayback);
}

function answerChord(id: string): void {
  if (!chordQ || chordAnswered !== null) return;
  chordAnswered = id;
  const isCorrect = id === chordQ.quality.id;
  recordResult(state, `chord:${chordQ.quality.id}`, isCorrect);
  updateStatsRibbon();

  piano.setHighlights({
    root: [chordQ.notes[0]],
    correct: chordQ.notes.slice(1),
    preferFlats: chordQ.preferFlats,
  });
  pianoReadout.textContent = chordQ.notes.map((m) => midiToNoteName(m, chordQ!.preferFlats, false)).join(' – ');

  renderStage();
  if (isCorrect) scheduleAutoAdvance(() => nextChordQuestion(true));
}

// ============================================================================
// SCALE DEGREES MODE
// ============================================================================

function nextDegreeQuestion(autoplay = true): void {
  clearAutoAdvance();
  degreeAnswered = null;
  degreeQ = generateScaleDegreeQuestion(state.degreeKey, state.degreeChromatic, (items) =>
    pickAdaptive(items, 'degree', state),
  );
  piano.clearHighlights();
  renderStage();
  if (autoplay) playCurrentDegree(true);
}

function playCurrentDegree(withCadence = true): void {
  if (!degreeQ) return;
  const q = degreeQ;
  if (!withCadence) {
    synth.stopAll();
    synth.playNote(q.targetMidi, 1.35, 0, 0.85);
    return;
  }
  const cadence = getCadenceVoicings(q.key, 'major');
  const beat = Math.max(0.42, 60 / state.bpm);
  const steps = [
    ...cadence.map((notes, i) => ({
      notes,
      durationSec: i === cadence.length - 1 ? beat * 1.1 : beat * 0.72,
      style: 'strum' as const,
    })),
    { notes: [q.targetMidi], durationSec: 1.45, style: 'block' as const },
  ];
  synth.playSequence(steps);
}

function answerDegree(id: string): void {
  if (!degreeQ || degreeAnswered !== null) return;
  degreeAnswered = id;
  const isCorrect = id === degreeQ.degree.id;
  recordResult(state, `degree:${degreeQ.degree.id}`, isCorrect);
  updateStatsRibbon();

  piano.setHighlights({
    root: [degreeQ.tonicMidi],
    correct: [degreeQ.targetMidi],
    preferFlats: degreeQ.key.preferFlats,
  });
  pianoReadout.textContent = `${degreeQ.degree.solfege} (${midiToNoteName(degreeQ.targetMidi, degreeQ.key.preferFlats)}) in ${degreeQ.key.label}`;

  if (state.degreePlayResolution && degreeQ.resolutionMidis.length > 1) {
    const steps = degreeQ.resolutionMidis.map((m, i) => ({
      notes: [m],
      durationSec: i === degreeQ!.resolutionMidis.length - 1 ? 0.95 : 0.34,
      style: 'block' as const,
    }));
    synth.playSequence(steps, {
      onNotesStart: (midis) => {
        piano.setHighlights({ root: [degreeQ!.tonicMidi], active: midis, preferFlats: degreeQ!.key.preferFlats });
      },
    });
  }

  renderStage();
  if (isCorrect) scheduleAutoAdvance(() => nextDegreeQuestion(true));
}

// ============================================================================
// RENDER SETTINGS SIDEBAR
// ============================================================================

function renderSettings(): void {
  if (currentMode === 'intervals') {
    const weak = getWeakItems(state, 'interval', 4);
    settingsPanel.innerHTML = `
      <h2 class="panel-heading">Interval Setup</h2>
      <div class="setting-group">
        <span class="setting-label">Presets</span>
        <div class="preset-row">
          ${Object.entries(INTERVAL_PRESETS)
            .map(([k, p]) => `<button type="button" class="preset-btn" data-preset="${k}">${p.label}</button>`)
            .join('')}
          ${
            weak.length >= 2
              ? `<button type="button" class="preset-btn" data-preset="__weak" style="border-color:var(--danger);color:var(--danger)">Drill Weak (${weak.length})</button>`
              : ''
          }
        </div>
      </div>

      <div class="setting-group">
        <span class="setting-label">Active Intervals (${state.intervalIds.length})</span>
        <div class="chip-grid">
          ${INTERVALS.map(
            (iv) =>
              `<button type="button" class="chip-btn ${state.intervalIds.includes(iv.id) ? 'is-selected' : ''}" data-iv="${iv.id}" title="${iv.name}">${iv.shortName}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="setting-group">
        <span class="setting-label">Direction</span>
        <div class="segmented">
          ${(
            [
              ['ascending', 'Asc'],
              ['descending', 'Desc'],
              ['harmonic', 'Harm'],
              ['mixed', 'Mixed'],
            ] as Array<[IntervalDirection, string]>
          )
            .map(
              ([val, lbl]) =>
                `<button type="button" class="seg-btn ${state.intervalDirection === val ? 'is-active' : ''}" data-dir="${val}">${lbl}</button>`,
            )
            .join('')}
        </div>
      </div>

      <div class="setting-group">
        <label class="toggle-row">
          <span>Show song mnemonics</span>
          <input type="checkbox" id="chk-mnemonics" ${state.showMnemonics ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Adaptive difficulty</span>
          <input type="checkbox" id="chk-adaptive" ${state.adaptiveMode ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Auto-advance on correct</span>
          <input type="checkbox" id="chk-autoadv" ${state.autoAdvance ? 'checked' : ''} />
        </label>
      </div>
    `;

    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset!;
        if (key === '__weak') {
          state.intervalIds = weak.map((w) => w.id);
        } else {
          state.intervalIds = [...INTERVAL_PRESETS[key].ids];
        }
        saveState(state);
        nextIntervalQuestion(false);
        renderSettings();
      });
    });

    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-iv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.iv!;
        if (state.intervalIds.includes(id)) {
          if (state.intervalIds.length <= 2) return; // keep at least 2
          state.intervalIds = state.intervalIds.filter((x) => x !== id);
        } else {
          state.intervalIds = [...state.intervalIds, id];
        }
        saveState(state);
        nextIntervalQuestion(false);
        renderSettings();
      });
    });

    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.intervalDirection = btn.dataset.dir as IntervalDirection;
        saveState(state);
        nextIntervalQuestion(false);
        renderSettings();
      });
    });

    bindCommonToggles();
  } else if (currentMode === 'progressions') {
    settingsPanel.innerHTML = `
      <h2 class="panel-heading">Progression Setup</h2>
      <div class="setting-group">
        <span class="setting-label">Tonality</span>
        <div class="segmented">
          <button type="button" class="seg-btn ${state.progMode === 'major' ? 'is-active' : ''}" data-pmode="major">Major</button>
          <button type="button" class="seg-btn ${state.progMode === 'minor' ? 'is-active' : ''}" data-pmode="minor">Minor</button>
        </div>
      </div>

      <div class="setting-group">
        <span class="setting-label">Harmonic Palette</span>
        <div class="segmented">
          <button type="button" class="seg-btn ${state.progTier === 'foundations' ? 'is-active' : ''}" data-ptier="foundations">Core</button>
          <button type="button" class="seg-btn ${state.progTier === 'diatonic' ? 'is-active' : ''}" data-ptier="diatonic">Diatonic</button>
          <button type="button" class="seg-btn ${state.progTier === 'extended' ? 'is-active' : ''}" data-ptier="extended">Pop/Jazz</button>
        </div>
      </div>

      <div class="setting-group">
        <label class="setting-label" for="sel-prog-key">Key Center</label>
        <select id="sel-prog-key" class="full-select">
          <option value="random" ${state.progKey === 'random' ? 'selected' : ''}>Randomize Every Question</option>
          ${KEYS.map((k) => `<option value="${k.id}" ${state.progKey === k.id ? 'selected' : ''}>${k.label} ${state.progMode === 'major' ? 'Major' : 'Minor'}</option>`).join('')}
        </select>
      </div>

      <div class="setting-group">
        <span class="setting-label">Progression Length</span>
        <div class="segmented">
          ${[3, 4, 5]
            .map((len) => `<button type="button" class="seg-btn ${state.progLength === len ? 'is-active' : ''}" data-plen="${len}">${len} Chords</button>`)
            .join('')}
        </div>
      </div>

      <div class="setting-group">
        <span class="setting-label">Button Labels</span>
        <div class="segmented">
          <button type="button" class="seg-btn ${state.progLabelMode === 'roman' ? 'is-active' : ''}" data-plbl="roman">Roman (I–V)</button>
          <button type="button" class="seg-btn ${state.progLabelMode === 'names' ? 'is-active' : ''}" data-plbl="names">Chords (C–G)</button>
        </div>
      </div>

      <div class="setting-group">
        <label class="toggle-row">
          <span>Play tonic chord cue first</span>
          <input type="checkbox" id="chk-tonic-cue" ${state.progTonicCue ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Start on tonic (I / i)</span>
          <input type="checkbox" id="chk-start-tonic" ${state.progStartTonic ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Famous progressions only</span>
          <input type="checkbox" id="chk-famous-only" ${state.progFamousOnly ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Auto-advance on correct</span>
          <input type="checkbox" id="chk-autoadv" ${state.autoAdvance ? 'checked' : ''} />
        </label>
      </div>
    `;

    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-pmode]').forEach((b) =>
      b.addEventListener('click', () => {
        state.progMode = b.dataset.pmode as ModeKey;
        saveState(state);
        nextProgressionQuestion(false);
        renderSettings();
      }),
    );
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-ptier]').forEach((b) =>
      b.addEventListener('click', () => {
        state.progTier = b.dataset.ptier as ProgressionTier;
        saveState(state);
        nextProgressionQuestion(false);
        renderSettings();
      }),
    );
    settingsPanel.querySelector<HTMLSelectElement>('#sel-prog-key')?.addEventListener('change', (e) => {
      state.progKey = (e.target as HTMLSelectElement).value;
      saveState(state);
      nextProgressionQuestion(false);
    });
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-plen]').forEach((b) =>
      b.addEventListener('click', () => {
        state.progLength = Number(b.dataset.plen);
        saveState(state);
        nextProgressionQuestion(false);
        renderSettings();
      }),
    );
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-plbl]').forEach((b) =>
      b.addEventListener('click', () => {
        state.progLabelMode = b.dataset.plbl as 'roman' | 'names';
        saveState(state);
        renderSettings();
        renderStage();
      }),
    );
    settingsPanel.querySelector<HTMLInputElement>('#chk-tonic-cue')?.addEventListener('change', (e) => {
      state.progTonicCue = (e.target as HTMLInputElement).checked;
      saveState(state);
    });
    settingsPanel.querySelector<HTMLInputElement>('#chk-start-tonic')?.addEventListener('change', (e) => {
      state.progStartTonic = (e.target as HTMLInputElement).checked;
      saveState(state);
      nextProgressionQuestion(false);
    });
    settingsPanel.querySelector<HTMLInputElement>('#chk-famous-only')?.addEventListener('change', (e) => {
      state.progFamousOnly = (e.target as HTMLInputElement).checked;
      saveState(state);
      nextProgressionQuestion(false);
    });
    bindCommonToggles();
  } else if (currentMode === 'chords') {
    settingsPanel.innerHTML = `
      <h2 class="panel-heading">Chord Quality Setup</h2>
      <div class="setting-group">
        <span class="setting-label">Presets</span>
        <div class="preset-row">
          ${Object.entries(CHORD_PRESETS)
            .map(([k, p]) => `<button type="button" class="preset-btn" data-cpreset="${k}">${p.label}</button>`)
            .join('')}
        </div>
      </div>

      <div class="setting-group">
        <span class="setting-label">Active Qualities (${state.chordIds.length})</span>
        <div class="chip-grid">
          ${CHORD_QUALITIES.map(
            (c) =>
              `<button type="button" class="chip-btn ${state.chordIds.includes(c.id) ? 'is-selected' : ''}" data-cq="${c.id}" title="${c.name}">${c.symbol}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="setting-group">
        <span class="setting-label">Voicing Style</span>
        <div class="segmented">
          <button type="button" class="seg-btn ${state.chordPlayback === 'strum' ? 'is-active' : ''}" data-cplay="strum">Rolled</button>
          <button type="button" class="seg-btn ${state.chordPlayback === 'arpeggio' ? 'is-active' : ''}" data-cplay="arpeggio">Arp</button>
          <button type="button" class="seg-btn ${state.chordPlayback === 'block' ? 'is-active' : ''}" data-cplay="block">Block</button>
        </div>
      </div>

      <div class="setting-group">
        <label class="toggle-row">
          <span>Include inversions (1st / 2nd)</span>
          <input type="checkbox" id="chk-inversions" ${state.chordInversions ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Adaptive difficulty</span>
          <input type="checkbox" id="chk-adaptive" ${state.adaptiveMode ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Auto-advance on correct</span>
          <input type="checkbox" id="chk-autoadv" ${state.autoAdvance ? 'checked' : ''} />
        </label>
      </div>
    `;

    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-cpreset]').forEach((b) =>
      b.addEventListener('click', () => {
        state.chordIds = [...CHORD_PRESETS[b.dataset.cpreset!].ids];
        saveState(state);
        nextChordQuestion(false);
        renderSettings();
      }),
    );
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-cq]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.cq!;
        if (state.chordIds.includes(id)) {
          if (state.chordIds.length <= 2) return;
          state.chordIds = state.chordIds.filter((x) => x !== id);
        } else {
          state.chordIds = [...state.chordIds, id];
        }
        saveState(state);
        nextChordQuestion(false);
        renderSettings();
      }),
    );
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-cplay]').forEach((b) =>
      b.addEventListener('click', () => {
        state.chordPlayback = b.dataset.cplay as 'strum' | 'arpeggio' | 'block';
        saveState(state);
        renderSettings();
      }),
    );
    settingsPanel.querySelector<HTMLInputElement>('#chk-inversions')?.addEventListener('change', (e) => {
      state.chordInversions = (e.target as HTMLInputElement).checked;
      saveState(state);
      nextChordQuestion(false);
    });
    bindCommonToggles();
  } else if (currentMode === 'degrees') {
    settingsPanel.innerHTML = `
      <h2 class="panel-heading">Functional Ear Setup</h2>
      <div class="setting-group">
        <label class="setting-label" for="sel-deg-key">Key Center</label>
        <select id="sel-deg-key" class="full-select">
          <option value="random" ${state.degreeKey === 'random' ? 'selected' : ''}>Randomize Key</option>
          ${KEYS.map((k) => `<option value="${k.id}" ${state.degreeKey === k.id ? 'selected' : ''}>${k.label} Major</option>`).join('')}
        </select>
      </div>

      <div class="setting-group">
        <span class="setting-label">Answer Notation</span>
        <div class="segmented">
          <button type="button" class="seg-btn ${state.degreeLabelMode === 'solfege' ? 'is-active' : ''}" data-dlbl="solfege">Solfège (Do–Ti)</button>
          <button type="button" class="seg-btn ${state.degreeLabelMode === 'numbers' ? 'is-active' : ''}" data-dlbl="numbers">Degrees (1–7)</button>
        </div>
      </div>

      <div class="setting-group">
        <label class="toggle-row">
          <span>Include chromatic tones</span>
          <input type="checkbox" id="chk-deg-chrom" ${state.degreeChromatic ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Play melodic resolution</span>
          <input type="checkbox" id="chk-deg-res" ${state.degreePlayResolution ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Adaptive difficulty</span>
          <input type="checkbox" id="chk-adaptive" ${state.adaptiveMode ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Auto-advance on correct</span>
          <input type="checkbox" id="chk-autoadv" ${state.autoAdvance ? 'checked' : ''} />
        </label>
      </div>
    `;

    settingsPanel.querySelector<HTMLSelectElement>('#sel-deg-key')?.addEventListener('change', (e) => {
      state.degreeKey = (e.target as HTMLSelectElement).value;
      saveState(state);
      nextDegreeQuestion(false);
    });
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-dlbl]').forEach((b) =>
      b.addEventListener('click', () => {
        state.degreeLabelMode = b.dataset.dlbl as 'solfege' | 'numbers';
        saveState(state);
        renderSettings();
        renderStage();
      }),
    );
    settingsPanel.querySelector<HTMLInputElement>('#chk-deg-chrom')?.addEventListener('change', (e) => {
      state.degreeChromatic = (e.target as HTMLInputElement).checked;
      saveState(state);
      nextDegreeQuestion(false);
    });
    settingsPanel.querySelector<HTMLInputElement>('#chk-deg-res')?.addEventListener('change', (e) => {
      state.degreePlayResolution = (e.target as HTMLInputElement).checked;
      saveState(state);
    });
    bindCommonToggles();
  } else {
    // Reference / Sandbox mode
    settingsPanel.innerHTML = `
      <h2 class="panel-heading">Reference &amp; Sandbox</h2>
      <div class="setting-group">
        <span class="setting-label">Library</span>
        <div class="segmented">
          <button type="button" class="seg-btn ${refTab === 'intervals' ? 'is-active' : ''}" data-rtab="intervals">Intervals</button>
          <button type="button" class="seg-btn ${refTab === 'progressions' ? 'is-active' : ''}" data-rtab="progressions">Progressions</button>
          <button type="button" class="seg-btn ${refTab === 'chords' ? 'is-active' : ''}" data-rtab="chords">Chords</button>
        </div>
      </div>

      <div class="setting-group">
        <label class="setting-label" for="sel-ref-key">Root / Key Center</label>
        <select id="sel-ref-key" class="full-select">
          ${KEYS.map((k) => `<option value="${k.id}" ${refKeyId === k.id ? 'selected' : ''}>${k.label}</option>`).join('')}
        </select>
      </div>

      ${
        refTab === 'progressions'
          ? `<div class="setting-group">
              <span class="setting-label">Filter Mode</span>
              <div class="segmented">
                <button type="button" class="seg-btn ${refMode === 'major' ? 'is-active' : ''}" data-rmode="major">Major</button>
                <button type="button" class="seg-btn ${refMode === 'minor' ? 'is-active' : ''}" data-rmode="minor">Minor</button>
              </div>
            </div>`
          : ''
      }

      <p class="feedback-detail" style="margin:4px 0 0">
        Click any card to audition it with live piano highlighting, or play the keyboard directly with your mouse or computer keys (<kbd>A</kbd>–<kbd>K</kbd>).
      </p>
    `;

    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-rtab]').forEach((b) =>
      b.addEventListener('click', () => {
        refTab = b.dataset.rtab as 'intervals' | 'progressions' | 'chords';
        renderAll();
      }),
    );
    settingsPanel.querySelector<HTMLSelectElement>('#sel-ref-key')?.addEventListener('change', (e) => {
      refKeyId = (e.target as HTMLSelectElement).value;
      renderStage();
    });
    settingsPanel.querySelectorAll<HTMLButtonElement>('[data-rmode]').forEach((b) =>
      b.addEventListener('click', () => {
        refMode = b.dataset.rmode as ModeKey;
        renderAll();
      }),
    );
  }
}

function bindCommonToggles(): void {
  settingsPanel.querySelector<HTMLInputElement>('#chk-mnemonics')?.addEventListener('change', (e) => {
    state.showMnemonics = (e.target as HTMLInputElement).checked;
    saveState(state);
    renderStage();
  });
  settingsPanel.querySelector<HTMLInputElement>('#chk-adaptive')?.addEventListener('change', (e) => {
    state.adaptiveMode = (e.target as HTMLInputElement).checked;
    saveState(state);
  });
  settingsPanel.querySelector<HTMLInputElement>('#chk-autoadv')?.addEventListener('change', (e) => {
    state.autoAdvance = (e.target as HTMLInputElement).checked;
    saveState(state);
  });
}

// ============================================================================
// RENDER STAGE
// ============================================================================

function renderStage(): void {
  if (currentMode === 'intervals') {
    renderIntervalStage();
  } else if (currentMode === 'progressions') {
    renderProgressionStage();
  } else if (currentMode === 'chords') {
    renderChordStage();
  } else if (currentMode === 'degrees') {
    renderDegreeStage();
  } else {
    renderSandboxStage();
  }
}

function renderIntervalStage(): void {
  if (!intervalQ) return;
  const q = intervalQ;
  const activePool = INTERVALS.filter((i) => state.intervalIds.includes(i.id));
  const revealed = intervalAnswered !== null;
  const isCorrect = intervalAnswered === q.interval.id;

  const dirLabel =
    q.direction === 'ascending' ? 'Ascending' : q.direction === 'descending' ? 'Descending' : 'Harmonic';

  const staffGroups =
    q.direction === 'harmonic'
      ? [{ midis: [q.rootMidi, q.targetMidi], label: q.interval.shortName, highlight: true }]
      : [
          { midis: [q.rootMidi], label: midiToNoteName(q.rootMidi, q.preferFlats) },
          { midis: [q.targetMidi], label: midiToNoteName(q.targetMidi, q.preferFlats), highlight: true },
        ];

  const mnemonicText = q.direction === 'descending' ? q.interval.descMnemonic : q.interval.ascMnemonic;

  stageContent.innerHTML = `
    <div class="stage-header">
      <h2 class="stage-title">Interval Recognition</h2>
      <span class="stage-badge">${dirLabel}</span>
    </div>

    <div class="transport-row">
      <button type="button" id="btn-play" class="btn-primary">▶ Play Interval</button>
      <button type="button" id="btn-next" class="btn-secondary">Next Question →</button>
    </div>

    <div class="staff-box">
      ${renderStaffSvg(staffGroups, { preferFlats: q.preferFlats, hidden: !revealed, caption: 'Press Play (Space) and identify the interval' })}
    </div>

    <div class="answer-grid">
      ${activePool
        .map((iv, idx) => {
          let cls = 'answer-btn';
          if (revealed) {
            if (iv.id === q.interval.id) cls += ' is-correct';
            else if (iv.id === intervalAnswered) cls += ' is-wrong';
          }
          const kHint = idx < 9 ? `<span class="ans-key">${idx + 1}</span>` : '';
          return `
            <button type="button" class="${cls}" data-ans="${iv.id}" ${revealed ? 'disabled' : ''}>
              ${kHint}
              <span class="ans-main">${iv.shortName}</span>
              <span class="ans-sub">${iv.name}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    ${
      revealed
        ? `<div class="feedback-banner ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <div class="feedback-headline">${isCorrect ? 'Correct!' : 'Not quite —'} ${q.interval.name} (${q.interval.shortName})</div>
            <div class="feedback-detail">${midiToNoteName(q.rootMidi, q.preferFlats)} → ${midiToNoteName(q.targetMidi, q.preferFlats)} · ${q.interval.semitones} semitones (${dirLabel})</div>
            ${state.showMnemonics ? `<div class="feedback-mnemonic"><strong>Song reference:</strong> ${mnemonicText}</div>` : ''}
          </div>`
        : ''
    }
  `;

  stageContent.querySelector('#btn-play')?.addEventListener('click', playCurrentInterval);
  stageContent.querySelector('#btn-next')?.addEventListener('click', () => nextIntervalQuestion(true));
  stageContent.querySelectorAll<HTMLButtonElement>('[data-ans]').forEach((btn) =>
    btn.addEventListener('click', () => answerInterval(btn.dataset.ans!)),
  );
}

function renderProgressionStage(): void {
  if (!progQ) return;
  const q = progQ;
  const pool = getChordPool(q.mode, state.progTier);
  const byId = new Map(pool.map((c) => [c.id, c]));
  const allFilled = progInput.every((v) => v !== null);
  const allCorrect = progChecked && q.chords.every((c, i) => progInput[i] === c.id);

  const labelFor = (c: RomanChordDef) =>
    state.progLabelMode === 'roman' ? c.roman : chordDisplayName(c, q.key);
  const subFor = (c: RomanChordDef) =>
    state.progLabelMode === 'roman' ? chordDisplayName(c, q.key) : c.roman;

  stageContent.innerHTML = `
    <div class="stage-header">
      <h2 class="stage-title">Chord Progression Dictation</h2>
      <span class="stage-badge">Key of ${q.key.label} ${q.mode === 'major' ? 'Major' : 'Minor'}</span>
    </div>

    <div class="transport-row">
      <button type="button" id="btn-play" class="btn-primary">▶ Play Progression</button>
      <button type="button" id="btn-tonic" class="btn-secondary">Play Tonic (${q.mode === 'major' ? 'I' : 'i'})</button>
      <button type="button" id="btn-next" class="btn-secondary">Next Progression →</button>
    </div>

    <div class="prog-slots" role="group" aria-label="Progression Answer Slots">
      ${q.chords
        .map((actual, idx) => {
          const valId = progInput[idx];
          const chosen = valId ? byId.get(valId) : null;
          let cls = 'prog-slot';
          if (idx === progPlayingSlot) cls += ' is-playing';
          if (!progChecked && idx === progActiveSlot) cls += ' is-current';
          if (chosen) cls += ' is-filled';
          if (progChecked) {
            cls += valId === actual.id ? ' is-correct' : ' is-wrong';
          }
          return `
            <button type="button" class="${cls}" data-slot="${idx}" title="${progChecked ? 'Click to audition this chord' : 'Click to select slot'}">
              <span class="slot-index">Chord ${idx + 1}</span>
              <span class="slot-value">${chosen ? labelFor(chosen) : '?'}</span>
              ${
                progChecked && valId !== actual.id
                  ? `<span class="slot-correction">→ ${labelFor(actual)}</span>`
                  : `<span class="ans-sub">${progChecked ? subFor(actual) : chosen ? subFor(chosen) : ''}</span>`
              }
            </button>
          `;
        })
        .join('')}
    </div>

    <div class="answer-grid">
      ${pool
        .map((c, idx) => {
          const kHint = idx < 9 ? `<span class="ans-key">${idx + 1}</span>` : '';
          return `
            <button type="button" class="answer-btn" data-pchoice="${c.id}" ${progChecked ? 'disabled' : ''}>
              ${kHint}
              <span class="ans-main">${labelFor(c)}</span>
              <span class="ans-sub">${subFor(c)}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    <div class="transport-row">
      ${
        !progChecked
          ? `
            <button type="button" id="btn-check-prog" class="btn-primary" ${allFilled ? '' : 'disabled style="opacity:0.5;cursor:not-allowed"'}>Check Answer</button>
            <button type="button" id="btn-clear-prog" class="btn-secondary">Clear Slots</button>
          `
          : ''
      }
    </div>

    ${
      progChecked
        ? `<div class="feedback-banner ${allCorrect ? 'is-correct' : 'is-wrong'}">
            <div class="feedback-headline">
              ${allCorrect ? 'Nailed the progression!' : 'Progression revealed:'}
              ${q.chords.map((c) => c.roman).join(' – ')}
            </div>
            <div class="feedback-detail">
              In ${q.key.label} ${q.mode}: <strong>${q.chords.map((c) => chordDisplayName(c, q.key)).join(' – ')}</strong>
              ${q.cadenceLabel ? ` · ${q.cadenceLabel}` : ''}
            </div>
            ${
              q.matchedFamous
                ? `<div class="feedback-mnemonic"><strong>${q.matchedFamous.name}:</strong> ${q.matchedFamous.examples}</div>`
                : ''
            }
          </div>`
        : ''
    }
  `;

  stageContent.querySelector('#btn-play')?.addEventListener('click', playCurrentProgression);
  stageContent.querySelector('#btn-tonic')?.addEventListener('click', playProgressionTonic);
  stageContent.querySelector('#btn-next')?.addEventListener('click', () => nextProgressionQuestion(true));

  stageContent.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.slot);
      if (progChecked) {
        const notes = q.voicings[idx];
        synth.stopAll();
        synth.playChord(notes, 1.25, 0, 'strum');
        piano.setHighlights({ active: notes, preferFlats: q.key.preferFlats });
        pianoReadout.textContent = `${q.chords[idx].roman} (${chordDisplayName(q.chords[idx], q.key)})`;
      } else {
        progActiveSlot = idx;
        renderStage();
      }
    });
  });

  stageContent.querySelectorAll<HTMLButtonElement>('[data-pchoice]').forEach((btn) =>
    btn.addEventListener('click', () => fillProgressionSlot(btn.dataset.pchoice!)),
  );
  stageContent.querySelector('#btn-check-prog')?.addEventListener('click', checkProgression);
  stageContent.querySelector('#btn-clear-prog')?.addEventListener('click', () => {
    progInput = new Array<string | null>(q.chords.length).fill(null);
    progActiveSlot = 0;
    renderStage();
  });
}

function renderChordStage(): void {
  if (!chordQ) return;
  const q = chordQ;
  const pool = CHORD_QUALITIES.filter((c) => state.chordIds.includes(c.id));
  const revealed = chordAnswered !== null;
  const isCorrect = chordAnswered === q.quality.id;
  const invText = q.inversion === 0 ? 'Root position' : q.inversion === 1 ? '1st inversion' : '2nd inversion';
  const rootName = midiToNoteName(q.rootMidi, q.preferFlats, false);

  stageContent.innerHTML = `
    <div class="stage-header">
      <h2 class="stage-title">Chord Quality Recognition</h2>
      <span class="stage-badge">${state.chordInversions ? 'With Inversions' : 'Root Position'}</span>
    </div>

    <div class="transport-row">
      <button type="button" id="btn-play" class="btn-primary">▶ Play Chord</button>
      <button type="button" id="btn-arp" class="btn-secondary">Arpeggiate</button>
      <button type="button" id="btn-next" class="btn-secondary">Next Chord →</button>
    </div>

    <div class="staff-box">
      ${renderStaffSvg([{ midis: q.notes, label: `${rootName}${q.quality.symbol}`, highlight: true }], {
        preferFlats: q.preferFlats,
        hidden: !revealed,
        caption: 'Listen to the chord color and identify its quality',
      })}
    </div>

    <div class="answer-grid">
      ${pool
        .map((c, idx) => {
          let cls = 'answer-btn';
          if (revealed) {
            if (c.id === q.quality.id) cls += ' is-correct';
            else if (c.id === chordAnswered) cls += ' is-wrong';
          }
          const kHint = idx < 9 ? `<span class="ans-key">${idx + 1}</span>` : '';
          return `
            <button type="button" class="${cls}" data-cans="${c.id}" ${revealed ? 'disabled' : ''}>
              ${kHint}
              <span class="ans-main">${c.symbol}</span>
              <span class="ans-sub">${c.name}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    ${
      revealed
        ? `<div class="feedback-banner ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <div class="feedback-headline">${isCorrect ? 'Correct!' : 'Not quite —'} ${rootName} ${q.quality.name}</div>
            <div class="feedback-detail">Formula: ${q.quality.formula} · ${invText} · Notes: ${q.notes.map((m) => midiToNoteName(m, q.preferFlats, false)).join(' – ')}</div>
          </div>`
        : ''
    }
  `;

  stageContent.querySelector('#btn-play')?.addEventListener('click', () => playCurrentChord());
  stageContent.querySelector('#btn-arp')?.addEventListener('click', () => playCurrentChord('arpeggio'));
  stageContent.querySelector('#btn-next')?.addEventListener('click', () => nextChordQuestion(true));
  stageContent.querySelectorAll<HTMLButtonElement>('[data-cans]').forEach((b) =>
    b.addEventListener('click', () => answerChord(b.dataset.cans!)),
  );
}

function renderDegreeStage(): void {
  if (!degreeQ) return;
  const q = degreeQ;
  const pool = state.degreeChromatic ? SCALE_DEGREES_MAJOR : SCALE_DEGREES_MAJOR.filter((d) => !d.chromatic);
  const revealed = degreeAnswered !== null;
  const isCorrect = degreeAnswered === q.degree.id;

  stageContent.innerHTML = `
    <div class="stage-header">
      <h2 class="stage-title">Functional Scale Degrees</h2>
      <span class="stage-badge">Key of ${q.key.label} Major</span>
    </div>

    <div class="transport-row">
      <button type="button" id="btn-play" class="btn-primary">▶ Cadence + Note</button>
      <button type="button" id="btn-note-only" class="btn-secondary">Replay Note Only</button>
      <button type="button" id="btn-next" class="btn-secondary">Next Degree →</button>
    </div>

    <div class="staff-box">
      ${renderStaffSvg(
        [
          { midis: [q.tonicMidi], label: `Do (${midiToNoteName(q.tonicMidi, q.key.preferFlats, false)})` },
          { midis: [q.targetMidi], label: `${q.degree.solfege} (${q.degree.degree})`, highlight: true },
        ],
        {
          preferFlats: q.key.preferFlats,
          hidden: !revealed,
          caption: 'Hear the I–IV–V–I cadence, then identify the scale degree',
        },
      )}
    </div>

    <div class="answer-grid">
      ${pool
        .map((d, idx) => {
          let cls = 'answer-btn';
          if (revealed) {
            if (d.id === q.degree.id) cls += ' is-correct';
            else if (d.id === degreeAnswered) cls += ' is-wrong';
          }
          const kHint = idx < 9 ? `<span class="ans-key">${idx + 1}</span>` : '';
          const main = state.degreeLabelMode === 'solfege' ? d.solfege : d.degree;
          const sub = state.degreeLabelMode === 'solfege' ? `Degree ${d.degree}` : d.solfege;
          return `
            <button type="button" class="${cls}" data-dans="${d.id}" ${revealed ? 'disabled' : ''}>
              ${kHint}
              <span class="ans-main">${main}</span>
              <span class="ans-sub">${sub}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    ${
      revealed
        ? `<div class="feedback-banner ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <div class="feedback-headline">${isCorrect ? 'Spot on!' : 'That was'} ${q.degree.solfege} (Scale Degree ${q.degree.degree})</div>
            <div class="feedback-detail">Note: ${midiToNoteName(q.targetMidi, q.key.preferFlats)} in ${q.key.label} Major (${q.degree.semitones} semitones above tonic)</div>
          </div>`
        : ''
    }
  `;

  stageContent.querySelector('#btn-play')?.addEventListener('click', () => playCurrentDegree(true));
  stageContent.querySelector('#btn-note-only')?.addEventListener('click', () => playCurrentDegree(false));
  stageContent.querySelector('#btn-next')?.addEventListener('click', () => nextDegreeQuestion(true));
  stageContent.querySelectorAll<HTMLButtonElement>('[data-dans]').forEach((b) =>
    b.addEventListener('click', () => answerDegree(b.dataset.dans!)),
  );
}

function renderSandboxStage(): void {
  const key = getKeyById(refKeyId);
  const rootMidi = 60 + key.pitchClass - (key.pitchClass > 7 ? 12 : 0);

  if (refTab === 'intervals') {
    stageContent.innerHTML = `
      <div class="stage-header">
        <h2 class="stage-title">Interval Reference Chart</h2>
        <span class="stage-badge">Root: ${midiToNoteName(rootMidi, key.preferFlats)}</span>
      </div>
      <div class="ref-grid">
        ${INTERVALS.map(
          (iv) => `
            <button type="button" class="ref-card" data-ref-iv="${iv.id}">
              <div class="ref-card-top">
                <span class="ref-title">${iv.name}</span>
                <span class="ref-code">${iv.shortName} · ${iv.semitones}st</span>
              </div>
              <div class="ref-meta">↑ ${iv.ascMnemonic}</div>
              <div class="ref-meta">↓ ${iv.descMnemonic}</div>
            </button>
          `,
        ).join('')}
      </div>
    `;
    stageContent.querySelectorAll<HTMLButtonElement>('[data-ref-iv]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const iv = INTERVALS.find((x) => x.id === btn.dataset.refIv)!;
        const target = rootMidi + iv.semitones;
        synth.playInterval(rootMidi, target, 'ascending', {
          onNotesStart: (midis) => {
            piano.setHighlights({ root: [rootMidi], active: midis, preferFlats: key.preferFlats });
          },
        });
        pianoReadout.textContent = `${iv.name}: ${midiToNoteName(rootMidi, key.preferFlats)} → ${midiToNoteName(target, key.preferFlats)}`;
      }),
    );
  } else if (refTab === 'progressions') {
    const progs = FAMOUS_PROGRESSIONS.filter((p) => p.mode === refMode);
    const pool = getChordPool(refMode, 'extended');
    const byId = new Map(pool.map((c) => [c.id, c]));

    stageContent.innerHTML = `
      <div class="stage-header">
        <h2 class="stage-title">Famous Progressions Playground</h2>
        <span class="stage-badge">Key of ${key.label} ${refMode === 'major' ? 'Major' : 'Minor'}</span>
      </div>
      <div class="ref-grid">
        ${progs
          .map((p) => {
            const chords = p.chords.map((id) => byId.get(id)!).filter(Boolean);
            const names = chords.map((c) => chordDisplayName(c, key)).join(' – ');
            return `
              <button type="button" class="ref-card" data-ref-prog="${p.id}">
                <div class="ref-card-top">
                  <span class="ref-title">${p.name}</span>
                  <span class="ref-code">${chords.map((c) => c.roman).join('–')}</span>
                </div>
                <div class="ref-meta"><strong>${names}</strong></div>
                <div class="ref-meta">${p.examples}</div>
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    stageContent.querySelectorAll<HTMLButtonElement>('[data-ref-prog]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const prog = FAMOUS_PROGRESSIONS.find((p) => p.id === btn.dataset.refProg)!;
        const chords = prog.chords.map((id) => byId.get(id)!).filter(Boolean);
        const voicings: number[][] = [];
        let prev: number[] | null = null;
        for (const c of chords) {
          const v = voiceLeadChord(key.pitchClass, c, prev);
          voicings.push(v);
          prev = v.slice(1);
        }
        synth.playProgression(voicings, null, {
          onNotesStart: (midis, idx) => {
            piano.setHighlights({ active: midis, preferFlats: key.preferFlats });
            if (idx !== undefined && chords[idx]) {
              pianoReadout.textContent = `${chords[idx].roman} — ${chordDisplayName(chords[idx], key)}`;
            }
          },
        });
      }),
    );
  } else {
    stageContent.innerHTML = `
      <div class="stage-header">
        <h2 class="stage-title">Chord Quality Reference</h2>
        <span class="stage-badge">Root: ${key.label}</span>
      </div>
      <div class="ref-grid">
        ${CHORD_QUALITIES.map(
          (c) => `
            <button type="button" class="ref-card" data-ref-chord="${c.id}">
              <div class="ref-card-top">
                <span class="ref-title">${c.name}</span>
                <span class="ref-code">${key.label}${c.symbol}</span>
              </div>
              <div class="ref-meta">Formula: ${c.formula}</div>
            </button>
          `,
        ).join('')}
      </div>
    `;
    stageContent.querySelectorAll<HTMLButtonElement>('[data-ref-chord]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const c = CHORD_QUALITIES.find((x) => x.id === btn.dataset.refChord)!;
        const notes = c.intervals.map((iv) => rootMidi + iv);
        synth.stopAll();
        synth.playChord(notes, 1.5, 0, 'strum');
        piano.setHighlights({ root: [notes[0]], active: notes.slice(1), preferFlats: key.preferFlats });
        pianoReadout.textContent = `${key.label}${c.symbol}: ${notes.map((m) => midiToNoteName(m, key.preferFlats, false)).join(' – ')}`;
      }),
    );
  }
}

// ============================================================================
// MASTERY MODAL
// ============================================================================

function openStatsModal(): void {
  renderStatsModalBody();
  statsModal.classList.remove('is-hidden');
}

function closeStatsModal(): void {
  statsModal.classList.add('is-hidden');
}

function renderStatsModalBody(): void {
  const sections: Array<{ title: string; prefix: string }> = [
    { title: 'Intervals', prefix: 'interval' },
    { title: 'Progression Chords', prefix: 'prog' },
    { title: 'Chord Qualities', prefix: 'chord' },
    { title: 'Scale Degrees', prefix: 'degree' },
  ];

  const blocks = sections
    .map((sec) => {
      const entries = Object.entries(state.mastery)
        .filter(([k, s]) => k.startsWith(`${sec.prefix}:`) && s.attempts > 0)
        .map(([k, s]) => ({
          id: k.slice(sec.prefix.length + 1),
          acc: Math.round((s.correct / s.attempts) * 100),
          correct: s.correct,
          attempts: s.attempts,
        }))
        .sort((a, b) => a.acc - b.acc);

      if (entries.length === 0) return '';
      return `
        <div>
          <h3 class="setting-label" style="margin:0 0 8px">${sec.title}</h3>
          <div class="mastery-list">
            ${entries
              .map((e) => {
                const fillCls = e.acc < 65 ? 'is-weak' : e.acc >= 85 ? 'is-strong' : '';
                return `
                  <div class="mastery-item">
                    <div class="mastery-top">
                      <span>${e.id}</span>
                      <span>${e.acc}% (${e.correct}/${e.attempts})</span>
                    </div>
                    <div class="mastery-bar">
                      <div class="mastery-fill ${fillCls}" style="width:${e.acc}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    })
    .filter(Boolean);

  statsModalBody.innerHTML =
    blocks.length > 0
      ? blocks.join('')
      : `<p class="feedback-detail">Complete a few exercises to see your per-interval and per-chord mastery breakdown here.</p>`;
}

// ============================================================================
// KEYBOARD SHORTCUTS & COMPUTER-KEYBOARD PIANO
// ============================================================================

const PIANO_KEY_MAP: Record<string, number> = {
  a: 60, // C4
  w: 61,
  s: 62,
  e: 63,
  d: 64,
  f: 65,
  t: 66,
  g: 67,
  y: 68,
  h: 69,
  u: 70,
  j: 71,
  k: 72, // C5
};

function handleKeyDown(e: KeyboardEvent): void {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (!statsModal.classList.contains('is-hidden')) {
    if (e.key === 'Escape') closeStatsModal();
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    if (currentMode === 'intervals') playCurrentInterval();
    else if (currentMode === 'progressions') playCurrentProgression();
    else if (currentMode === 'chords') playCurrentChord();
    else if (currentMode === 'degrees') playCurrentDegree(true);
    return;
  }

  if (e.key === 'Enter') {
    e.preventDefault();
    if (currentMode === 'intervals') nextIntervalQuestion(true);
    else if (currentMode === 'progressions') {
      if (!progChecked && progInput.every((v) => v !== null)) checkProgression();
      else nextProgressionQuestion(true);
    } else if (currentMode === 'chords') nextChordQuestion(true);
    else if (currentMode === 'degrees') nextDegreeQuestion(true);
    return;
  }

  if (e.key.toLowerCase() === 't' && currentMode === 'progressions') {
    playProgressionTonic();
    return;
  }

  if (e.key === 'Backspace' && currentMode === 'progressions' && !progChecked) {
    if (progInput[progActiveSlot] !== null) {
      progInput[progActiveSlot] = null;
    } else if (progActiveSlot > 0) {
      progActiveSlot -= 1;
      progInput[progActiveSlot] = null;
    }
    renderStage();
    return;
  }

  // Number keys 1-9 for quick answers
  if (/^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    if (currentMode === 'intervals' && intervalAnswered === null) {
      const pool = INTERVALS.filter((i) => state.intervalIds.includes(i.id));
      if (pool[idx]) answerInterval(pool[idx].id);
    } else if (currentMode === 'progressions' && !progChecked && progQ) {
      const pool = getChordPool(progQ.mode, state.progTier);
      if (pool[idx]) fillProgressionSlot(pool[idx].id);
    } else if (currentMode === 'chords' && chordAnswered === null) {
      const pool = CHORD_QUALITIES.filter((c) => state.chordIds.includes(c.id));
      if (pool[idx]) answerChord(pool[idx].id);
    } else if (currentMode === 'degrees' && degreeAnswered === null) {
      const pool = state.degreeChromatic ? SCALE_DEGREES_MAJOR : SCALE_DEGREES_MAJOR.filter((d) => !d.chromatic);
      if (pool[idx]) answerDegree(pool[idx].id);
    }
    return;
  }

  // Sandbox playable computer keyboard
  if (currentMode === 'sandbox' && !e.repeat) {
    const midi = PIANO_KEY_MAP[e.key.toLowerCase()];
    if (midi !== undefined) {
      synth.playNote(midi, 1.0);
      piano.flashKey(midi);
      pianoReadout.textContent = midiToNoteName(midi, false, true);
    }
  }
}

init();
