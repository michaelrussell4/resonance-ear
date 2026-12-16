import { midiToNoteName } from '../theory/music';

export interface PianoHighlight {
  root?: number[];
  active?: number[];
  correct?: number[];
  preferFlats?: boolean;
}

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

export class InteractivePiano {
  private container: HTMLElement;
  private startMidi: number;
  private endMidi: number;
  private onNoteClick?: (midi: number) => void;
  private keyEls = new Map<number, HTMLButtonElement>();
  private labelEls = new Map<number, HTMLSpanElement>();

  constructor(
    container: HTMLElement,
    options: { startMidi?: number; endMidi?: number; onNoteClick?: (midi: number) => void } = {},
  ) {
    this.container = container;
    this.startMidi = options.startMidi ?? 48; // C3
    this.endMidi = options.endMidi ?? 84; // C6
    this.onNoteClick = options.onNoteClick;
    this.render();
  }

  private render(): void {
    this.container.innerHTML = '';
    this.keyEls.clear();
    this.labelEls.clear();

    const wrapper = document.createElement('div');
    wrapper.className = 'piano-keys';
    wrapper.setAttribute('role', 'group');
    wrapper.setAttribute('aria-label', 'Interactive Piano Keyboard');

    // Count white keys for percentage positioning of black keys
    const whiteMidis: number[] = [];
    for (let m = this.startMidi; m <= this.endMidi; m++) {
      if (!BLACK_PCS.has(m % 12)) whiteMidis.push(m);
    }

    const whiteCount = whiteMidis.length;
    const whiteWidthPct = 100 / whiteCount;

    // Render white keys first
    whiteMidis.forEach((midi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'piano-key white-key';
      btn.dataset.midi = String(midi);
      btn.style.width = `${whiteWidthPct}%`;
      const name = midiToNoteName(midi, false, true);
      btn.setAttribute('aria-label', name);

      const label = document.createElement('span');
      label.className = 'piano-key-label';
      if (midi % 12 === 0) {
        label.textContent = name;
        label.classList.add('is-c-marker');
      }
      btn.appendChild(label);

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.flashKey(midi);
        this.onNoteClick?.(midi);
      });

      wrapper.appendChild(btn);
      this.keyEls.set(midi, btn);
      this.labelEls.set(midi, label);
    });

    // Render black keys overlaid
    let whiteIdx = -1;
    for (let m = this.startMidi; m <= this.endMidi; m++) {
      const pc = m % 12;
      if (!BLACK_PCS.has(pc)) {
        whiteIdx++;
        continue;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'piano-key black-key';
      btn.dataset.midi = String(m);
      const blackW = whiteWidthPct * 0.62;
      const leftPct = (whiteIdx + 1) * whiteWidthPct - blackW / 2;
      btn.style.width = `${blackW}%`;
      btn.style.left = `${leftPct}%`;
      btn.setAttribute('aria-label', midiToNoteName(m, false, true));

      const label = document.createElement('span');
      label.className = 'piano-key-label';
      btn.appendChild(label);

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.flashKey(m);
        this.onNoteClick?.(m);
      });

      wrapper.appendChild(btn);
      this.keyEls.set(m, btn);
      this.labelEls.set(m, label);
    }

    this.container.appendChild(wrapper);
  }

  public flashKey(midi: number, ms = 260): void {
    const el = this.keyEls.get(midi);
    if (!el) return;
    el.classList.add('is-pressed');
    window.setTimeout(() => el.classList.remove('is-pressed'), ms);
  }

  public setHighlights(hl: PianoHighlight): void {
    const rootSet = new Set(hl.root ?? []);
    const activeSet = new Set(hl.active ?? []);
    const correctSet = new Set(hl.correct ?? []);
    const preferFlats = hl.preferFlats ?? false;

    for (const [midi, el] of this.keyEls.entries()) {
      el.classList.remove('is-root', 'is-active', 'is-correct');
      const label = this.labelEls.get(midi);
      if (label) {
        if (midi % 12 === 0) {
          label.textContent = midiToNoteName(midi, false, true);
          label.classList.add('is-c-marker');
        } else {
          label.textContent = '';
          label.classList.remove('is-c-marker');
        }
      }

      const isHl = rootSet.has(midi) || activeSet.has(midi) || correctSet.has(midi);
      if (rootSet.has(midi)) el.classList.add('is-root');
      else if (correctSet.has(midi)) el.classList.add('is-correct');
      else if (activeSet.has(midi)) el.classList.add('is-active');

      if (isHl && label) {
        label.textContent = midiToNoteName(midi, preferFlats, false);
        label.classList.remove('is-c-marker');
      }
    }
  }

  public clearHighlights(): void {
    this.setHighlights({});
  }
}
