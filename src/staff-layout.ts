// Pure five-line staff engraving layout derived directly from our Jianpu AST.
// Replaces 1.37 MB of OpenSheetMusicDisplay with deterministic, < 1 ms layout math
// supporting treble/bass/alto clefs, grand staff, key & time signatures, ledger lines,
// accidentals, dots, ties, triplets, rehearsal marks, A-B loop shading, and real-time note indices.
import { Note, Scale } from 'tonal';
import { jianpuPitch } from './jianpu.ts';
import type { Jianpu, JianpuNote } from './jianpu.ts';

export type ClefKind = 'treble' | 'bass' | 'alto';

export const LINE_GAP = 10;
export const HALF_STEP = 5;
export const STAFF_HEIGHT = LINE_GAP * 4; // 40px

const letterIndex: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

const bottomLineStep: Record<ClefKind, number> = {
  treble: 4 * 7 + 2, // E4 = 30
  bass: 2 * 7 + 4, // G2 = 18
  alto: 3 * 7 + 3, // F3 = 24
};

const keyFifths: Record<string, number> = {
  C: 0,
  G: 1,
  D: 2,
  A: 3,
  E: 4,
  B: 5,
  'F#': 6,
  F: -1,
  Bb: -2,
  Eb: -3,
  Ab: -4,
  Db: -5,
};

const sharpSteps: Record<ClefKind, number[]> = {
  treble: [38, 35, 39, 36, 33, 37], // F5 C5 G5 D5 A4 E5
  bass: [24, 21, 25, 22, 19, 23], // F3 C3 G3 D3 A2 E3
  alto: [31, 28, 32, 29, 26, 30], // F4 C4 G4 D4 A3 E4
};

const flatSteps: Record<ClefKind, number[]> = {
  treble: [34, 37, 33, 36, 32, 35], // B4 E5 A4 D5 G4 C5
  bass: [20, 23, 19, 22, 18, 21], // B2 E3 A2 D3 G2 C3
  alto: [27, 30, 26, 29, 25, 28], // B3 E4 A3 D4 G3 C4
};

export function diatonicStep(letter: string, octave: number): number {
  return octave * 7 + (letterIndex[letter.toUpperCase()] ?? 0);
}

export function stepToY(step: number, clef: ClefKind): number {
  return STAFF_HEIGHT - (step - bottomLineStep[clef]) * HALF_STEP;
}

export function ledgerYs(step: number, clef: ClefKind): number[] {
  const bottom = bottomLineStep[clef];
  const top = bottom + 8;
  const ys: number[] = [];
  if (step <= bottom - 2) {
    for (let s = bottom - 2; s >= step; s -= 2) ys.push(stepToY(s, clef));
  } else if (step >= top + 2) {
    for (let s = top + 2; s <= step; s += 2) ys.push(stepToY(s, clef));
  }
  return ys;
}

export function keySignatureGlyphs(key: string, clef: ClefKind): { symbol: '♯' | '♭'; y: number }[] {
  const count = keyFifths[key] ?? 0;
  if (count === 0) return [];
  if (count > 0) {
    return sharpSteps[clef].slice(0, count).map(step => ({ symbol: '♯' as const, y: stepToY(step, clef) }));
  }
  return flatSteps[clef].slice(0, -count).map(step => ({ symbol: '♭' as const, y: stepToY(step, clef) }));
}

export interface StaffBeamSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  level: 1 | 2;
}

export interface StaffBeamGroup {
  indices: number[];
  stemDir: 1 | -1;
  segments: StaffBeamSegment[];
}

export interface StaffEventItem {
  kind: 'note' | 'rest';
  tokenIndex: number;
  noteOrdinal: number; // 0-based count of notes/rests across the part
  beatStart: number;
  beats: number;
  baseBeats: number; // beat length before tuplet scaling
  dot: boolean;
  tie: boolean;
  tuplet?: 'start' | 'middle' | 'stop';
  degree: number;
  pitch?: string;
  step?: number;
  y: number;
  accidental?: '♯' | '♭' | '♮';
  ledgers: number[];
  head: 'whole' | 'half' | 'filled';
  flags: 0 | 1 | 2;
  stemDir: 1 | -1; // -1 up, +1 down
  beamed?: boolean;
  stemEndY?: number;
  x: number;
}

export interface StaffBarLayout {
  barNumber: number; // 1-based
  x: number;
  width: number;
  leftRepeat?: boolean;
  rightBar: 'single' | 'final' | 'repeat-end';
  mark?: string;
  upper: StaffEventItem[];
  upperBeams: StaffBeamGroup[];
  lower?: StaffEventItem[];
  lowerBeams?: StaffBeamGroup[];
}

export interface StaffSystemLayout {
  index: number;
  y: number;
  bars: StaffBarLayout[];
  clef: ClefKind;
  grand: boolean;
  key: string;
  beats: number;
  beatType: number;
  headerWidth: number;
  width: number;
}

interface RawBar {
  tokens: { note: JianpuNote; tokenIndex: number; ordinal: number }[];
  leftRepeat?: boolean;
  rightBar: 'single' | 'final' | 'repeat-end';
}

function splitBars(score: Jianpu): RawBar[] {
  const list: RawBar[] = [{ tokens: [], rightBar: 'single' }];
  let ordinal = 0;
  score.tokens.forEach((token, tokenIndex) => {
    const current = list[list.length - 1];
    if (token.kind === 'bar') {
      if (token.style === 'repeat-start') {
        if (current.tokens.length) list.push({ tokens: [], leftRepeat: true, rightBar: 'single' });
        else current.leftRepeat = true;
        return;
      }
      current.rightBar = token.style === 'repeat-end' ? 'repeat-end' : token.style === 'final' ? 'final' : 'single';
      list.push({ tokens: [], rightBar: 'single' });
    } else if (token.kind !== 'dash') {
      current.tokens.push({ note: token, tokenIndex, ordinal: ordinal++ });
    }
  });
  return list.filter(bar => bar.tokens.length > 0);
}

function classifyNoteVisual(note: JianpuNote): { head: 'whole' | 'half' | 'filled'; flags: 0 | 1 | 2; dot: boolean } {
  const scaled = Math.round(note.beats * (note.tuplet ? 1.5 : 1) * 4);
  if (scaled >= 16) return { head: 'whole', flags: 0, dot: false };
  if (scaled >= 12) return { head: 'half', flags: 0, dot: true };
  if (scaled >= 8) return { head: 'half', flags: 0, dot: false };
  if (scaled >= 6) return { head: 'filled', flags: 0, dot: true };
  if (scaled >= 4) return { head: 'filled', flags: 0, dot: false };
  if (scaled >= 3) return { head: 'filled', flags: 1, dot: true };
  if (scaled >= 2) return { head: 'filled', flags: 1, dot: false };
  return { head: 'filled', flags: 2, dot: false };
}

function buildBarItems(
  score: Jianpu,
  raw: RawBar,
  clef: ClefKind,
  barStartX: number,
  barWidth: number,
): StaffEventItem[] {
  const scaleNotes = Scale.get(`${score.key} major`).notes;
  const keyAlterMap = new Map<string, number>();
  for (const name of scaleNotes) {
    const parsed = Note.get(name);
    keyAlterMap.set(parsed.letter, parsed.alt);
  }
  const padLeft = raw.leftRepeat ? 20 : 14;
  const padRight = raw.rightBar === 'single' ? 12 : 18;
  const innerWidth = Math.max(40, barWidth - padLeft - padRight);
  const totalBeats = raw.tokens.reduce((sum, item) => sum + item.note.beats, 0) || 1;
  const middleStep = bottomLineStep[clef] + 4;

  // Track active bar-local accidentals per letter+octave so naturals show cleanly.
  const barAccidental = new Map<string, number>();
  let beatCursor = 0;

  return raw.tokens.map(({ note, tokenIndex, ordinal }) => {
    const beatStart = beatCursor;
    const x = barStartX + padLeft + (beatStart / totalBeats) * innerWidth;
    beatCursor += note.beats;
    const vis = classifyNoteVisual(note);
    if (note.kind === 'rest') {
      return {
        kind: 'rest',
        tokenIndex,
        noteOrdinal: ordinal,
        beatStart,
        beats: note.beats,
        baseBeats: note.beats * (note.tuplet ? 1.5 : 1),
        dot: vis.dot,
        tie: false,
        tuplet: note.tuplet,
        degree: 0,
        y: STAFF_HEIGHT / 2,
        ledgers: [],
        head: vis.head,
        flags: vis.flags,
        stemDir: -1,
        x,
      };
    }
    const pitch = jianpuPitch(score, note);
    const parsed = Note.get(pitch);
    const step = diatonicStep(parsed.letter, parsed.oct ?? 4);
    const y = stepToY(step, clef);
    const stateKey = `${parsed.letter}${parsed.oct ?? 4}`;
    const expectedAlt = barAccidental.has(stateKey)
      ? barAccidental.get(stateKey)!
      : (keyAlterMap.get(parsed.letter) ?? 0);
    let accidental: '♯' | '♭' | '♮' | undefined;
    if (parsed.alt !== expectedAlt || note.accidental !== 0) {
      accidental = parsed.alt > 0 ? '♯' : parsed.alt < 0 ? '♭' : '♮';
      barAccidental.set(stateKey, parsed.alt);
    }
    return {
      kind: 'note',
      tokenIndex,
      noteOrdinal: ordinal,
      beatStart,
      beats: note.beats,
      baseBeats: note.beats * (note.tuplet ? 1.5 : 1),
      dot: vis.dot,
      tie: note.tie,
      tuplet: note.tuplet,
      degree: note.degree,
      pitch,
      step,
      y,
      accidental,
      ledgers: ledgerYs(step, clef),
      head: vis.head,
      flags: vis.flags,
      stemDir: step >= middleStep ? 1 : -1,
      x,
    };
  });
}

/**
 * Groups consecutive 8th/16th notes within each beat (or dotted-quarter beat in 6/8) into
 * publication-style horizontal/sloped beam groups and sets aligned stem endpoints.
 */
function computeBeams(items: StaffEventItem[], clef: ClefKind, beatType: number): StaffBeamGroup[] {
  const groupBeats = beatType === 8 ? 1.5 : 1;
  const middleStep = bottomLineStep[clef] + 4;
  const runs: number[][] = [];
  let current: number[] = [];
  let currentBucket = -1;
  let inTuplet = false;

  const flush = () => {
    if (current.length >= 2) runs.push(current);
    current = [];
    currentBucket = -1;
  };

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind !== 'note' || item.flags < 1) {
      flush();
      inTuplet = false;
      continue;
    }
    if (item.tuplet === 'start') {
      flush();
      inTuplet = true;
      current = [i];
      currentBucket = -2;
      continue;
    }
    if (inTuplet) {
      current.push(i);
      if (item.tuplet === 'stop') {
        flush();
        inTuplet = false;
      }
      continue;
    }
    const bucket = Math.floor((item.beatStart + 1e-5) / groupBeats);
    if (current.length && bucket !== currentBucket) {
      flush();
    }
    current.push(i);
    currentBucket = bucket;
  }
  flush();

  return runs.map(indices => {
    const notes = indices.map(i => items[i]);
    const avgStep = notes.reduce((s, n) => s + (n.step ?? middleStep), 0) / notes.length;
    const stemDir: 1 | -1 = avgStep >= middleStep ? 1 : -1;
    const stemOffsetX = stemDir === -1 ? 4.8 : -4.8;
    const xs = notes.map(n => n.x + stemOffsetX);
    const firstX = xs[0];
    const lastX = xs[xs.length - 1];
    const spanX = Math.max(1, lastX - firstX);
    const hasSixteenth = notes.some(n => n.flags === 2);
    const minStem = hasSixteenth ? 28 : 24;

    const rawDelta = (notes[notes.length - 1].y - notes[0].y) * 0.42;
    const delta = Math.max(-9, Math.min(9, rawDelta));
    // Start with an initial line at notes[0].y -> notes[0].y + delta, then push outward to clear every notehead.
    let yStart = notes[0].y + stemDir * minStem;
    let yEnd = yStart + delta;

    for (let k = 0; k < notes.length; k++) {
      const t = (xs[k] - firstX) / spanX;
      const beamYAtK = yStart + t * (yEnd - yStart);
      const requiredY = notes[k].y + stemDir * minStem;
      if (stemDir === -1 && beamYAtK > requiredY) {
        const shift = requiredY - beamYAtK;
        yStart += shift;
        yEnd += shift;
      } else if (stemDir === 1 && beamYAtK < requiredY) {
        const shift = requiredY - beamYAtK;
        yStart += shift;
        yEnd += shift;
      }
    }

    const beamYAt = (x: number) => yStart + ((x - firstX) / spanX) * (yEnd - yStart);
    for (let k = 0; k < notes.length; k++) {
      notes[k].beamed = true;
      notes[k].stemDir = stemDir;
      notes[k].stemEndY = beamYAt(xs[k]);
    }

    const segments: StaffBeamSegment[] = [{ x1: firstX, y1: yStart, x2: lastX, y2: yEnd, level: 1 }];

    // Secondary 16th-note beams (inset toward the noteheads by 5.2px).
    if (hasSixteenth) {
      const insetY = -stemDir * 5.2;
      let k = 0;
      while (k < notes.length) {
        if (notes[k].flags < 2) {
          k += 1;
          continue;
        }
        let end = k;
        while (end + 1 < notes.length && notes[end + 1].flags === 2) end += 1;
        if (end > k) {
          segments.push({
            x1: xs[k],
            y1: beamYAt(xs[k]) + insetY,
            x2: xs[end],
            y2: beamYAt(xs[end]) + insetY,
            level: 2,
          });
        } else {
          // Single 16th note paired with an 8th/dotted-8th: draw a crisp inward stub beam.
          const stubDir = k === 0 ? 1 : -1;
          const x1 = xs[k];
          const x2 = x1 + stubDir * Math.min(9, spanX * 0.35);
          segments.push({
            x1,
            y1: beamYAt(x1) + insetY,
            x2,
            y2: beamYAt(x2) + insetY,
            level: 2,
          });
        }
        k = end + 1;
      }
    }

    return { indices, stemDir, segments };
  });
}

export interface StaffLayoutResult {
  width: number;
  height: number;
  grand: boolean;
  staffGap: number;
  systems: StaffSystemLayout[];
}

export function layoutStaff(
  score: Jianpu,
  options: {
    clef?: ClefKind;
    left?: Jianpu;
    marks?: { bar: number; label: string }[];
    systemWidth?: number;
    barsPerSystem?: number;
  } = {},
): StaffLayoutResult {
  const upperBars = splitBars(score);
  const lowerBars = options.left ? splitBars(options.left) : undefined;
  const grand = Boolean(lowerBars && lowerBars.length === upperBars.length);
  const clef: ClefKind = grand ? 'treble' : (options.clef ?? 'treble');
  const systemWidth = options.systemWidth ?? 680;
  const barsPerSystem = options.barsPerSystem ?? (upperBars.length <= 4 ? upperBars.length : 4);
  const staffGap = grand ? 68 : 0;
  const systemHeight = grand ? STAFF_HEIGHT * 2 + staffGap + 56 : STAFF_HEIGHT + 64;
  const topOffset = options.marks?.length ? 36 : 24;

  const keyCount = Math.abs(keyFifths[score.key] ?? 0);
  const systems: StaffSystemLayout[] = [];

  for (let start = 0; start < upperBars.length; start += barsPerSystem) {
    const slice = upperBars.slice(start, start + barsPerSystem);
    const sysIndex = systems.length;
    const headerWidth = 34 + keyCount * 9 + (sysIndex === 0 ? 24 : 8);
    const usable = Math.max(180, systemWidth - headerWidth - 14);

    // Weight each bar width by its note density so busy 16th-note bars breathe naturally.
    const weights = slice.map((bar, i) => {
      const lowerCount = grand ? (lowerBars![start + i]?.tokens.length ?? 0) : 0;
      return Math.max(3, bar.tokens.length, lowerCount) + 1.5;
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    let cursorX = headerWidth;
    const laidBars: StaffBarLayout[] = slice.map((raw, i) => {
      const barNumber = start + i + 1;
      const barWidth = (weights[i] / totalWeight) * usable;
      const upper = buildBarItems(score, raw, clef, cursorX, barWidth);
      const upperBeams = computeBeams(upper, clef, score.beatType);
      const lower = grand ? buildBarItems(options.left!, lowerBars![start + i], 'bass', cursorX, barWidth) : undefined;
      const lowerBeams = lower ? computeBeams(lower, 'bass', options.left!.beatType) : undefined;
      const mark = options.marks?.find(item => item.bar === barNumber)?.label;
      const bar: StaffBarLayout = {
        barNumber,
        x: cursorX,
        width: barWidth,
        leftRepeat: raw.leftRepeat,
        rightBar: raw.rightBar,
        mark,
        upper,
        upperBeams,
        lower,
        lowerBeams,
      };
      cursorX += barWidth;
      return bar;
    });

    systems.push({
      index: sysIndex,
      y: topOffset + sysIndex * systemHeight,
      bars: laidBars,
      clef,
      grand,
      key: score.key,
      beats: score.beats,
      beatType: score.beatType,
      headerWidth,
      width: cursorX,
    });
  }

  const height = topOffset + Math.max(1, systems.length) * systemHeight + 10;
  return { width: systemWidth, height, grand, staffGap, systems };
}
