// Pure data model and 简谱 score builder for the in-browser Composer studio.
import type { Voice } from './audio.ts';

export interface ComposerNote {
  degree: string; // '0' | '1'..'7'
  accidental: '' | '#' | 'b';
  octave: -1 | 0 | 1;
  beats: 0.5 | 1 | 1.5 | 2 | 4;
}

export type BassChord = '' | '1,' | '6,,' | '4,' | '5,,' | '2,' | '3,';

export interface ComposerDraft {
  title: string;
  key: 'C' | 'G' | 'F' | 'D';
  meter: 2 | 3 | 4;
  tempo: number;
  instrument: Voice;
  notes: ComposerNote[];
  bass: BassChord[];
}

export const composerTemplates: { id: string; label: string; draft: ComposerDraft }[] = [
  {
    id: 'pentatonic',
    label: '五声问句与答句',
    draft: {
      title: '我的第一段五声旋律',
      key: 'C',
      meter: 4,
      tempo: 84,
      instrument: 'piano',
      notes: [
        { degree: '1', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '6', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 2 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 2 },
        { degree: '1', accidental: '', octave: 0, beats: 2 },
      ],
      bass: ['1,', '6,,', '4,', '5,,'],
    },
  },
  {
    id: 'waltz',
    label: '3/4 三拍小圆舞曲',
    draft: {
      title: '三拍小曲',
      key: 'G',
      meter: 3,
      tempo: 96,
      instrument: 'piano',
      notes: [
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '6', accidental: '', octave: 0, beats: 2 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '4', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '1', accidental: '', octave: 0, beats: 2 },
        { degree: '0', accidental: '', octave: 0, beats: 1 },
      ],
      bass: ['1,', '4,', '5,,', '1,'],
    },
  },
  {
    id: 'twinkle-motif',
    label: '小星星骨架',
    draft: {
      title: '小星星变奏练习',
      key: 'C',
      meter: 4,
      tempo: 88,
      instrument: 'piano',
      notes: [
        { degree: '1', accidental: '', octave: 0, beats: 1 },
        { degree: '1', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '6', accidental: '', octave: 0, beats: 1 },
        { degree: '6', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 2 },
        { degree: '4', accidental: '', octave: 0, beats: 1 },
        { degree: '4', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '1', accidental: '', octave: 0, beats: 2 },
      ],
      bass: ['1,', '4,', '4,', '5,,'],
    },
  },
  {
    id: 'canon-motif',
    label: '卡农流行和弦',
    draft: {
      title: '我的卡农风旋律',
      key: 'C',
      meter: 4,
      tempo: 82,
      instrument: 'piano',
      notes: [
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '4', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '1', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '4', accidental: '', octave: 0, beats: 1 },
        { degree: '2', accidental: '', octave: 0, beats: 1 },
        { degree: '3', accidental: '', octave: 0, beats: 1 },
        { degree: '4', accidental: '', octave: 0, beats: 1 },
        { degree: '5', accidental: '', octave: 0, beats: 2 },
        { degree: '1', accidental: '', octave: 1, beats: 2 },
      ],
      bass: ['1,', '6,,', '4,', '5,,'],
    },
  },
  {
    id: 'blank',
    label: '空白草稿',
    draft: {
      title: '未命名旋律',
      key: 'C',
      meter: 4,
      tempo: 80,
      instrument: 'piano',
      notes: [],
      bass: [],
    },
  },
];

function formatNoteToken(note: ComposerNote) {
  const oct = note.octave > 0 ? "'" : note.octave < 0 ? ',' : '';
  const pitch = note.degree === '0' ? '0' : `${note.accidental}${note.degree}${oct}`;
  if (note.beats === 0.5) return `${pitch}_`;
  if (note.beats === 1) return pitch;
  if (note.beats === 1.5) return `${pitch}.`;
  if (note.beats === 2) return `${pitch} -`;
  return `${pitch} - - -`;
}

/** Builds a bar-aligned 简谱 score (and optional left-hand bass part) from composer notes. */
export function buildComposerScore(draft: ComposerDraft) {
  const { key, meter, notes } = draft;
  const bars: string[][] = [];
  let current: string[] = [];
  let sum = 0;
  for (const note of notes) {
    if (sum + note.beats > meter + 1e-6 && current.length) {
      let rem = Math.round((meter - sum) * 2) / 2;
      while (rem >= 1) {
        current.push('0');
        rem -= 1;
      }
      if (rem >= 0.5) current.push('0_');
      bars.push(current);
      current = [];
      sum = 0;
    }
    current.push(formatNoteToken(note));
    sum += note.beats;
    if (Math.abs(sum - meter) < 1e-6) {
      bars.push(current);
      current = [];
      sum = 0;
    }
  }
  if (current.length) {
    let rem = Math.round((meter - sum) * 2) / 2;
    while (rem >= 1) {
      current.push('0');
      rem -= 1;
    }
    if (rem >= 0.5) current.push('0_');
    bars.push(current);
  }
  const score = bars.length
    ? `1=${key} ${meter}/4 | ${bars.map(bar => bar.join(' ')).join(' | ')} ||`
    : `1=${key} ${meter}/4 | ${Array.from({ length: meter }, () => '0').join(' ')} ||`;

  const hasBass = draft.bass.some(Boolean);
  const left =
    hasBass && bars.length
      ? `1=${key} ${meter}/4 | ${bars
          .map((_, i) => {
            const root = draft.bass[i];
            if (!root) return Array.from({ length: meter }, () => '0').join(' ');
            if (meter === 2) return `${root} -`;
            if (meter === 3) return `${root} - -`;
            return `${root} - - -`;
          })
          .join(' | ')} ||`
      : undefined;
  return { score, left, barCount: Math.max(1, bars.length) };
}
