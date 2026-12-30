// Shared 29-key (2 octaves + major 3rd) QWERTY electronic-keyboard mapping.
// Mirrors a real electronic keyboard's black/white geometry so learners can practice
// two-hand chords, scales, and full repertoire pieces on a computer keyboard before buying hardware.
import { Note } from 'tonal';

export interface QwertyKeyDef {
  /** Semitone offset from C of `baseOctave` (0..28). */
  offset: number;
  /** Lowercase keyboard key (e.g. 'z', 's', 'q', '2'). */
  key: string;
  /** Display keycap label (e.g. 'Z', 'S', 'Q', '2'). */
  label: string;
  /** Computed scientific pitch name (e.g. 'C3', 'F#4'). */
  note: string;
  midi: number;
  /** C-major simplified jianpu label for quick beginner orientation (e.g. '1,', '1', '#4', "1'"). */
  jianpu: string;
  black: boolean;
  hand: 'left' | 'right';
}

interface RawSlot {
  offset: number;
  key: string;
  black: boolean;
  hand: 'left' | 'right';
}

// Lower octave (left hand): Z X C V B N M + black keys S D G H J
// Upper octave (right hand): Q W E R T Y U I O P + black keys 2 3 5 6 7 9 0
const rawSlots: RawSlot[] = [
  { offset: 0, key: 'z', black: false, hand: 'left' },
  { offset: 1, key: 's', black: true, hand: 'left' },
  { offset: 2, key: 'x', black: false, hand: 'left' },
  { offset: 3, key: 'd', black: true, hand: 'left' },
  { offset: 4, key: 'c', black: false, hand: 'left' },
  { offset: 5, key: 'v', black: false, hand: 'left' },
  { offset: 6, key: 'g', black: true, hand: 'left' },
  { offset: 7, key: 'b', black: false, hand: 'left' },
  { offset: 8, key: 'h', black: true, hand: 'left' },
  { offset: 9, key: 'n', black: false, hand: 'left' },
  { offset: 10, key: 'j', black: true, hand: 'left' },
  { offset: 11, key: 'm', black: false, hand: 'left' },
  { offset: 12, key: 'q', black: false, hand: 'right' },
  { offset: 13, key: '2', black: true, hand: 'right' },
  { offset: 14, key: 'w', black: false, hand: 'right' },
  { offset: 15, key: '3', black: true, hand: 'right' },
  { offset: 16, key: 'e', black: false, hand: 'right' },
  { offset: 17, key: 'r', black: false, hand: 'right' },
  { offset: 18, key: '5', black: true, hand: 'right' },
  { offset: 19, key: 't', black: false, hand: 'right' },
  { offset: 20, key: '6', black: true, hand: 'right' },
  { offset: 21, key: 'y', black: false, hand: 'right' },
  { offset: 22, key: '7', black: true, hand: 'right' },
  { offset: 23, key: 'u', black: false, hand: 'right' },
  { offset: 24, key: 'i', black: false, hand: 'right' },
  { offset: 25, key: '9', black: true, hand: 'right' },
  { offset: 26, key: 'o', black: false, hand: 'right' },
  { offset: 27, key: '0', black: true, hand: 'right' },
  { offset: 28, key: 'p', black: false, hand: 'right' },
];

const semitoneJianpu = ['1', '♯1', '2', '♯2', '3', '4', '♯4', '5', '♯5', '6', '♯6', '7'];

function jianpuForMidi(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  const base = semitoneJianpu[pc];
  if (oct === 4) return base;
  if (oct > 4) return `${base}${"'".repeat(oct - 4)}`;
  return `${base}${','.repeat(4 - oct)}`;
}

/** Builds the 29-key electronic keyboard layout starting at C of `baseOctave` (2, 3, or 4). */
export function buildQwertyKeyboard(baseOctave = 3): QwertyKeyDef[] {
  const clamped = Math.max(2, Math.min(4, Math.round(baseOctave)));
  const baseMidi = (clamped + 1) * 12; // C3 = 48, C4 = 60
  return rawSlots.map(slot => {
    const midi = baseMidi + slot.offset;
    return {
      ...slot,
      label: slot.key.toUpperCase(),
      midi,
      note: Note.fromMidiSharps(midi) || 'C4',
      jianpu: jianpuForMidi(midi),
    };
  });
}

/** Looks up the musical key mapped to a computer key character at the given `baseOctave`. */
export function lookupQwertyKey(key: string, baseOctave = 3): QwertyKeyDef | undefined {
  const lower = key.toLowerCase();
  return buildQwertyKeyboard(baseOctave).find(item => item.key === lower);
}

/** Returns the uppercase computer keycap label (e.g. 'Q', '2', 'Z') for a MIDI note if within the 29-key range. */
export function keycapForMidi(midi: number, baseOctave = 3): string | undefined {
  return buildQwertyKeyboard(baseOctave).find(item => item.midi === midi)?.label;
}

/** Picks the best base octave (2, 3, or 4) so the maximum number of piece MIDI notes fit inside the 29-key layout. */
export function pickBestBaseOctave(midis: number[]): number {
  if (!midis.length) return 3;
  let bestOct = 3;
  let bestCoverage = -1;
  for (const oct of [3, 4, 2]) {
    const start = (oct + 1) * 12;
    const end = start + 28;
    const covered = midis.filter(m => m >= start && m <= end).length;
    if (covered > bestCoverage) {
      bestCoverage = covered;
      bestOct = oct;
    }
  }
  return bestOct;
}

export const beginnerChordDrills: { name: string; keys: string; desc: string; notes: string[] }[] = [
  {
    name: 'C 大三和弦（1-3-5）',
    keys: '左手 Z + 右手 Q E T',
    desc: '最阳光稳重的主和弦',
    notes: ['C3', 'C4', 'E4', 'G4'],
  },
  {
    name: 'Am 小三和弦（6-1-3）',
    keys: '左手 N + 右手 Q E Y',
    desc: '温柔抒情的经典小调和弦',
    notes: ['A3', 'C4', 'E4', 'A4'],
  },
  {
    name: 'F 大三和弦（4-6-1）',
    keys: '左手 V + 右手 R Y I',
    desc: '开阔舒展的下属和弦',
    notes: ['F3', 'F4', 'A4', 'C5'],
  },
  {
    name: 'G 大三和弦（5-7-2）',
    keys: '左手 B + 右手 T U O',
    desc: '带推进感、想回到 C 的属和弦',
    notes: ['G3', 'G4', 'B4', 'D5'],
  },
];
