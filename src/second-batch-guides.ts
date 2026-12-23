// Pure reference data for ukulele chords, 17-key C kalimba tines and baroque soprano recorder fingerings.
// Shared by second-batch lesson generation and the interactive SVG diagram widgets.
import { instrumentProfiles, stringNote } from './instrument-profiles.ts';

const uke = instrumentProfiles.find(profile => profile.track === 'ukulele')!;

/** Open string pitches from string 4 (high G) to string 1 (A). */
export const ukuleleStrings = uke.notes.map(item => item.note);

/** Ukulele chord fret numbers ordered from string 4 to string 1 (re-entrant gCEA tuning). */
export const ukuleleShapes: Record<string, number[]> = {
  ...uke.chords,
  G: [0, 2, 3, 2],
  Dm: [2, 2, 1, 0],
  Dm7: [2, 2, 1, 3],
  A7: [0, 1, 0, 0],
  D7: [2, 2, 2, 3],
  Cmaj7: [0, 0, 0, 2],
  Fmaj7: [2, 4, 1, 3],
  Bb: [3, 2, 1, 1],
  Am7: [0, 0, 0, 0],
  Fm: [1, 0, 1, 3],
  C高: [5, 4, 3, 3],
  G高: [4, 2, 3, 2],
};

export const ukuleleDefaultChords = ['C', 'Am', 'F', 'G7', 'G', 'Dm', 'A7', 'D7', 'Bb', 'Cmaj7', 'Fmaj7', 'Am7', 'Fm'];

export const ukuleleBarres: Record<string, { fret: number; from: number; to: number }> = {
  Bb: { fret: 1, from: 2, to: 3 },
  C高: { fret: 3, from: 2, to: 3 },
};

/** Sounding notes of a ukulele chord from string 4 to string 1. */
export function ukuleleVoicing(name: string): string[] {
  const shape = ukuleleShapes[name];
  if (!shape) return [];
  return shape.map((fret, index) => stringNote(ukuleleStrings[index], fret));
}

/** 17-key C-major kalimba tine layout from left-most to right-most (index 8 is central C4). */
export const kalimbaKeys = 'D6 B5 G5 E5 C5 A4 F4 D4 C4 E4 G4 B4 D5 F5 A5 C6 E6'.split(' ');

const jianpuDegree: Record<string, string> = { C: '1', D: '2', E: '3', F: '4', G: '5', A: '6', B: '7' };

export function kalimbaTineInfo(note: string) {
  const index = kalimbaKeys.indexOf(note);
  if (index < 0) throw new Error(`Note outside the 17-key kalimba: ${note}`);
  const offset = index - 8;
  const letter = note[0];
  const octave = Number(note.slice(-1));
  return {
    note,
    index,
    offset,
    position: offset === 0 ? '中央' : `${offset < 0 ? '左' : '右'}${Math.abs(offset)}`,
    degree: jianpuDegree[letter],
    dots: Math.max(0, octave - 4),
    /** Relative length (0.48..1.0) so the SVG mirrors a real V-shaped kalimba tine bridge. */
    length: 1 - (Math.abs(offset) / 8) * 0.46,
  };
}

export function kalimbaPosition(note: string) {
  return kalimbaTineInfo(note).position;
}

/** Baroque (English) soprano C recorder fingerings. 0 = thumb hole, ½ = partly open thumb hole. */
export const recorderHoles: Record<string, string> = {
  C5: '01234567',
  D5: '0123456',
  E5: '012345',
  F5: '0123467',
  'F#5': '012356',
  G5: '0123',
  A5: '012',
  Bb5: '0134',
  B5: '01',
  C6: '02',
  D6: '2',
  E6: '½12345',
  F6: '½12346',
  G6: '½123',
};

export const recorderNotes = Object.keys(recorderHoles);

export interface RecorderDiagram {
  note: string;
  code: string;
  thumb: 'closed' | 'half' | 'open';
  holes: boolean[];
  highRegister: boolean;
}

export function recorderDiagram(note: string): RecorderDiagram {
  const code = recorderHoles[note];
  if (!code) throw new Error(`Missing recorder fingering: ${note}`);
  const thumb = code.startsWith('½') ? 'half' : code.includes('0') ? 'closed' : 'open';
  const holes = [1, 2, 3, 4, 5, 6, 7].map(hole => code.includes(String(hole)));
  return { note, code, thumb, holes, highRegister: thumb === 'half' };
}
