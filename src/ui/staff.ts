// Crisp SVG musical staff renderer (Treble + optional Bass ledger/clef)

const SHARP_DIATONIC: Array<{ step: number; acc: '' | '♯' }> = [
  { step: 0, acc: '' },  // C
  { step: 0, acc: '♯' }, // C#
  { step: 1, acc: '' },  // D
  { step: 1, acc: '♯' }, // D#
  { step: 2, acc: '' },  // E
  { step: 3, acc: '' },  // F
  { step: 3, acc: '♯' }, // F#
  { step: 4, acc: '' },  // G
  { step: 4, acc: '♯' }, // G#
  { step: 5, acc: '' },  // A
  { step: 5, acc: '♯' }, // A#
  { step: 6, acc: '' },  // B
];

const FLAT_DIATONIC: Array<{ step: number; acc: '' | '♭' }> = [
  { step: 0, acc: '' },  // C
  { step: 1, acc: '♭' }, // Db
  { step: 1, acc: '' },  // D
  { step: 2, acc: '♭' }, // Eb
  { step: 2, acc: '' },  // E
  { step: 3, acc: '' },  // F
  { step: 4, acc: '♭' }, // Gb
  { step: 4, acc: '' },  // G
  { step: 5, acc: '♭' }, // Ab
  { step: 5, acc: '' },  // A
  { step: 6, acc: '♭' }, // Bb
  { step: 6, acc: '' },  // B
];

function midiToDiatonic(midi: number, preferFlats: boolean): { diatonic: number; acc: string } {
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  const entry = preferFlats ? FLAT_DIATONIC[pc] : SHARP_DIATONIC[pc];
  // C4 (midi 60) -> octave 4, step 0 -> 28
  return { diatonic: octave * 7 + entry.step, acc: entry.acc };
}

export interface StaffNoteGroup {
  midis: number[];
  label?: string;
  highlight?: boolean;
}

/**
 * Renders a clean treble (or bass if all notes are low) SVG staff.
 */
export function renderStaffSvg(
  groups: StaffNoteGroup[],
  options: { preferFlats?: boolean; hidden?: boolean; caption?: string } = {},
): string {
  const width = 420;
  const height = 112;
  const lineGap = 10;
  const topLineY = 30; // F5 in treble (diatonic 38) or A3 in bass (diatonic 26)
  const bottomLineY = topLineY + lineGap * 4; // E4 (30) in treble or G2 (18) in bass

  const allMidis = groups.flatMap((g) => g.midis);
  const avgMidi = allMidis.length > 0 ? allMidis.reduce((a, b) => a + b, 0) / allMidis.length : 64;
  const useBass = avgMidi < 56;
  const topLineDiatonic = useBass ? 26 : 38; // A3 or F5

  const lines: string[] = [];
  for (let i = 0; i < 5; i++) {
    const y = topLineY + i * lineGap;
    lines.push(`<line x1="16" y1="${y}" x2="${width - 16}" y2="${y}" class="staff-line"/>`);
  }

  const clefChar = useBass ? '𝄢' : '𝄞';
  const clefY = useBass ? topLineY + 26 : topLineY + 34;
  const clefSize = useBass ? 34 : 46;

  let notesMarkup = '';

  if (options.hidden || groups.length === 0) {
    notesMarkup = `<text x="${width / 2 + 12}" y="${topLineY + 25}" text-anchor="middle" class="staff-placeholder">${
      options.caption ?? 'Listen & identify'
    }</text>`;
  } else {
    const usableStart = 84;
    const usableWidth = width - usableStart - 34;
    const stepX = groups.length === 1 ? 0 : usableWidth / (groups.length - 1);

    groups.forEach((group, gIdx) => {
      const baseX = groups.length === 1 ? width / 2 + 10 : usableStart + gIdx * stepX;
      const mapped = group.midis
        .map((m) => ({ midi: m, ...midiToDiatonic(m, options.preferFlats ?? false) }))
        .sort((a, b) => a.diatonic - b.diatonic);

      // Compute ledger lines needed for this chord/note
      const minD = mapped[0]?.diatonic ?? topLineDiatonic - 8;
      const maxD = mapped[mapped.length - 1]?.diatonic ?? topLineDiatonic;
      const bottomD = topLineDiatonic - 8;

      const ledgers: string[] = [];
      for (let d = bottomD - 2; d >= minD; d -= 2) {
        const y = topLineY + ((topLineDiatonic - d) * lineGap) / 2;
        ledgers.push(`<line x1="${baseX - 11}" y1="${y}" x2="${baseX + 11}" y2="${y}" class="staff-ledger"/>`);
      }
      for (let d = topLineDiatonic + 2; d <= maxD; d += 2) {
        const y = topLineY + ((topLineDiatonic - d) * lineGap) / 2;
        ledgers.push(`<line x1="${baseX - 11}" y1="${y}" x2="${baseX + 11}" y2="${y}" class="staff-ledger"/>`);
      }

      let prevD = -999;
      let shiftedRight = false;
      const heads = mapped.map((n) => {
        const y = topLineY + ((topLineDiatonic - n.diatonic) * lineGap) / 2;
        // Offset notehead slightly if adjacent diatonic step (a 2nd)
        if (n.diatonic - prevD === 1 && !shiftedRight) {
          shiftedRight = true;
        } else {
          shiftedRight = false;
        }
        prevD = n.diatonic;
        const cx = shiftedRight ? baseX + 10 : baseX;
        const accMarkup = n.acc
          ? `<text x="${baseX - 16}" y="${y + 4}" class="staff-accidental">${n.acc}</text>`
          : '';
        const cls = group.highlight ? 'staff-note is-highlight' : 'staff-note';
        return `${accMarkup}<ellipse cx="${cx}" cy="${y}" rx="6.2" ry="4.5" transform="rotate(-18 ${cx} ${y})" class="${cls}"/>`;
      });

      const labelMarkup = group.label
        ? `<text x="${baseX}" y="${height - 6}" text-anchor="middle" class="staff-label">${group.label}</text>`
        : '';

      notesMarkup += `${ledgers.join('')}${heads.join('')}${labelMarkup}`;
    });
  }

  return `
    <svg viewBox="0 0 ${width} ${height}" class="staff-svg" role="img" aria-label="Musical staff notation">
      ${lines.join('')}
      <line x1="16" y1="${topLineY}" x2="16" y2="${bottomLineY}" class="staff-bar"/>
      <line x1="${width - 16}" y1="${topLineY}" x2="${width - 16}" y2="${bottomLineY}" class="staff-bar"/>
      <text x="26" y="${clefY}" font-size="${clefSize}" class="staff-clef">${clefChar}</text>
      ${notesMarkup}
    </svg>
  `;
}
