// Zero-dependency native Web Audio synthesizer & lookahead scheduler.
// Replaces 333 kB of Tone.js with synchronous user-gesture unlock (< 5 ms first-sound latency)
// and warm harmonic timbres for piano, plucked strings, wind, kalimba, metronome and drums.
import type { DrumVoice } from './instrument-profiles.ts';
import type { DrumStep } from './drum-notation.ts';
import type { MusicEvent } from './jianpu.ts';

export type Voice = 'piano' | 'guitar' | 'wind' | 'kalimba';

const letterSemitone: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Converts scientific pitch notation (e.g. C4, F#3, Bb4, E##5) to frequency in Hz. */
export function noteToFreq(note: string): number {
  const match = /^([A-Ga-g])([#b♯♭]{0,2})(-?\d)$/.exec(note.trim());
  if (!match) return 440;
  const base = letterSemitone[match[1].toUpperCase()];
  let alter = 0;
  for (const ch of match[2]) {
    if (ch === '#' || ch === '♯') alter += 1;
    else if (ch === 'b' || ch === '♭') alter -= 1;
  }
  const octave = Number(match[3]);
  const midi = (octave + 1) * 12 + base + alter;
  return 440 * 2 ** ((midi - 69) / 12);
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let masterVolume = 0.6;

interface ActiveVoice {
  stop: (at: number) => void;
}
const activeVoices = new Set<ActiveVoice>();

function gainFor(value: number) {
  return value <= 0 ? 0 : Math.min(1, value) * 0.62;
}

export function setVolume(value: number) {
  masterVolume = Math.min(1, Math.max(0, value));
  if (master && ctx) master.gain.setTargetAtTime(gainFor(masterVolume), ctx.currentTime, 0.015);
}

/** Synchronously initializes and resumes the AudioContext inside a user gesture handler. */
function ensureAudio(): { ctx: AudioContext; out: GainNode } {
  if (!ctx) {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.12;
    master = ctx.createGain();
    master.gain.value = gainFor(masterVolume);
    master.connect(compressor);
    compressor.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master! };
}

function getNoiseBuffer(audio: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === audio.sampleRate) return noiseBuffer;
  const length = Math.floor(audio.sampleRate * 0.5);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buffer;
  return buffer;
}

function releaseAllVoices() {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const voice of activeVoices) voice.stop(now);
  activeVoices.clear();
}

function scheduleTone(
  audio: AudioContext,
  out: AudioNode,
  note: string,
  start: number,
  duration: number,
  instrument: Voice,
  velocity = 0.75,
) {
  const freq = noteToFreq(note);
  const vel = Math.min(1, Math.max(0.08, velocity));
  const env = audio.createGain();
  const filter = audio.createBiquadFilter();
  filter.connect(env);
  env.connect(out);

  const oscs: OscillatorNode[] = [];
  const makeOsc = (type: OscillatorType, ratio: number, level: number) => {
    const osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * ratio, start);
    const g = audio.createGain();
    g.gain.value = level;
    osc.connect(g);
    g.connect(filter);
    oscs.push(osc);
    return osc;
  };

  let release: number;
  if (instrument === 'wind') {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6000, freq * 3.5), start);
    makeOsc('sine', 1, 0.82);
    makeOsc('triangle', 2, 0.14);
    const peak = vel * 0.38;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.045);
    env.gain.setValueAtTime(peak * 0.9, start + Math.max(0.06, duration));
    release = 0.16;
    env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.06, duration) + release);
  } else if (instrument === 'guitar') {
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(Math.min(7200, freq * 8), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.9), start + Math.min(0.65, duration + 0.2));
    makeOsc('sawtooth', 1, 0.48);
    makeOsc('triangle', 1, 0.42);
    makeOsc('sine', 2, 0.16);
    const peak = vel * 0.46;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.006);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * 0.18), start + Math.max(0.18, duration * 0.85));
    release = 0.35;
    env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.18, duration) + release);
  } else if (instrument === 'kalimba') {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(8000, freq * 6), start);
    makeOsc('sine', 1, 0.82);
    makeOsc('sine', 2.76, 0.18);
    const peak = vel * 0.42;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.004);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * 0.25), start + 0.14);
    release = 0.55;
    env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.2, duration) + release);
  } else {
    // Warm piano voice: fundamental triangle + gentle 2nd/3rd harmonics through decaying lowpass.
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6200, freq * 6.5), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(550, freq * 2.1), start + Math.max(0.25, duration));
    makeOsc('triangle', 1, 0.72);
    makeOsc('sine', 2, 0.24);
    makeOsc('sine', 3, 0.07);
    const peak = vel * 0.48;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.008);
    env.gain.exponentialRampToValueAtTime(Math.max(0.002, peak * 0.28), start + Math.max(0.14, duration * 0.7));
    release = 0.42;
    env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.1, duration) + release);
  }

  const end = start + Math.max(0.1, duration) + release + 0.03;
  const handle: ActiveVoice = {
    stop(at: number) {
      try {
        env.gain.cancelScheduledValues(at);
        env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), at);
        env.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
        for (const osc of oscs) osc.stop(at + 0.04);
      } catch {
        // oscillator may already have stopped
      }
      activeVoices.delete(handle);
    },
  };
  activeVoices.add(handle);
  oscs[0].onended = () => {
    activeVoices.delete(handle);
    env.disconnect();
    filter.disconnect();
  };
  for (const osc of oscs) {
    osc.start(start);
    osc.stop(end);
  }
}

function scheduleClick(audio: AudioContext, out: AudioNode, accent: boolean, time: number) {
  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(accent ? 1046.5 : 784, time);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(accent ? 0.34 : 0.22, time + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
  osc.connect(env);
  env.connect(out);
  osc.start(time);
  osc.stop(time + 0.05);
}

function scheduleDrum(audio: AudioContext, out: AudioNode, voice: DrumVoice, time: number, velocity = 1) {
  const vel = Math.min(1, Math.max(0.1, velocity));
  if (voice === 'kick') {
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.09);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * 0.72, time + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    osc.connect(env);
    env.connect(out);
    osc.start(time);
    osc.stop(time + 0.24);
    return;
  }
  const src = audio.createBufferSource();
  src.buffer = getNoiseBuffer(audio);
  const filter = audio.createBiquadFilter();
  const env = audio.createGain();
  if (voice === 'snare') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, time);
    filter.Q.value = 0.8;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * 0.36, time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    // Subtle drum body tone.
    const body = audio.createOscillator();
    const bodyEnv = audio.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.06);
    bodyEnv.gain.setValueAtTime(vel * 0.24, time);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    body.connect(bodyEnv);
    bodyEnv.connect(out);
    body.start(time);
    body.stop(time + 0.09);
    src.connect(filter);
    filter.connect(env);
    env.connect(out);
    src.start(time);
    src.stop(time + 0.14);
  } else {
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * 0.18, time + 0.001);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.036);
    src.connect(filter);
    filter.connect(env);
    env.connect(out);
    src.start(time);
    src.stop(time + 0.045);
  }
}

export async function playNote(note: string, instrument: Voice = 'piano', duration?: number) {
  const { ctx: audio, out } = ensureAudio();
  const now = audio.currentTime + 0.005;
  const dur = duration ?? (instrument === 'wind' ? 0.72 : 0.46);
  scheduleTone(audio, out, note, now, dur, instrument, 0.78);
}

export async function playSequence(notes: string[], together = false, instrument: Voice = 'piano', step = 0.46) {
  const { ctx: audio, out } = ensureAudio();
  const now = audio.currentTime + 0.02;
  if (together && instrument === 'piano') {
    for (const note of notes) scheduleTone(audio, out, note, now, 0.85, instrument, 0.65);
  } else {
    notes.forEach((note, index) => {
      const time = now + index * (together ? 0.032 : step);
      scheduleTone(audio, out, note, time, together ? 0.85 : Math.max(0.28, step * 0.9), instrument, 0.72);
    });
  }
}

export async function metronome(bpm: number, onBeat: (beat: number) => void, beatsPerBar = 4): Promise<() => void> {
  const { ctx: audio, out } = ensureAudio();
  let next = audio.currentTime + 0.06;
  let beat = 0;
  const scheduled = new Set<ReturnType<typeof setTimeout>>();
  const timer = setInterval(() => {
    const now = audio.currentTime;
    if (next < now - 0.1) next = now + 0.03;
    while (next < now + 0.1) {
      const current = beat % beatsPerBar;
      scheduleClick(audio, out, current === 0, next);
      const timeout = setTimeout(
        () => {
          scheduled.delete(timeout);
          onBeat(current);
        },
        Math.max(0, (next - now) * 1000),
      );
      scheduled.add(timeout);
      next += 60 / bpm;
      beat++;
    }
  }, 25);
  return () => {
    clearInterval(timer);
    scheduled.forEach(clearTimeout);
  };
}

/**
 * Plays timed events (melodies, chords, rests) with a short look-ahead, so the returned stop function can
 * cut playback cleanly. `onStep` receives the event index as it sounds, and -1 when playback ends.
 */
export async function playEvents(
  events: MusicEvent[],
  bpm: number,
  options: { click?: boolean; instrument?: Voice; loop?: boolean; onStep?: (index: number) => void } = {},
): Promise<() => void> {
  const { ctx: audio, out } = ensureAudio();
  const beat = 60 / bpm;
  let start = audio.currentTime + 0.06;
  const offsets: number[] = [];
  let cursor = 0;
  let total = 0;
  for (const event of events) {
    const at = event.start ?? cursor;
    offsets.push(at);
    cursor = at + event.beats;
    total = Math.max(total, cursor);
  }
  const pending = new Set<ReturnType<typeof setTimeout>>();
  const later = (seconds: number, run: () => void) => {
    const timeout = setTimeout(
      () => {
        pending.delete(timeout);
        run();
      },
      Math.max(0, seconds * 1000),
    );
    pending.add(timeout);
  };
  const instrument: Voice = options.instrument ?? 'piano';
  let next = 0;
  let nextClick = 0;
  const totalClicks = Math.ceil(total);
  const timer = setInterval(() => {
    const now = audio.currentTime;
    while (next < events.length && start + offsets[next] * beat < now + 0.12) {
      const event = events[next];
      const index = next;
      const when = start + offsets[index] * beat;
      if (event.notes.length) {
        const length = Math.max(0.08, event.beats * beat * 0.92);
        const notes = instrument === 'guitar' && event.up ? [...event.notes].reverse() : event.notes;
        const strumGap = instrument === 'guitar' && notes.length > 1 ? 0.016 : 0;
        const perNoteVel = notes.length > 2 ? event.velocity * 0.78 : event.velocity;
        notes.forEach((note, i) => scheduleTone(audio, out, note, when + i * strumGap, length, instrument, perNoteVel));
      }
      later(when - now, () => options.onStep?.(index));
      next++;
    }
    while (options.click && nextClick < totalClicks && start + nextClick * beat < now + 0.12) {
      scheduleClick(audio, out, nextClick === 0, start + nextClick * beat);
      nextClick++;
    }
    if (next >= events.length && (!options.click || nextClick >= totalClicks)) {
      if (options.loop && total > 0) {
        start += total * beat;
        next = 0;
        nextClick = 0;
      } else {
        clearInterval(timer);
        later(start + total * beat - now, () => options.onStep?.(-1));
      }
    }
  }, 25);
  return () => {
    clearInterval(timer);
    pending.forEach(clearTimeout);
    releaseAllVoices();
    options.onStep?.(-1);
  };
}

export async function playDrum(voice: DrumVoice) {
  const { ctx: audio, out } = ensureAudio();
  scheduleDrum(audio, out, voice, audio.currentTime + 0.005);
}

export async function drumLoop(steps: DrumStep[], bpm: number, onStep: (step: number) => void): Promise<() => void> {
  const { ctx: audio, out } = ensureAudio();
  let next = audio.currentTime + 0.06;
  let step = 0;
  const pending = new Set<ReturnType<typeof setTimeout>>();
  const timer = setInterval(() => {
    const now = audio.currentTime;
    if (next < now - 0.1) next = now + 0.03;
    while (next < now + 0.1) {
      const current = step % steps.length;
      const { hits, beats, accent } = steps[current];
      for (const voice of hits) scheduleDrum(audio, out, voice, next, accent === false ? 0.68 : 1);
      const timeout = setTimeout(
        () => {
          pending.delete(timeout);
          onStep(current);
        },
        Math.max(0, (next - now) * 1000),
      );
      pending.add(timeout);
      next += (60 * beats) / bpm;
      step++;
    }
  }, 25);
  return () => {
    clearInterval(timer);
    pending.forEach(clearTimeout);
  };
}
