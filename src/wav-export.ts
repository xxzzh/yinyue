// Zero-dependency pure-TypeScript additive synthesizer & 16-bit PCM WAV encoder.
// Works deterministically both in browsers (instant .wav download without OfflineAudioContext limits)
// and in Node.js unit tests.
import { noteToFreq } from './audio.ts';
import type { Voice } from './audio.ts';
import type { MusicEvent } from './jianpu.ts';

const voiceHarmonics: Record<
  Voice,
  { harmonics: [number, number][]; attack: number; decay: number; sustain: number; release: number }
> = {
  piano: {
    harmonics: [
      [1, 1.0],
      [2, 0.34],
      [3, 0.14],
      [4, 0.05],
    ],
    attack: 0.008,
    decay: 0.28,
    sustain: 0.34,
    release: 0.24,
  },
  guitar: {
    harmonics: [
      [1, 1.0],
      [2, 0.52],
      [3, 0.24],
      [4, 0.11],
    ],
    attack: 0.005,
    decay: 0.32,
    sustain: 0.16,
    release: 0.28,
  },
  wind: {
    harmonics: [
      [1, 1.0],
      [2, 0.22],
      [3, 0.06],
    ],
    attack: 0.045,
    decay: 0.12,
    sustain: 0.82,
    release: 0.16,
  },
  kalimba: {
    harmonics: [
      [1, 1.0],
      [2.76, 0.22],
      [5.4, 0.05],
    ],
    attack: 0.004,
    decay: 0.35,
    sustain: 0.12,
    release: 0.32,
  },
};

/** Synthesizes MusicEvent[] into normalized mono PCM float samples [-1, 1]. */
export function renderEventsToSamples(
  events: MusicEvent[],
  tempo: number,
  voice: Voice = 'piano',
  sampleRate = 22050,
): Float32Array {
  const secPerBeat = 60 / Math.max(30, Math.min(240, tempo));
  const spec = voiceHarmonics[voice] ?? voiceHarmonics.piano;

  let cursorBeat = 0;
  const scheduled: { startSec: number; durSec: number; notes: string[]; vel: number }[] = [];
  let maxEndSec = 0;

  for (const ev of events) {
    const startBeat = ev.start ?? cursorBeat;
    if (ev.start === undefined) cursorBeat += ev.beats;
    const startSec = startBeat * secPerBeat;
    const durSec = Math.max(0.05, ev.beats * secPerBeat * 0.94);
    if (ev.notes.length) {
      scheduled.push({ startSec, durSec, notes: ev.notes, vel: ev.velocity });
    }
    const end = startSec + durSec + spec.release + 0.08;
    if (end > maxEndSec) maxEndSec = end;
  }

  const totalSamples = Math.max(Math.ceil(sampleRate * 0.25), Math.ceil(maxEndSec * sampleRate));
  const buffer = new Float32Array(totalSamples);
  const twoPi = Math.PI * 2;
  const harmonicWeight = spec.harmonics.reduce((sum, [, amp]) => sum + amp, 0) || 1;

  for (const item of scheduled) {
    const startIdx = Math.max(0, Math.floor(item.startSec * sampleRate));
    const endIdx = Math.min(totalSamples, Math.floor((item.startSec + item.durSec + spec.release) * sampleRate));
    const perNoteGain = (item.vel * 0.42) / Math.max(1, Math.sqrt(item.notes.length)) / harmonicWeight;

    for (const noteName of item.notes) {
      const freq = noteToFreq(noteName);
      for (let i = startIdx; i < endIdx; i++) {
        const t = (i - startIdx) / sampleRate;
        let env: number;
        if (t < spec.attack) {
          env = t / spec.attack;
        } else if (t < item.durSec) {
          const dt = t - spec.attack;
          env = spec.sustain + (1 - spec.sustain) * Math.exp(-dt / Math.max(0.05, spec.decay));
        } else {
          const rt = t - item.durSec;
          const endLevel =
            spec.sustain +
            (1 - spec.sustain) * Math.exp(-Math.max(0, item.durSec - spec.attack) / Math.max(0.05, spec.decay));
          env = endLevel * Math.max(0, 1 - rt / spec.release);
        }
        let sample = 0;
        for (const [ratio, amp] of spec.harmonics) {
          const f = freq * ratio;
          if (f >= sampleRate * 0.45) continue;
          // Higher harmonics decay faster for a warm acoustic tone.
          const damp = ratio > 1 ? Math.exp(-t * ratio * 1.4) : 1;
          sample += Math.sin(twoPi * f * t) * amp * damp;
        }
        buffer[i] += sample * env * perNoteGain;
      }
    }
  }

  // Soft-clip saturation to prevent digital harshness on dense chords.
  for (let i = 0; i < buffer.length; i++) {
    buffer[i] = Math.tanh(buffer[i] * 1.15);
  }
  return buffer;
}

/** Encodes mono Float32Array samples [-1, 1] into a standard 16-bit PCM RIFF/WAVE binary. */
export function encodeWavPcm16(samples: Float32Array, sampleRate = 22050): Uint8Array {
  const dataBytes = samples.length * 2;
  const out = new Uint8Array(44 + dataBytes);
  const view = new DataView(out.buffer);
  const writeStr = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) out[offset + i] = text.charCodeAt(i);
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff), true);
    offset += 2;
  }
  return out;
}

/** Renders MusicEvent[] directly into a downloadable RIFF/WAVE Uint8Array. */
export function renderEventsToWav(
  events: MusicEvent[],
  tempo: number,
  voice: Voice = 'piano',
  sampleRate = 22050,
): Uint8Array {
  return encodeWavPcm16(renderEventsToSamples(events, tempo, voice, sampleRate), sampleRate);
}
