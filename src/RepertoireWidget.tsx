import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, HelpCircle, Keyboard, Mic, MicOff, Piano, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { Note } from 'tonal';
import { playEvents, playNote } from './audio';
import { jianpuPitch, measures, parseJianpu, parseSequence } from './jianpu';
import type { Jianpu, JianpuNote } from './jianpu';
import { JianpuLine, JianpuWidget, TabWidget } from './LessonWidgets';
import { StaffSvg } from './StaffSvg';
import { createMidiConnection } from './midi';
import { keycapForMidi, lookupQwertyKey, pickBestBaseOctave } from './keyboard-map';
import { detectPitch, matchesTargetTransposed, nearestNote } from './pitch';
import type { NoteReading } from './pitch';
import { repertoirePieces } from './repertoire';
import type { RepertoirePiece } from './repertoire';
import { useLearningActions, useStudyClock } from './learning';

const solfege = ['', 'do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
const computerKeyMap: Record<string, string> = {
  a: 'C4',
  w: 'C#4',
  s: 'D4',
  e: 'D#4',
  d: 'E4',
  f: 'F4',
  t: 'F#4',
  g: 'G4',
  y: 'G#4',
  h: 'A4',
  u: 'A#4',
  j: 'B4',
  k: 'C5',
};

const transposePresets = [
  { semitones: 0, label: 'C 调 / 原调（钢琴、吉他、古筝、卡林巴、竖笛、C 调葫芦丝、清唱）' },
  { semitones: -2, label: '降 B 调乐器（降 B 调葫芦丝 / 萨克斯 / 单簧管）' },
  { semitones: -5, label: 'G 调乐器（G 调葫芦丝 / G 调竹笛）' },
  { semitones: -7, label: 'F 调乐器（F 调葫芦丝 / F 调竹笛）' },
];

interface WaitNoteTarget {
  tokenIndex: number;
  ordinal: number;
  bar: number;
  degree: number;
  pitch: string;
  midi: number;
}

function extractWaitTargets(score: Jianpu, fromBar: number, toBar: number): WaitNoteTarget[] {
  const list: WaitNoteTarget[] = [];
  let bar = 1;
  let barHasItems = false;
  let ordinal = 0;
  score.tokens.forEach((token, tokenIndex) => {
    if (token.kind === 'bar') {
      if (barHasItems) {
        bar += 1;
        barHasItems = false;
      }
      return;
    }
    if (token.kind === 'dash') return;
    barHasItems = true;
    const currentOrd = ordinal++;
    if (token.kind === 'note' && bar >= fromBar && bar <= toBar) {
      const pitch = jianpuPitch(score, token as JianpuNote);
      const midi = Note.midi(pitch) ?? 60;
      list.push({ tokenIndex, ordinal: currentOrd, bar, degree: token.degree, pitch, midi });
    }
  });
  return list;
}

function buildKeyRange(targets: WaitNoteTarget[]): { midi: number; note: string; black: boolean }[] {
  if (!targets.length) return [];
  const midis = targets.map(t => t.midi);
  let minMidi = Math.max(48, Math.min(...midis) - 2);
  let maxMidi = Math.min(88, Math.max(...midis) + 2);
  const isBlack = (m: number) => [1, 3, 6, 8, 10].includes(m % 12);
  while (isBlack(minMidi) && minMidi > 48) minMidi -= 1;
  while (isBlack(maxMidi) && maxMidi < 88) maxMidi += 1;
  const keys: { midi: number; note: string; black: boolean }[] = [];
  for (let m = minMidi; m <= maxMidi; m += 1) {
    keys.push({ midi: m, note: Note.fromMidi(m) || 'C4', black: isBlack(m) });
  }
  return keys;
}

/** Wait-mode ("弹对才前进") interactive slow practice supporting screen keyboard, computer keys, MIDI, and local Microphone. */
function RepertoireWaitMode({ piece, onNextPiece }: { piece: RepertoirePiece; onNextPiece: () => void }) {
  const { exercise, notify } = useLearningActions();
  const example = piece.jianpu!;
  const parsed = useMemo(() => parseJianpu(example.score), [example.score]);
  const parsedLeft = useMemo(
    () =>
      example.left
        ? parseJianpu(
            /^\s*1=/.test(example.left)
              ? example.left
              : `1=${parsed.key} ${parsed.beats}/${parsed.beatType} | ${example.left}`,
          )
        : undefined,
    [example.left, parsed.key, parsed.beats, parsed.beatType],
  );
  const totalBars = useMemo(() => Math.max(1, measures(parsed).length), [parsed]);
  const [fromBar, setFromBar] = useState(1);
  const [toBar, setToBar] = useState(totalBars);
  const [cursor, setCursor] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [wrongMidi, setWrongMidi] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState(
    '支持屏幕键盘、电脑 1–7 / A–K、USB MIDI 电子琴，以及麦克风收音（葫芦丝 / 吉他 / 古筝 / 竖笛 / 清唱），弹/吹对自动走下一音。',
  );
  const [midiState, setMidiState] = useState('');
  const [showHookupGuide, setShowHookupGuide] = useState(false);
  const [kbdMode, setKbdMode] = useState<'qwerty' | 'jianpu'>('qwerty');

  // Microphone live pitch-detection state
  const [micActive, setMicActive] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [micReading, setMicReading] = useState<NoteReading | null>(null);
  const [micHoldPct, setMicHoldPct] = useState(0);
  const [anyOctave, setAnyOctave] = useState(true);
  const [transposeSemitones, setTransposeSemitones] = useState(0);

  const flashTimer = useRef<number | null>(null);
  const midiRef = useRef<{ toggle(): Promise<void>; dispose(): void } | null>(null);
  const micCleanupRef = useRef<(() => void) | null>(null);
  const micMountedRef = useRef(true);

  useStudyClock(true);

  const safeFrom = Math.min(fromBar, totalBars);
  const safeTo = Math.max(safeFrom, Math.min(toBar, totalBars));
  const targets = useMemo(() => extractWaitTargets(parsed, safeFrom, safeTo), [parsed, safeFrom, safeTo]);
  const keys = useMemo(() => buildKeyRange(targets), [targets]);
  const qwertyBaseOctave = useMemo(() => pickBestBaseOctave(targets.map(t => t.midi)), [targets]);
  const done = targets.length > 0 && cursor >= targets.length;
  const current = done ? undefined : targets[cursor];
  const currentKeycap = current ? keycapForMidi(current.midi, qwertyBaseOctave) : undefined;

  useEffect(() => {
    micMountedRef.current = true;
    return () => {
      micMountedRef.current = false;
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      midiRef.current?.dispose();
      micCleanupRef.current?.();
      micCleanupRef.current = null;
    };
  }, []);

  const resetRun = useCallback(
    (nextFrom = safeFrom, nextTo = safeTo) => {
      setFromBar(nextFrom);
      setToBar(nextTo);
      setCursor(0);
      setHits(0);
      setAttempts(0);
      setWrongMidi(null);
      setMicHoldPct(0);
      setStatusMsg('照着亮绿灯的音符弹或吹，对准后自动跳到下一音。');
    },
    [safeFrom, safeTo],
  );

  const advanceCorrect = useCallback(
    (playConfirmSound: boolean, soundNote?: string) => {
      if (playConfirmSound && soundNote) void playNote(soundNote, example.instrument ?? 'piano');
      setAttempts(a => a + 1);
      setHits(h => h + 1);
      setWrongMidi(null);
      setMicHoldPct(0);
      setCursor(prev => {
        const nextIdx = prev + 1;
        if (nextIdx >= targets.length) {
          exercise();
          setStatusMsg('整段跟弹完成！你已经稳稳弹完每一个音。');
          window.setTimeout(() => {
            void playEvents(parseSequence('C4:0.3 E4:0.3 G4:0.3 C5:1.1'), 132, { instrument: 'piano' });
          }, 260);
        } else {
          const upcoming = targets[nextIdx];
          setStatusMsg(`很好！下一音：简谱 ${upcoming.degree} (${solfege[upcoming.degree]} · ${upcoming.pitch})`);
        }
        return nextIdx;
      });
    },
    [example.instrument, exercise, targets],
  );

  const handleMidiNote = useCallback(
    (midi: number) => {
      const noteName = Note.fromMidi(midi) || 'C4';
      void playNote(noteName, example.instrument ?? 'piano');
      if (!current) return;
      if (midi === current.midi) {
        advanceCorrect(false);
      } else {
        setAttempts(a => a + 1);
        setWrongMidi(midi);
        if (flashTimer.current) window.clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setWrongMidi(null), 420);
        const dir = midi < current.midi ? '偏低了，往右边高音找' : '偏高了，往左边低音找';
        setStatusMsg(`刚刚弹的是 ${noteName}（${dir}）—— 当前需要弹 ${current.degree} (${current.pitch})。`);
      }
    },
    [advanceCorrect, current, example.instrument],
  );

  const latestHandler = useRef(handleMidiNote);
  const latestAdvance = useRef(advanceCorrect);
  const latestTargetRef = useRef(current);
  const latestMicOpts = useRef({ anyOctave, transposeSemitones });

  useEffect(() => {
    latestHandler.current = handleMidiNote;
    latestAdvance.current = advanceCorrect;
    latestTargetRef.current = current;
    latestMicOpts.current = { anyOctave, transposeSemitones };
  }, [handleMidiNote, advanceCorrect, current, anyOctave, transposeSemitones]);

  // Computer keyboard support:
  // - 'qwerty' mode (default): full 29-key electronic keyboard layout (Z-M / Q-P + black keys S D G H J / 2 3 5 6 7 9 0)
  // - 'jianpu' mode: quick 1-7 scale degree keys + A-K
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') ||
        (event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (kbdMode === 'qwerty') {
        const hit = lookupQwertyKey(event.key, qwertyBaseOctave);
        if (hit) {
          event.preventDefault();
          latestHandler.current(hit.midi);
        }
        return;
      }
      if (/^[1-7]$/.test(event.key) && current) {
        event.preventDefault();
        const deg = Number(event.key);
        if (deg === current.degree) {
          latestHandler.current(current.midi);
        } else {
          const pitch = jianpuPitch(parsed, {
            kind: 'note',
            degree: deg,
            accidental: 0,
            octave: 0,
            lines: 0,
            dot: false,
            tie: false,
            beats: 1,
          });
          latestHandler.current(Note.midi(pitch) ?? 60);
        }
        return;
      }
      const mapped = computerKeyMap[event.key.toLowerCase()];
      if (mapped) {
        event.preventDefault();
        latestHandler.current(Note.midi(mapped) ?? 60);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, parsed, kbdMode, qwertyBaseOctave]);

  function connectMidi() {
    if (!('requestMIDIAccess' in navigator)) {
      notify('当前浏览器不支持 Web MIDI，请使用 Chrome/Edge，或开启麦克风收音。');
      return;
    }
    if (!midiRef.current) {
      midiRef.current = createMidiConnection(
        () => navigator.requestMIDIAccess({ sysex: false }),
        note => latestHandler.current(note),
        state => {
          if (state.phase === 'connected') setMidiState(`MIDI 已连接（${state.inputCount} 台）`);
          else if (state.phase === 'disconnected') setMidiState('');
          else if (state.phase === 'denied') setMidiState('未授予 MIDI 权限');
          else if (state.phase === 'connecting') setMidiState('正在连接 MIDI…');
        },
      );
    }
    void midiRef.current.toggle();
  }

  async function toggleMic() {
    if (micActive) {
      micCleanupRef.current?.();
      micCleanupRef.current = null;
      setMicActive(false);
      setMicReading(null);
      setMicHoldPct(0);
      return;
    }
    if (micBusy) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('当前浏览器不支持麦克风权限，请使用 Chrome / Edge / Safari 并通过本机或 HTTPS 访问。');
      return;
    }
    setMicBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (!micMountedRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtor();
      await audioCtx.resume();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      let frameId = 0;
      let holdStart = 0;
      let cooldownUntil = 0;
      let rearmed = true;
      let quietSince = 0;
      let prevRms = 0;
      let lastMatchedMidi: number | null = null;
      let lastUiUpdate = 0;
      let stopped = false;

      const tick = (now: number) => {
        if (stopped) return;
        analyser.getFloatTimeDomainData(buffer);
        let sq = 0;
        for (let i = 0; i < buffer.length; i++) sq += buffer[i] * buffer[i];
        const rms = Math.sqrt(sq / buffer.length);
        const pitch = detectPitch(buffer, audioCtx.sampleRate, { min: 75, max: 1600, threshold: 0.16 });
        const target = latestTargetRef.current;
        const { anyOctave: looseOct, transposeSemitones: semi } = latestMicOpts.current;

        if (!pitch || pitch.clarity < 0.78) {
          holdStart = 0;
          if (!quietSince) quietSince = now;
          if (now - quietSince > 85) rearmed = true;
          if (now - lastUiUpdate > 80) {
            lastUiUpdate = now;
            setMicReading(null);
            setMicHoldPct(0);
          }
        } else {
          quietSince = 0;
          const reading = nearestNote(pitch.frequency);
          // Re-arm repeated identical notes either after a brief breath/silence or a clear fresh attack surge.
          if (!rearmed) {
            const differentNote = lastMatchedMidi !== null && Math.abs(reading.midi - lastMatchedMidi) >= 1;
            const freshAttack = rms > Math.max(0.035, prevRms * 1.55) && now > cooldownUntil;
            if (differentNote || freshAttack) rearmed = true;
          }

          if (
            rearmed &&
            target &&
            now >= cooldownUntil &&
            matchesTargetTransposed(reading, target.pitch, {
              tolerance: 38,
              anyOctave: looseOct,
              transposeSemitones: semi,
            })
          ) {
            if (!holdStart) holdStart = now;
            const elapsed = now - holdStart;
            const pct = Math.min(100, Math.round((elapsed / 130) * 100));
            if (elapsed >= 130) {
              holdStart = 0;
              rearmed = false;
              lastMatchedMidi = reading.midi;
              cooldownUntil = now + 220;
              latestAdvance.current(false);
            } else if (now - lastUiUpdate > 50) {
              lastUiUpdate = now;
              setMicReading(reading);
              setMicHoldPct(pct);
            }
          } else {
            holdStart = 0;
            if (now - lastUiUpdate > 80) {
              lastUiUpdate = now;
              setMicReading(reading);
              setMicHoldPct(0);
            }
          }
        }
        prevRms = rms;
        frameId = requestAnimationFrame(tick);
      };

      frameId = requestAnimationFrame(tick);
      micCleanupRef.current = () => {
        stopped = true;
        cancelAnimationFrame(frameId);
        source.disconnect();
        stream.getTracks().forEach(track => track.stop());
        void audioCtx.close();
      };
      setMicActive(true);
      setStatusMsg('麦克风已就绪！对着麦克风吹奏、弹奏或唱出亮绿灯的音符即可前进（声音仅本地处理）。');
    } catch {
      notify('未能打开麦克风，请在浏览器地址栏允许麦克风权限后再试。');
    } finally {
      if (micMountedRef.current) setMicBusy(false);
    }
  }

  const whiteKeys = keys.filter(k => !k.black);
  const accuracy = attempts > 0 ? Math.round((hits / attempts) * 100) : 100;

  return (
    <div className="wait-mode-box">
      <div className="wait-mode-bar">
        <div className="wait-mode-target">
          {done ? (
            <strong className="wait-done-label">
              <Check size={16} /> 跟弹通关！准确率 {accuracy}%（{targets.length} / {targets.length} 音）
            </strong>
          ) : current ? (
            <>
              <span className="wait-progress-pill">
                第 {cursor + 1} / {targets.length} 音 · 第 {current.bar} 小节
              </span>
              <strong>
                请弹/吹：简谱 {current.degree}（{solfege[current.degree]} · {current.pitch}
                {kbdMode === 'qwerty' && currentKeycap ? ` · 电脑键 [${currentKeycap}]` : ''}）
              </strong>
            </>
          ) : null}
        </div>
        <div className="wait-mode-controls">
          <label className="wait-range-select">
            小节范围
            <select
              aria-label="跟弹起始小节"
              value={safeFrom}
              onChange={e => resetRun(Number(e.target.value), Math.max(Number(e.target.value), safeTo))}
            >
              {Array.from({ length: totalBars }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  第 {i + 1} 小节
                </option>
              ))}
            </select>
            <span>至</span>
            <select aria-label="跟弹结束小节" value={safeTo} onChange={e => resetRun(safeFrom, Number(e.target.value))}>
              {Array.from({ length: totalBars - safeFrom + 1 }, (_, i) => (
                <option key={safeFrom + i} value={safeFrom + i}>
                  第 {safeFrom + i} 小节
                </option>
              ))}
            </select>
          </label>
          {current && (
            <button
              type="button"
              className="button outline small"
              onClick={() => void playNote(current.pitch, example.instrument ?? 'piano')}
            >
              <Volume2 size={14} />
              听当前音
            </button>
          )}
          <button type="button" className="button outline small" onClick={() => resetRun(safeFrom, safeTo)}>
            <RotateCcw size={14} />
            重头跟弹
          </button>
          <button
            type="button"
            className={`button small ${micActive ? 'recording' : 'outline'}`}
            disabled={micBusy}
            onClick={() => void toggleMic()}
          >
            {micActive ? <MicOff size={14} /> : <Mic size={14} />}
            {micActive ? '关闭麦克风' : micBusy ? '连接中…' : '麦克风跟弹'}
          </button>
          <button type="button" className="text-button" onClick={connectMidi}>
            <Piano size={14} />
            {midiState || '连接 MIDI 琴'}
          </button>
          <button
            type="button"
            className="text-button"
            aria-expanded={showHookupGuide}
            onClick={() => setShowHookupGuide(v => !v)}
          >
            <HelpCircle size={14} />
            怎么连实体乐器？
          </button>
        </div>
      </div>

      {showHookupGuide && (
        <section className="hookup-guide" aria-label="实体乐器连接指南">
          <div>
            <strong>1. 电子琴 / 电钢琴 / MIDI 键盘（最稳最准）</strong>
            <p>
              用一根 USB 线（琴背 <code>USB TO HOST</code> 接口 → 电脑 USB；老式 5 针圆口配 USB-MIDI 转接线），在 Chrome
              或 Edge 点上方“连接 MIDI 琴”，不受环境杂音干扰。
            </p>
          </div>
          <div>
            <strong>2. 葫芦丝 / 竖笛 / 古筝 / 吉他 / 卡林巴 / 清唱</strong>
            <p>
              无需线材！直接点上方“麦克风跟弹”，用电脑或手机麦克风收音（声音仅在本地计算音高、绝不上传）。若使用降 B
              调/G 调/F 调葫芦丝或竹笛，打开麦克风后在下方选对应调性即可。
            </p>
          </div>
          <div>
            <strong>3. 手边没琴？电脑键盘直接练</strong>
            <p>直接敲数字键 1–7（对应简谱 do–si）或字母键 A–K（钢琴键），或直接点下方屏幕琴键。</p>
          </div>
        </section>
      )}

      {micActive && (
        <div className="mic-wait-strip" aria-label="麦克风收音状态与移调设置">
          <div className="mic-wait-live">
            <span className="status-dot" />
            <strong>
              {micReading
                ? `听到：${micReading.note}（${micReading.cents > 0 ? `+${micReading.cents}` : micReading.cents} 音分）`
                : '等待清晰单音…'}
            </strong>
            <div className="mic-hold-bar" aria-hidden="true">
              <span style={{ width: `${micHoldPct}%` }} />
            </div>
          </div>
          <div className="mic-wait-opts">
            <label>
              乐器定调
              <select
                aria-label="麦克风乐器定调适配"
                value={transposeSemitones}
                onChange={e => setTransposeSemitones(Number(e.target.value))}
              >
                {transposePresets.map(p => (
                  <option key={p.semitones} value={p.semitones}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="mic-octave-toggle">
              <input type="checkbox" checked={anyOctave} onChange={e => setAnyOctave(e.target.checked)} />
              宽松八度（适配男女声与不同音区乐器）
            </label>
          </div>
        </div>
      )}

      <p className="wait-mode-status" role="status">
        {statusMsg}
      </p>

      <div className="jianpu-card">
        <JianpuLine score={parsed} active={current?.tokenIndex ?? -1} />
        <div className="score-preview">
          <StaffSvg
            score={parsed}
            left={parsedLeft}
            activeRight={current?.tokenIndex ?? -1}
            loopRange={safeFrom !== 1 || safeTo !== totalBars ? [safeFrom, safeTo] : undefined}
            instrument={example.instrument ?? 'piano'}
            label={`${example.title}跟弹五线谱`}
          />
        </div>
      </div>

      <div className="wait-keyboard-wrap" aria-label="跟弹互动键盘">
        <div className="wait-kbd-mode-row">
          <span>电脑键盘键位模式：</span>
          <div className="segmented" role="group" aria-label="电脑键位模式">
            <button type="button" className={kbdMode === 'qwerty' ? 'active' : ''} onClick={() => setKbdMode('qwerty')}>
              电子琴双八度键位（Z–M / Q–P，按真琴位置练）
            </button>
            <button type="button" className={kbdMode === 'jianpu' ? 'active' : ''} onClick={() => setKbdMode('jianpu')}>
              简谱数字懒人键（1–7）
            </button>
          </div>
        </div>
        <div className="wait-keyboard" style={{ gridTemplateColumns: `repeat(${whiteKeys.length}, minmax(0, 1fr))` }}>
          {whiteKeys.map((k, idx) => {
            const isTarget = current?.midi === k.midi;
            const isWrong = wrongMidi === k.midi;
            const whiteCap = kbdMode === 'qwerty' ? keycapForMidi(k.midi, qwertyBaseOctave) : undefined;
            const sharpKey = keys.find(item => item.midi === k.midi + 1 && item.black);
            const sharpCap =
              sharpKey && kbdMode === 'qwerty' ? keycapForMidi(sharpKey.midi, qwertyBaseOctave) : undefined;
            return (
              <div className="wait-key-slot" key={k.midi}>
                <button
                  type="button"
                  className={`wait-white-key ${isTarget ? 'target' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => handleMidiNote(k.midi)}
                >
                  {whiteCap && <kbd className="wait-cap">{whiteCap}</kbd>}
                  <span>{k.note}</span>
                </button>
                {sharpKey && idx < whiteKeys.length - 1 && (
                  <button
                    type="button"
                    className={`wait-black-key ${current?.midi === sharpKey.midi ? 'target' : ''} ${wrongMidi === sharpKey.midi ? 'wrong' : ''}`}
                    aria-label={sharpKey.note}
                    onClick={() => handleMidiNote(sharpKey.midi)}
                  >
                    {sharpCap && <kbd>{sharpCap}</kbd>}
                    <small>{sharpKey.note.replace(/\d/, '')}</small>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="wait-kbd-tip">
          <Keyboard size={13} />
          {kbdMode === 'qwerty'
            ? `已自动对齐本曲音域（C${qwertyBaseOctave}–E${qwertyBaseOctave + 2}）：照着亮绿灯琴键上的键帽敲电脑键盘即可提前演练真实电子琴指位！`
            : '当前为简谱懒人模式：直接敲数字键 1–7 对应简谱音符，或直接点亮绿灯的屏幕琴键。'}
        </p>
      </div>

      {done && (
        <div className="wait-done-banner">
          <span>
            <Sparkles size={15} />
            太棒了！可以把速度调快一点，或者换下一首继续挑战。
          </span>
          <div className="jp-actions">
            <button type="button" className="button outline small" onClick={() => resetRun(safeFrom, safeTo)}>
              再弹一遍
            </button>
            <button type="button" className="button primary small" onClick={onNextPiece}>
              练下一首曲子
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const repertoireFilters = [
  { id: 'all', label: '全部曲目' },
  { id: 'L1', label: 'L1 入门' },
  { id: 'L2', label: 'L2 进阶' },
  { id: 'piano', label: '钢琴' },
  { id: 'guitar', label: '吉他' },
  { id: 'folk', label: '葫芦丝 / 古筝 / 民乐' },
  { id: 'portable', label: '卡林巴 / 竖笛 / 声乐' },
] as const;

type FilterId = (typeof repertoireFilters)[number]['id'];

export function RepertoireWidget() {
  const [filter, setFilter] = useState<FilterId>('all');
  const [selectedId, setSelectedId] = useState(repertoirePieces[0].id);
  const [mode, setMode] = useState<'listen' | 'wait'>('listen');

  const filtered = useMemo(() => {
    return repertoirePieces.filter(item => {
      if (filter === 'all') return true;
      if (filter === 'L1' || filter === 'L2') return item.stage === filter;
      if (filter === 'piano') return item.instruments.includes('钢琴');
      if (filter === 'guitar') return item.instruments.includes('吉他');
      if (filter === 'folk') return /葫芦丝|古筝|口笛/.test(item.instruments);
      return /卡林巴|竖笛|声乐|尤克里里/.test(item.instruments);
    });
  }, [filter]);

  const piece = filtered.find(item => item.id === selectedId) ?? filtered[0] ?? repertoirePieces[0];
  const canWait = piece.kind === 'jianpu' && Boolean(piece.jianpu);
  const activeMode = canWait ? mode : 'listen';

  function selectNextPiece() {
    const idx = filtered.findIndex(item => item.id === piece.id);
    const next = filtered[(idx + 1) % filtered.length] ?? repertoirePieces[0];
    setSelectedId(next.id);
  }

  return (
    <div className="repertoire-widget">
      <div className="tool-heading">
        <div>
          <span className="eyebrow">PLAY A COMPLETE PIECE</span>
          <h2>挑一首完整入门曲，慢速循环或“弹对才前进”练熟</h2>
        </div>
        <span className="pill">{repertoirePieces.length} 首公版经典曲</span>
      </div>
      <p className="beginner-tip-bar">
        <strong>新手练曲三步：</strong>
        先在“听示范慢练”里听熟旋律并开 75% 循环 → 切到<strong>“弹对才前进（跟弹模式）”</strong>，用键盘、USB
        电子琴或麦克风（支持葫芦丝/吉他/古筝/清唱）稳稳练准每一个音！
      </p>

      <div className="repertoire-filter-row" role="group" aria-label="筛选练习曲目">
        {repertoireFilters.map(item => (
          <button
            key={item.id}
            type="button"
            className={filter === item.id ? 'active' : ''}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="repertoire-picker" role="tablist" aria-label="选择入门练习曲">
        {filtered.map(item => (
          <button
            key={item.id}
            role="tab"
            aria-selected={item.id === piece.id}
            className={`repertoire-tab${item.id === piece.id ? ' active' : ''}`}
            onClick={() => setSelectedId(item.id)}
          >
            <span className="repertoire-stage">{item.stage}</span>
            <strong>{item.title}</strong>
            <small>{item.instruments}</small>
          </button>
        ))}
      </div>

      <div className="repertoire-mode-bar">
        <p className="muted repertoire-desc">{piece.description}</p>
        {canWait && (
          <div className="segmented" role="group" aria-label="练习模式切换">
            <button type="button" className={activeMode === 'listen' ? 'active' : ''} onClick={() => setMode('listen')}>
              听示范 / A–B 慢速循环
            </button>
            <button type="button" className={activeMode === 'wait' ? 'active' : ''} onClick={() => setMode('wait')}>
              弹对才前进（跟弹模式）
            </button>
          </div>
        )}
      </div>

      {activeMode === 'wait' && canWait ? (
        <RepertoireWaitMode key={`wait-${piece.id}`} piece={piece} onNextPiece={selectNextPiece} />
      ) : piece.kind === 'jianpu' && piece.jianpu ? (
        <JianpuWidget key={piece.id} examples={[piece.jianpu]} />
      ) : piece.tab ? (
        <TabWidget key={piece.id} examples={[piece.tab]} />
      ) : null}
    </div>
  );
}
