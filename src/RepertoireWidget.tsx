import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Keyboard, Piano, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { Note } from 'tonal';
import { playEvents, playNote } from './audio';
import { jianpuPitch, measures, parseJianpu, parseSequence } from './jianpu';
import type { Jianpu, JianpuNote } from './jianpu';
import { JianpuLine, JianpuWidget, TabWidget } from './LessonWidgets';
import { StaffSvg } from './StaffSvg';
import { createMidiConnection } from './midi';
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
  // Ensure range starts and ends on a white key for clean keyboard rendering.
  const isBlack = (m: number) => [1, 3, 6, 8, 10].includes(m % 12);
  while (isBlack(minMidi) && minMidi > 48) minMidi -= 1;
  while (isBlack(maxMidi) && maxMidi < 88) maxMidi += 1;
  const keys: { midi: number; note: string; black: boolean }[] = [];
  for (let m = minMidi; m <= maxMidi; m += 1) {
    keys.push({ midi: m, note: Note.fromMidi(m) || 'C4', black: isBlack(m) });
  }
  return keys;
}

/** Wait-mode ("弹对才前进") interactive slow practice for any jianpu repertoire piece. */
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
    '照着亮绿灯的琴键弹（支持鼠标、键盘 1–7 / A–K 或 MIDI 琴），弹对自动走下一音。',
  );
  const [midiState, setMidiState] = useState('');
  const flashTimer = useRef<number | null>(null);
  const midiRef = useRef<{ toggle(): Promise<void>; dispose(): void } | null>(null);

  useStudyClock(true);

  const safeFrom = Math.min(fromBar, totalBars);
  const safeTo = Math.max(safeFrom, Math.min(toBar, totalBars));
  const targets = useMemo(() => extractWaitTargets(parsed, safeFrom, safeTo), [parsed, safeFrom, safeTo]);
  const keys = useMemo(() => buildKeyRange(targets), [targets]);
  const done = targets.length > 0 && cursor >= targets.length;
  const current = done ? undefined : targets[cursor];

  useEffect(
    () => () => {
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      midiRef.current?.dispose();
    },
    [],
  );

  const resetRun = useCallback(
    (nextFrom = safeFrom, nextTo = safeTo) => {
      setFromBar(nextFrom);
      setToBar(nextTo);
      setCursor(0);
      setHits(0);
      setAttempts(0);
      setWrongMidi(null);
      setStatusMsg('照着亮绿灯的琴键弹，弹对自动走下一音。');
    },
    [safeFrom, safeTo],
  );

  const handleMidiNote = useCallback(
    (midi: number) => {
      const noteName = Note.fromMidi(midi) || 'C4';
      void playNote(noteName, example.instrument ?? 'piano');
      if (!current) return;
      setAttempts(a => a + 1);
      if (midi === current.midi) {
        setHits(h => h + 1);
        setWrongMidi(null);
        const nextIdx = cursor + 1;
        setCursor(nextIdx);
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
      } else {
        setWrongMidi(midi);
        if (flashTimer.current) window.clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setWrongMidi(null), 420);
        const dir = midi < current.midi ? '偏低了，往右边高音找' : '偏高了，往左边低音找';
        setStatusMsg(`刚刚弹的是 ${noteName}（${dir}）—— 当前需要弹 ${current.degree} (${current.pitch})。`);
      }
    },
    [current, cursor, example.instrument, exercise, targets],
  );

  const latestHandler = useRef(handleMidiNote);
  useEffect(() => {
    latestHandler.current = handleMidiNote;
  }, [handleMidiNote]);

  // Computer keyboard support: 1-7 plays the scale degree matching the target's octave when exact degree matches, A-K plays C4-C5.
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
  }, [current, parsed]);

  function connectMidi() {
    if (!('requestMIDIAccess' in navigator)) {
      notify('当前浏览器不支持 Web MIDI，可直接用屏幕或电脑键盘跟弹。');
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
                请弹：简谱 {current.degree}（{solfege[current.degree]} · {current.pitch}）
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
          <button type="button" className="text-button" onClick={connectMidi}>
            <Piano size={14} />
            {midiState || '连接 MIDI 琴'}
          </button>
        </div>
      </div>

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
        <div className="wait-keyboard" style={{ gridTemplateColumns: `repeat(${whiteKeys.length}, minmax(0, 1fr))` }}>
          {whiteKeys.map((k, idx) => {
            const isTarget = current?.midi === k.midi;
            const isWrong = wrongMidi === k.midi;
            const sharpKey = keys.find(item => item.midi === k.midi + 1 && item.black);
            return (
              <div className="wait-key-slot" key={k.midi}>
                <button
                  type="button"
                  className={`wait-white-key ${isTarget ? 'target' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => handleMidiNote(k.midi)}
                >
                  <span>{k.note}</span>
                </button>
                {sharpKey && idx < whiteKeys.length - 1 && (
                  <button
                    type="button"
                    className={`wait-black-key ${current?.midi === sharpKey.midi ? 'target' : ''} ${wrongMidi === sharpKey.midi ? 'wrong' : ''}`}
                    aria-label={sharpKey.note}
                    onClick={() => handleMidiNote(sharpKey.midi)}
                  >
                    <small>{sharpKey.note.replace(/\d/, '')}</small>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="wait-kbd-tip">
          <Keyboard size={13} />
          直接按亮绿灯的琴键，或敲电脑数字键 1–7（对应简谱唱名）/ 字母键 A–K；也可连接实体 MIDI 键盘。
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
  { id: 'folk', label: '古筝 / 民乐' },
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
      if (filter === 'folk') return /古筝|口笛/.test(item.instruments);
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
        先在“听示范慢练”里听熟旋律并开 75% 循环 → 切到<strong>“弹对才前进（跟弹模式）”</strong>
        把每个音稳稳弹准，不用怕跟不上节拍！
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
