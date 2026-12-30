import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cable,
  Check,
  ChevronRight,
  Headphones,
  Keyboard,
  Music2,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { Note } from 'tonal';
import {
  cMajor,
  chordVoicing,
  earQuestion,
  basicGuitarChords,
  chordBarres,
  chordLabels,
  fretNote,
  guitarChords,
  guitarStrings,
  intervalSet,
  keyboardKeys,
  melody,
  noteNames,
  tapTempo,
  theoryChord,
} from './music';
import { metronome, playNote, playSequence } from './audio';
import type { Voice } from './audio';
import { beginnerChordDrills, buildQwertyKeyboard, lookupQwertyKey } from './keyboard-map';
import { useLearningActions, useStudyClock } from './learning';
import { createMidiConnection } from './midi';
import { parseJianpu } from './jianpu';
import { StaffSvg } from './StaffSvg';

const cMajorScaleScore = parseJianpu("1=C 4/4 | 1 2 3 4 | 5 6 7 1' ||");

export function ScorePreview({ label = 'C 大调上行音阶五线谱' }: { label?: string } = {}) {
  return (
    <div className="score-preview">
      <StaffSvg score={cMajorScaleScore} label={label} />
    </div>
  );
}

const voiceChoices: { id: Voice; label: string }[] = [
  { id: 'piano', label: '电子钢琴' },
  { id: 'guitar', label: '拨弦吉他' },
  { id: 'wind', label: '柔和管乐' },
  { id: 'kalimba', label: '卡林巴' },
];

export function PianoTool({ compact = false }: { compact?: boolean }) {
  const { exercise, notify } = useLearningActions();
  const [mode, setMode] = useState<'free' | 'find' | 'melody'>('free');
  const [layout, setLayout] = useState<'dual' | 'single'>(compact ? 'single' : 'dual');
  const [baseOctave, setBaseOctave] = useState(3);
  const [voice, setVoice] = useState<Voice>('piano');
  const [sustainLock, setSustainLock] = useState(false);
  const [spaceSustain, setSpaceSustain] = useState(false);
  const [showKeyGuide, setShowKeyGuide] = useState(!compact);
  const [active, setActive] = useState<string[]>([]);
  const [held, setHeld] = useState<string[]>([]);
  const [target, setTarget] = useState('C4');
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const [midiStatus, setMidiStatus] = useState('');
  const [midiConnected, setMidiConnected] = useState(false);
  const [midiConnecting, setMidiConnecting] = useState(false);
  const toolRef = useRef<HTMLDivElement>(null);
  const midiConnection = useRef<ReturnType<typeof createMidiConnection> | null>(null);
  const highlightTimers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const [playing, setPlaying] = useState(false);
  useStudyClock(playing);

  const sustainOn = sustainLock || spaceSustain;
  const dualKeys = useMemo(() => buildQwertyKeyboard(baseOctave), [baseOctave]);

  useEffect(
    () => () => {
      highlightTimers.current.forEach(clearTimeout);
    },
    [],
  );

  const press = useCallback(
    (note: string, fromHold = false) => {
      setPlaying(true);
      const dur = sustainOn ? 1.85 : voice === 'wind' ? 0.72 : 0.56;
      playNote(note, voice, dur).catch(() => notify('暂时无法发声，请检查浏览器的声音权限。'));
      if (!fromHold) {
        setActive(previous => [...previous.filter(item => item !== note), note]);
        const timeout = setTimeout(() => {
          setActive(previous => previous.filter(item => item !== note));
          highlightTimers.current.delete(timeout);
        }, 260);
        highlightTimers.current.add(timeout);
      }
      if (mode === 'find') {
        if (note === target) {
          exercise();
          setMessage(`找到了，${note}！`);
          const pool =
            layout === 'dual'
              ? dualKeys.filter(key => !key.black && key.note !== target)
              : keyboardKeys.filter(key => !key.note.includes('#') && key.note !== target);
          setTarget(pool[Math.floor(Math.random() * pool.length)].note);
        } else setMessage(`这是 ${note}，再找找 ${target}。`);
      }
      if (mode === 'melody') {
        if (note === melody[step]) {
          if (step === melody.length - 1) {
            exercise();
            setMessage('完整弹完了一句！再来一次吧。');
            setStep(0);
          } else {
            setStep(previous => previous + 1);
            setMessage('很好，继续下一个音。');
          }
        } else setMessage(`再试一次，当前需要弹 ${melody[step]}。`);
      }
    },
    [mode, target, step, exercise, notify, sustainOn, voice, layout, dualKeys],
  );

  useEffect(() => {
    const isBlocked = (event: KeyboardEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')
      )
        return true;
      const modal = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
      return Boolean(modal && toolRef.current && !modal.contains(toolRef.current));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isBlocked(event)) return;
      if (event.key === ' ') {
        event.preventDefault();
        setSpaceSustain(true);
        return;
      }
      if (layout === 'dual') {
        if (event.key === '[' || event.key === 'ArrowLeft') {
          event.preventDefault();
          setBaseOctave(oct => Math.max(2, oct - 1));
          return;
        }
        if (event.key === ']' || event.key === 'ArrowRight') {
          event.preventDefault();
          setBaseOctave(oct => Math.min(4, oct + 1));
          return;
        }
        const hit = lookupQwertyKey(event.key, baseOctave);
        if (hit) {
          event.preventDefault();
          setHeld(prev => (prev.includes(hit.note) ? prev : [...prev, hit.note]));
          press(hit.note, true);
        }
        return;
      }
      const key = keyboardKeys.find(item => item.key === event.key.toLowerCase());
      if (key) {
        event.preventDefault();
        setHeld(prev => (prev.includes(key.note) ? prev : [...prev, key.note]));
        press(key.note, true);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ') {
        setSpaceSustain(false);
        return;
      }
      if (layout === 'dual') {
        const hit = lookupQwertyKey(event.key, baseOctave);
        if (hit) setHeld(prev => prev.filter(n => n !== hit.note));
        return;
      }
      const key = keyboardKeys.find(item => item.key === event.key.toLowerCase());
      if (key) setHeld(prev => prev.filter(n => n !== key.note));
    };

    const clearHeld = () => {
      setHeld([]);
      setSpaceSustain(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
    };
  }, [press, layout, baseOctave]);
  const latestPress = useRef(press);
  useEffect(() => {
    latestPress.current = press;
  }, [press]);
  useEffect(() => {
    const connection = createMidiConnection(
      () => navigator.requestMIDIAccess({ sysex: false }),
      note => latestPress.current(Note.fromMidi(note)),
      state => {
        setMidiConnected(state.phase === 'connected');
        setMidiConnecting(state.phase === 'connecting');
        setMidiStatus(
          state.phase === 'connecting'
            ? '正在等待 MIDI 访问权限…'
            : state.phase === 'denied'
              ? '未获得 MIDI 访问权限。仍可使用屏幕键盘。'
              : state.phase === 'disconnected'
                ? '键盘已断开'
                : state.inputCount
                  ? `已连接 ${state.inputCount} 个键盘，可直接弹奏`
                  : '尚未发现键盘，请插入 MIDI 设备',
        );
      },
    );
    midiConnection.current = connection;
    return () => {
      connection.dispose();
      midiConnection.current = null;
    };
  }, []);
  function connectMidi() {
    if (!navigator.requestMIDIAccess) {
      setMidiStatus('当前浏览器不支持 MIDI，请使用支持 Web MIDI 的浏览器。');
      return;
    }
    void midiConnection.current?.toggle();
  }
  const isPressed = (note: string) => active.includes(note) || held.includes(note);
  const singleWhiteKeys = keyboardKeys.filter(key => !key.note.includes('#'));
  const dualWhiteKeys = dualKeys.filter(key => !key.black);
  const targetKeycap =
    layout === 'dual'
      ? dualKeys.find(k => k.note === (mode === 'find' ? target : melody[step]))?.label
      : keyboardKeys.find(k => k.note === (mode === 'find' ? target : melody[step]))?.key.toUpperCase();

  return (
    <div className="piano-tool" ref={toolRef}>
      {!compact && (
        <div className="tool-heading">
          <div>
            <span className="eyebrow">COMPUTER ELECTRONIC KEYBOARD</span>
            <h2>用电脑键盘提前演练 29 键双八度电子琴</h2>
          </div>
          <div className="jp-actions">
            <button
              type="button"
              className="button outline small"
              aria-expanded={showKeyGuide}
              onClick={() => setShowKeyGuide(v => !v)}
            >
              <Keyboard size={15} />
              {showKeyGuide ? '收起键位指南' : '双手键位与和弦指南'}
            </button>
            <button className="button subtle small" onClick={connectMidi} disabled={midiConnecting}>
              <Cable size={15} />
              {midiConnecting ? '正在连接…' : midiConnected ? '断开 MIDI' : '连接 MIDI 键盘'}
            </button>
          </div>
        </div>
      )}

      <div className="ekbd-toolbar">
        <div className="segmented" aria-label="钢琴练习模式">
          {(
            [
              ['free', '自由弹奏'],
              ['find', '找音练习'],
              ['melody', '旋律跟弹'],
            ] as const
          ).map(([id, title]) => (
            <button
              key={id}
              className={mode === id ? 'selected' : ''}
              onClick={() => {
                setMode(id);
                setMessage('');
                setStep(0);
                setPlaying(false);
              }}
            >
              {title}
            </button>
          ))}
        </div>

        <div className="ekbd-controls">
          <div className="segmented" aria-label="键盘布局切换">
            <button
              type="button"
              className={layout === 'dual' ? 'selected' : ''}
              onClick={() => {
                setLayout('dual');
                setHeld([]);
              }}
            >
              双八度电子琴（29 键）
            </button>
            <button
              type="button"
              className={layout === 'single' ? 'selected' : ''}
              onClick={() => {
                setLayout('single');
                setHeld([]);
              }}
            >
              单八度精简（A–K）
            </button>
          </div>

          {layout === 'dual' && (
            <div className="ekbd-octave" aria-label="八度移调">
              <button
                type="button"
                className="button outline small"
                disabled={baseOctave <= 2}
                title="降一个八度（快捷键 [ ）"
                onClick={() => setBaseOctave(o => Math.max(2, o - 1))}
              >
                - 八度 [
              </button>
              <span>
                C{baseOctave} – E{baseOctave + 2}
              </span>
              <button
                type="button"
                className="button outline small"
                disabled={baseOctave >= 4}
                title="升一个八度（快捷键 ] ）"
                onClick={() => setBaseOctave(o => Math.min(4, o + 1))}
              >
                + 八度 ]
              </button>
            </div>
          )}

          <label className="ekbd-voice">
            音色
            <select aria-label="电子琴音色" value={voice} onChange={e => setVoice(e.target.value as Voice)}>
              {voiceChoices.map(v => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`button small ${sustainOn ? 'primary' : 'outline'}`}
            onClick={() => setSustainLock(v => !v)}
            title="按住空格键 Space 或点击锁定延音踏板"
          >
            {sustainOn ? '延音踏板：已踩下' : '延音踏板（按住 Space）'}
          </button>
        </div>
      </div>

      {showKeyGuide && layout === 'dual' && (
        <section className="ekbd-guide" aria-label="电脑键盘模拟电子琴键位说明与双手和弦演练">
          <div className="ekbd-guide-rows">
            <div>
              <strong>
                右手主旋律（中/高音 C{baseOctave + 1}–E{baseOctave + 2}）：
              </strong>
              白键 <code>Q W E R T Y U I O P</code>，正上方黑键 <code>2 3</code> · <code>5 6 7</code> · <code>9 0</code>
            </div>
            <div>
              <strong>
                左手低音伴奏（低音 C{baseOctave}–B{baseOctave}）：
              </strong>
              白键 <code>Z X C V B N M</code>，正上方黑键 <code>S D</code> · <code>G H J</code>
              （支持多键同时按出双手和弦！）
            </div>
          </div>
          <div className="ekbd-chords">
            <span>点下方试听并照着键盘同时按下，30 秒练会双手流行和弦：</span>
            <div className="ekbd-chord-list">
              {beginnerChordDrills.map(drill => (
                <button
                  key={drill.name}
                  type="button"
                  className="ekbd-chord-chip"
                  onClick={() => {
                    setPlaying(true);
                    void playSequence(drill.notes, true, voice);
                    setActive(drill.notes);
                    const t = setTimeout(() => {
                      setActive([]);
                      highlightTimers.current.delete(t);
                    }, 650);
                    highlightTimers.current.add(t);
                  }}
                >
                  <strong>{drill.name}</strong>
                  <code>{drill.keys}</code>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="piano-prompt">
        <Music2 size={18} />
        <span>
          {mode === 'free' ? (
            layout === 'dual' ? (
              '左手 Z–M（低音）+ 右手 Q–P（主旋律），数字行 2–0 与 S/D/G/H/J 为黑键，按住 Space 模拟延音踏板'
            ) : (
              '点击琴键，或用电脑键盘 A–K（黑键 W E T Y U）弹奏'
            )
          ) : mode === 'find' ? (
            <>
              在键盘上找到 <strong>{target}</strong>
              {targetKeycap && <small>（电脑键 [{targetKeycap}]）</small>}
            </>
          ) : (
            <>
              下一音 <strong>{melody[step]}</strong>
              {targetKeycap && <small>电脑键 [{targetKeycap}] · 按自己的节奏弹</small>}
            </>
          )}
        </span>
        {mode === 'melody' && (
          <button
            className="text-button"
            onClick={() => playSequence(melody, false, voice).catch(() => notify('无法播放示范，请重试。'))}
          >
            <Play size={14} />
            听示范
          </button>
        )}
      </div>

      {mode === 'melody' && (
        <div className="melody-steps">
          {melody.map((note, index) => (
            <span key={index} className={index === step ? 'current' : index < step ? 'done' : ''}>
              {note.slice(0, -1)}
            </span>
          ))}
        </div>
      )}

      {layout === 'dual' ? (
        <div
          className="ekbd-stage"
          role="group"
          aria-label={`从 C${baseOctave} 到 E${baseOctave + 2} 的 29 键双八度电子琴键盘`}
        >
          <div className="ekbd-keys" style={{ gridTemplateColumns: `repeat(${dualWhiteKeys.length}, minmax(0, 1fr))` }}>
            {dualWhiteKeys.map((key, idx) => {
              const sharpKey = dualKeys.find(item => item.midi === key.midi + 1 && item.black);
              const isHint =
                (mode === 'melody' && melody[step] === key.note) || (mode === 'find' && target === key.note);
              return (
                <div className="ekbd-slot" key={key.note}>
                  <button
                    type="button"
                    className={`ekbd-white ${key.hand} ${isPressed(key.note) ? 'pressed' : ''} ${isHint ? 'next' : ''}`}
                    onPointerDown={event => {
                      event.preventDefault();
                      press(key.note);
                    }}
                    onClick={event => {
                      if (event.detail === 0) press(key.note);
                    }}
                    aria-label={`弹奏 ${key.note}，简谱 ${key.jianpu}，电脑键 ${key.label}`}
                  >
                    <kbd className="ekbd-cap">{key.label}</kbd>
                    <span className="ekbd-jp">{key.jianpu}</span>
                    <small className="ekbd-note">{key.note}</small>
                  </button>
                  {sharpKey && idx < dualWhiteKeys.length - 1 && (
                    <button
                      type="button"
                      className={`ekbd-black ${isPressed(sharpKey.note) ? 'pressed' : ''}`}
                      onPointerDown={event => {
                        event.preventDefault();
                        press(sharpKey.note);
                      }}
                      onClick={event => {
                        if (event.detail === 0) press(sharpKey.note);
                      }}
                      aria-label={`弹奏 ${sharpKey.note}，电脑键 ${sharpKey.label}`}
                    >
                      <kbd>{sharpKey.label}</kbd>
                      <small>{sharpKey.note.replace(/\d/, '')}</small>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="keyboard" role="group" aria-label="从 C4 到 C5 的钢琴键盘">
          {singleWhiteKeys.map(key => (
            <button
              key={key.note}
              className={`white-key ${isPressed(key.note) ? 'pressed' : ''}`}
              onPointerDown={event => {
                event.preventDefault();
                press(key.note);
              }}
              onClick={event => {
                if (event.detail === 0) press(key.note);
              }}
              aria-label={`弹奏 ${key.note}`}
            >
              <span>
                {key.note}
                <small>{key.key.toUpperCase()}</small>
              </span>
            </button>
          ))}
          {keyboardKeys
            .filter(key => key.note.includes('#'))
            .map(key => {
              const originalIndex = keyboardKeys.indexOf(key);
              const left = keyboardKeys.slice(0, originalIndex).filter(item => !item.note.includes('#')).length;
              return (
                <button
                  key={key.note}
                  style={{ left: `calc(${left * 12.5}% - 3.5%)` }}
                  className={`black-key ${isPressed(key.note) ? 'pressed' : ''}`}
                  onPointerDown={event => {
                    event.preventDefault();
                    press(key.note);
                  }}
                  onClick={event => {
                    if (event.detail === 0) press(key.note);
                  }}
                  aria-label={`弹奏 ${key.note}`}
                >
                  <small>{key.key.toUpperCase()}</small>
                </button>
              );
            })}
        </div>
      )}

      <div className="tool-foot">
        <span>{voiceChoices.find(v => v.id === voice)?.label} · 中央 C = C4 · 快捷键 [ / ] 切换八度，Space 延音</span>
        {playing && (
          <button className="text-button" onClick={() => setPlaying(false)}>
            结束本次练习
          </button>
        )}
      </div>
      {midiStatus && (
        <p className="tool-feedback" role="status">
          {midiStatus}
        </p>
      )}
      {message && (
        <p className="tool-feedback" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

export function GuitarTool({ compact = false, chords = basicGuitarChords }: { compact?: boolean; chords?: string[] }) {
  const { notify } = useLearningActions();
  const [chord, setChord] = useState(chords === basicGuitarChords ? 'Am' : chords[0]);
  const barre = chordBarres[chord];
  const [active, setActive] = useState('');
  const [started, setStarted] = useState(false);
  useStudyClock(started);
  const shape = guitarChords[chord];
  function fret(string: number, position: number) {
    const note = fretNote(string, position);
    setActive(`${6 - string} 弦 · ${position === 0 ? '空弦' : `${position} 品`} · ${note}`);
    setStarted(true);
    playNote(note, 'guitar').catch(() => notify('暂时无法发声，请检查声音权限。'));
  }
  return (
    <div className="guitar-tool">
      {!compact && (
        <div className="tool-heading">
          <div>
            <span className="eyebrow">SIX STRINGS, ENDLESS STORIES</span>
            <h2>在六根弦上，找到自己的声音</h2>
          </div>
          <span className="pill">标准调弦</span>
        </div>
      )}
      <p className="muted">点击空弦或品位听参考音。指板从上到下是第 1 弦到第 6 弦。</p>
      <div className="fretboard-scroll">
        <div className="fretboard" role="group" aria-label="吉他前五品指板">
          <div className="fret-numbers">
            <span>空弦</span>
            {[1, 2, 3, 4, 5].map(n => (
              <span key={n}>{n} 品</span>
            ))}
          </div>
          {[5, 4, 3, 2, 1, 0].map(index => (
            <div
              className="string-row"
              key={index}
              style={{ '--string-width': `${1 + (5 - index) * 0.45}px` } as React.CSSProperties}
            >
              {[0, 1, 2, 3, 4, 5].map(position => (
                <button
                  onClick={() => fret(index, position)}
                  key={position}
                  aria-label={`${6 - index} 弦 ${position} 品 ${fretNote(index, position)}`}
                  className={
                    active ===
                    `${6 - index} 弦 · ${position === 0 ? '空弦' : `${position} 品`} · ${fretNote(index, position)}`
                      ? 'active'
                      : ''
                  }
                >
                  <span>{position === 0 ? guitarStrings[index] : Note.pitchClass(fretNote(index, position))}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="chord-area">
        <div>
          <h3>从一个开放和弦开始</h3>
          <div className="chord-options">
            {chords.map(name => (
              <button key={name} className={name === chord ? 'selected' : ''} onClick={() => setChord(name)}>
                {chordLabels[name] ?? name}
              </button>
            ))}
          </div>
          <p className="muted">
            ○ 空弦可弹　× 不弹
            <br />
            图中从左到右：6 弦 → 1 弦
          </p>
          <button
            className="button primary small"
            onClick={() => {
              setStarted(true);
              playSequence(chordVoicing(chord), true, 'guitar').catch(() => notify('无法播放和弦，请重试。'));
            }}
          >
            <Volume2 size={16} />
            听听 {chordLabels[chord] ?? chord} 和弦
          </button>
        </div>
        <svg
          className="chord-diagram"
          viewBox="0 0 180 170"
          role="img"
          aria-label={`${chordLabels[chord] ?? chord} 和弦图`}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <line
              key={i}
              x1="35"
              y1={35 + i * 29}
              x2="145"
              y2={35 + i * 29}
              stroke="#8f9b8d"
              strokeWidth={i === 0 ? 4 : 1}
            />
          ))}
          {barre && (
            <rect
              x={35 + barre.from * 22 - 9}
              y={35 + (barre.fret - 0.5) * 29 - 7}
              width={(barre.to - barre.from) * 22 + 18}
              height="14"
              rx="7"
              fill="#486253"
              opacity="0.55"
            />
          )}
          {shape.map((position, index) => (
            <g key={index}>
              <line x1={35 + index * 22} y1="35" x2={35 + index * 22} y2="151" stroke="#8f9b8d" />
              {position > 0 ? (
                <>
                  <circle cx={35 + index * 22} cy={35 + (position - 0.5) * 29} r="8" fill="#486253" />
                  <text
                    x={35 + index * 22}
                    y={39 + (position - 0.5) * 29}
                    textAnchor="middle"
                    fill="white"
                    fontSize="10"
                  >
                    {position}
                  </text>
                </>
              ) : (
                <text x={35 + index * 22} y="21" textAnchor="middle" fill="#486253" fontSize="15">
                  {position === 0 ? '○' : '×'}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className="tool-foot">
        <span role="status">{active || '每前进一品，音高升高一个半音。'}</span>
        {started && (
          <button className="text-button" onClick={() => setStarted(false)}>
            结束练习
          </button>
        )}
      </div>
    </div>
  );
}

export function EarTool({
  compact = false,
  pool,
  mixed = false,
}: {
  compact?: boolean;
  pool?: string[];
  mixed?: boolean;
}) {
  const { exercise, notify } = useLearningActions();
  const choices = intervalSet(pool);
  const [question, setQuestion] = useState(() => earQuestion(Math.random, choices, mixed));
  const [heard, setHeard] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(1);
  const [correct, setCorrect] = useState(0);
  const [started, setStarted] = useState(false);
  const playTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (playTimer.current) clearTimeout(playTimer.current);
    },
    [],
  );
  useStudyClock(started);
  async function listen() {
    setPlaying(true);
    setStarted(true);
    try {
      await playSequence(question.notes, false, 'piano', 0.7);
      setHeard(true);
      playTimer.current = setTimeout(() => setPlaying(false), 1400);
    } catch {
      setPlaying(false);
      notify('暂时无法播放题目，请检查声音权限。');
    }
  }
  const right = answer === question.interval.id;
  return (
    <div className="ear-tool">
      {!compact && (
        <div className="tool-heading">
          <div>
            <span className="eyebrow">LISTEN A LITTLE CLOSER</span>
            <h2>两个音之间，藏着多远的距离？</h2>
          </div>
          <span className="pill">入门 · {choices.length} 种音程</span>
        </div>
      )}
      <div className="ear-stage">
        <span className="round-label">
          第 {round} 题 · 已答对 {correct} 题
        </span>
        <button
          className={`listen-button ${playing ? 'playing' : ''}`}
          onClick={listen}
          disabled={playing}
          aria-label={heard ? '再次播放题目' : '播放音程题目'}
        >
          <Headphones size={34} strokeWidth={1.4} />
        </button>
        <h3>{playing ? '专心听，感受两个音的距离…' : heard ? '这两个音是什么关系？' : '准备好了吗？先听两个音'}</h3>
        <p className="muted">{heard ? '可以重复听，慢慢建立自己的听觉记忆。' : '点击耳机播放，再选择你听到的音程。'}</p>
      </div>
      <div className="ear-options">
        {choices.map(interval => (
          <button
            key={interval.id}
            disabled={!heard || !!answer || playing}
            className={
              answer
                ? interval.id === question.interval.id
                  ? 'correct'
                  : answer === interval.id
                    ? 'incorrect'
                    : ''
                : ''
            }
            onClick={() => {
              setAnswer(interval.id);
              if (interval.id === question.interval.id) {
                setCorrect(n => n + 1);
                exercise();
              }
            }}
          >
            {interval.title}
            {answer && interval.id === question.interval.id && <Check size={15} />}
          </button>
        ))}
      </div>
      {answer && (
        <div className={`answer-feedback ${right ? 'success' : 'retry'}`} role="status">
          <strong>{right ? '听对了，继续保持。' : `这次是${question.interval.title}，再听一次感受距离。`}</strong>
          <p>
            {question.notes.join(' → ')}，相距 {question.interval.semitones} 个半音。
          </p>
          <button
            className="text-button"
            onClick={() => {
              setQuestion(earQuestion(Math.random, choices, mixed));
              setHeard(false);
              setAnswer(null);
              setRound(n => n + 1);
            }}
          >
            下一题
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {started && (
        <div className="tool-foot">
          <span>起始音会变化，练习的是距离。</span>
          <button className="text-button" onClick={() => setStarted(false)}>
            暂停计时
          </button>
        </div>
      )}
    </div>
  );
}

export function RhythmTool({ compact = false, meter = 4 }: { compact?: boolean; meter?: number }) {
  const { notify, exercise } = useLearningActions();
  const [bpm, setBpm] = useState(72);
  const [beats, setBeats] = useState(meter);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [taps, setTaps] = useState<number[]>([]);
  const [result, setResult] = useState<ReturnType<typeof tapTempo>>(null);
  const saved = useRef(false);
  useStudyClock(running);
  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    metronome(
      bpm,
      beat => {
        if (!cancelled) setBeat(beat);
      },
      beats,
    )
      .then(dispose => {
        if (cancelled) dispose();
        else stop = dispose;
      })
      .catch(() => {
        if (cancelled) return;
        setBeat(-1);
        setRunning(false);
        notify('暂时无法启动节拍器，请重试。');
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [running, bpm, beats, notify]);
  function tap() {
    const now = performance.now();
    const next = taps.length && now - taps[taps.length - 1] <= 5000 ? [...taps, now].slice(-12) : [now];
    setTaps(next);
    const calculation = tapTempo(next);
    setResult(calculation);
    if (calculation && !saved.current) {
      exercise();
      saved.current = true;
    }
  }
  return (
    <div className="rhythm-tool">
      {!compact && (
        <div className="tool-heading">
          <div>
            <span className="eyebrow">FIND YOUR STEADY BEAT</span>
            <h2>慢下来，让每一拍都稳稳落下</h2>
          </div>
          <span className="pill">{beats}/4 拍</span>
        </div>
      )}
      <div className="metronome-body">
        <span className="eyebrow">TEMPO</span>
        <div className="bpm-number">
          {bpm}
          <span>BPM</span>
        </div>
        <label className="range-label">
          <span>40</span>
          <input
            aria-label="节拍器速度"
            type="range"
            min="40"
            max="180"
            value={bpm}
            onChange={event => setBpm(Number(event.target.value))}
          />
          <span>180</span>
        </label>
        <div className="segmented meter-choice" role="group" aria-label="拍号">
          {[2, 3, 4].map(value => (
            <button
              key={value}
              className={beats === value ? 'selected' : ''}
              aria-pressed={beats === value}
              onClick={() => {
                setBeat(-1);
                setBeats(value);
              }}
            >
              {value}/4
            </button>
          ))}
        </div>
        <div className="beat-dots">
          {Array.from({ length: beats }, (_, index) => index).map(index => (
            <i key={index} className={beat === index ? 'active' : ''} />
          ))}
        </div>
        <button
          className="button primary"
          onClick={() => {
            setBeat(-1);
            setRunning(value => !value);
          }}
        >
          {running ? <Square size={15} /> : <Play size={15} />}
          {running ? '停止节拍器' : '开始节拍器'}
        </button>
      </div>
      <div className="tap-area">
        <div>
          <h3>你的节拍有多稳？</h3>
          <p className="muted">连续拍击至少五次，估算拍速与均匀程度。</p>
        </div>
        <button className="button outline" onClick={tap}>
          跟着拍 <span className="tap-count">{taps.length}</span>
        </button>
      </div>
      {result && (
        <div className="tap-result" role="status">
          <span>
            你的拍速 <strong>{result.bpm} BPM</strong>
          </span>
          <span>
            均匀程度 <strong>{result.consistency}%</strong>
          </span>
          <button
            className="icon-button"
            aria-label="重新拍击"
            onClick={() => {
              setTaps([]);
              setResult(null);
              saved.current = false;
            }}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export function TheoryPlayer({ type }: { type: 'scale' | 'chord' | 'sing' | 'score' }) {
  const { notify } = useLearningActions();
  const [chord, setChord] = useState('C');
  const [octave, setOctave] = useState(4);
  const notes = [...cMajor, 'C5'];
  const play = (sequence: string[], together = false) =>
    playSequence(sequence, together).catch(() => notify('播放失败，请检查声音权限后重试。'));
  return (
    <div className="theory-player">
      {(type === 'score' || type === 'scale') && <ScorePreview />}
      {type === 'chord' ? (
        <>
          <div className="segmented">
            {['C', 'Cm', 'F', 'G', 'Am'].map(name => (
              <button key={name} onClick={() => setChord(name)} className={chord === name ? 'selected' : ''}>
                {name}
              </button>
            ))}
          </div>
          <div className="chord-notes">
            {theoryChord(chord).map(note => (
              <span key={note}>{note.replace('4', '')}</span>
            ))}
          </div>
          <button className="button primary small" onClick={() => play(theoryChord(chord), true)}>
            <Volume2 size={16} />
            播放 {chord} 和弦
          </button>
        </>
      ) : (
        <>
          {type === 'sing' && (
            <div className="sing-intro">
              <Music2 size={24} />
              <p>先听参考音，再轻轻跟唱。选择适合自己的八度。</p>
              <select aria-label="参考音八度" value={octave} onChange={event => setOctave(Number(event.target.value))}>
                <option value={3}>低八度 C3</option>
                <option value={4}>中音区 C4</option>
              </select>
            </div>
          )}
          <div className="solfege">
            {notes.map((note, index) => (
              <button
                key={index}
                onClick={() => play([type === 'sing' ? `${note[0]}${index === 7 ? octave + 1 : octave}` : note])}
              >
                <span>{noteNames[note[0]]}</span>
                <small>{note.replace(/\d/, '')}</small>
              </button>
            ))}
          </div>
          <button
            className="button primary small"
            onClick={() =>
              play(type === 'sing' ? notes.map((note, i) => `${note[0]}${i === 7 ? octave + 1 : octave}`) : notes)
            }
          >
            <Play size={15} />
            播放上行音阶
          </button>
          {type === 'sing' && <p className="muted fineprint">本练习提供参考音，不录音、不自动评分。</p>}
        </>
      )}
    </div>
  );
}
