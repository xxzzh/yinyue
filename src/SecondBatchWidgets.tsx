import { useEffect, useRef, useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { playNote, playSequence } from './audio';
import { stringNote } from './instrument-profiles';
import { useLearningActions, useStudyClock } from './learning';
import {
  kalimbaKeys,
  kalimbaTineInfo,
  recorderDiagram,
  recorderNotes,
  ukuleleBarres,
  ukuleleDefaultChords,
  ukuleleShapes,
  ukuleleStrings,
  ukuleleVoicing,
} from './second-batch-guides';

const prettyPitch = (note: string) => note.replace('#', '♯').replace(/(?<=[A-G])b/, '♭');

/**
 * Interactive 4-string Ukulele chord diagram (high-G gCEA tuning).
 * Renders exact fret positions, optional barre bars, fret offset for higher positions,
 * and supports clicking individual strings or strumming / arpeggiating the chord.
 */
export function UkuleleDiagramWidget({
  chords = ukuleleDefaultChords,
  compact = false,
}: {
  chords?: string[];
  compact?: boolean;
}) {
  const validChords = chords.filter(name => name in ukuleleShapes);
  const list = validChords.length ? validChords : ukuleleDefaultChords;
  const [selected, setSelected] = useState(list[0]);
  const chord = list.includes(selected) ? selected : list[0];
  const [status, setStatus] = useState('');
  const [started, setStarted] = useState(false);
  const { notify, exercise } = useLearningActions();
  useStudyClock(started);

  const shape = ukuleleShapes[chord];
  const voicing = ukuleleVoicing(chord);
  const maxFret = Math.max(...shape);
  const positiveFrets = shape.filter(fret => fret > 0);
  const minFret = positiveFrets.length ? Math.min(...positiveFrets) : 1;
  const baseFret = maxFret > 4 ? minFret : 1;
  const barre = ukuleleBarres[chord];

  function playChord(together: boolean) {
    if (!started) exercise();
    setStarted(true);
    setStatus(`${chord}（${shape.join('–')}）：${voicing.map(prettyPitch).join(' · ')}`);
    playSequence(voicing, together, 'guitar', together ? 0.04 : 0.3).catch(() =>
      notify('暂时无法播放和弦，请检查浏览器声音权限。'),
    );
  }

  function playString(index: number) {
    const note = stringNote(ukuleleStrings[index], shape[index]);
    if (!started) exercise();
    setStarted(true);
    setStatus(`第 ${4 - index} 弦 · ${shape[index] === 0 ? '空弦' : `第 ${shape[index]} 品`} · ${prettyPitch(note)}`);
    playNote(note, 'guitar').catch(() => notify('暂时无法发声，请检查浏览器声音权限。'));
  }

  return (
    <div className="sb-widget">
      <div className="jp-head">
        <div>
          <strong>{compact ? '尤克里里和弦图' : '尤克里里 · 高 G 和弦图（gCEA）'}</strong>
          <span>从左到右为第 4 弦到第 1 弦；点击圆点或弦线可单弦试听。</span>
        </div>
        <div className="jp-actions">
          <button className="text-button" onClick={() => playChord(false)}>
            <Play size={14} />
            逐弦听
          </button>
          <button className="button primary small" onClick={() => playChord(true)}>
            <Volume2 size={14} />
            扫弦试听
          </button>
        </div>
      </div>
      <div className="chord-options" role="group" aria-label="选择尤克里里和弦">
        {list.map(name => (
          <button key={name} className={name === chord ? 'selected' : ''} onClick={() => setSelected(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="uke-diagram-layout">
        <svg className="uke-chord-svg" viewBox="0 0 184 182" role="img" aria-label={`尤克里里 ${chord} 和弦图`}>
          {baseFret > 1 && (
            <text x="16" y="57" textAnchor="middle" className="uke-base-fret">
              {baseFret}品
            </text>
          )}
          {Array.from({ length: 5 }, (_, fret) => (
            <line
              key={fret}
              x1="40"
              y1={38 + fret * 28}
              x2="148"
              y2={38 + fret * 28}
              stroke="#8f9b8d"
              strokeWidth={fret === 0 && baseFret === 1 ? 4.5 : 1.1}
            />
          ))}
          {barre && (
            <rect
              x={40 + barre.from * 36 - 10}
              y={38 + (barre.fret - baseFret + 0.5) * 28 - 8}
              width={(barre.to - barre.from) * 36 + 20}
              height="16"
              rx="8"
              fill="#486253"
              opacity="0.48"
            />
          )}
          {shape.map((fret, index) => {
            const x = 40 + index * 36;
            const row = fret - baseFret + 0.5;
            return (
              <g
                key={index}
                className="uke-string-group"
                role="button"
                tabIndex={0}
                aria-label={`试听第 ${4 - index} 弦 ${fret === 0 ? '空弦' : `${fret} 品`} ${voicing[index]}`}
                onClick={() => playString(index)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    playString(index);
                  }
                }}
              >
                <line x1={x} y1="38" x2={x} y2="150" stroke="#8f9b8d" strokeWidth={1.6 - index * 0.15} />
                <rect x={x - 14} y="16" width="28" height="142" fill="transparent" />
                {fret > 0 ? (
                  <>
                    <circle cx={x} cy={38 + row * 28} r="10" fill="#486253" />
                    <text x={x} y={42 + row * 28} textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="600">
                      {fret}
                    </text>
                  </>
                ) : (
                  <text x={x} y="27" textAnchor="middle" fill="#486253" fontSize="15">
                    ○
                  </text>
                )}
                <text x={x} y="168" textAnchor="middle" className="uke-string-label">
                  {4 - index}弦·{prettyPitch(voicing[index])}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="uke-chord-notes">
          <strong>
            {chord} 和弦 · 品位 {shape.join('–')}
          </strong>
          <p className="muted">
            构成音（4 弦 → 1 弦）：{voicing.map(prettyPitch).join(' · ')}。
            {barre ? `第 ${barre.fret} 品小横按第 ${4 - barre.from}–${4 - barre.to} 弦。` : '指尖尽量靠近品丝左侧。'}
          </p>
          <p className="muted">点击图中的任一根弦可单独听该弦的音高。</p>
          {status && (
            <p className="tool-feedback" role="status">
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive 17-key C-major Kalimba board.
 * Mirrors the physical V-shaped alternating layout (central C4 longest), highlights lesson notes,
 * and lets learners click any tine to hear its reference pitch and see its offset from C4.
 */
export function KalimbaWidget({ highlight = [], compact = false }: { highlight?: string[]; compact?: boolean }) {
  const { notify, exercise } = useLearningActions();
  const [active, setActive] = useState('');
  const [status, setStatus] = useState('');
  const [started, setStarted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useStudyClock(started);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const tines = kalimbaKeys.map(kalimbaTineInfo);
  const highlighted = new Set(highlight.filter(note => kalimbaKeys.includes(note)));
  const lessonScale = [...highlighted].sort(
    (a, b) => Number(a.slice(-1)) * 12 + 'CDEFGAB'.indexOf(a[0]) - (Number(b.slice(-1)) * 12 + 'CDEFGAB'.indexOf(b[0])),
  );

  function pluck(note: string) {
    const info = kalimbaTineInfo(note);
    if (!started) exercise();
    setStarted(true);
    setActive(note);
    setStatus(`${note}（简谱 ${info.degree}${'·'.repeat(info.dots)}）· 位置：${info.position}`);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(''), 280);
    playNote(note, 'kalimba').catch(() => notify('暂时无法发声，请检查浏览器声音权限。'));
  }

  return (
    <div className="sb-widget">
      <div className="jp-head">
        <div>
          <strong>{compact ? '17 键卡林巴键位图' : '17 键 C 调卡林巴 · 互动键位图'}</strong>
          <span>
            {highlighted.size
              ? `高亮簧片为本课用到的 ${highlighted.size} 个音；左右交替上行，中央最长键是 C4。`
              : '中央最长簧片是 C4，向左右交替升高；点击任一片簧片试听参考音。'}
          </span>
        </div>
        {lessonScale.length > 1 && (
          <div className="jp-actions">
            <button
              className="button outline small"
              onClick={() => {
                if (!started) exercise();
                setStarted(true);
                setStatus(`本课音阶：${lessonScale.join(' → ')}`);
                playSequence(lessonScale, false, 'kalimba', 0.42).catch(() => notify('无法播放参考音，请重试。'));
              }}
            >
              <Play size={14} />
              按音高听本课各音
            </button>
          </div>
        )}
      </div>
      <div className="kalimba-board" role="group" aria-label="17 键 C 调卡林巴琴键">
        {tines.map(tine => (
          <button
            key={tine.note}
            type="button"
            className={`kalimba-tine${highlighted.has(tine.note) ? ' target' : ''}${active === tine.note ? ' pressed' : ''}${tine.offset === 0 ? ' center' : ''}`}
            style={{ height: `${Math.round(tine.length * 148)}px` }}
            aria-label={`拨动 ${tine.note}，${tine.position}`}
            onClick={() => pluck(tine.note)}
          >
            <span className="kalimba-dots" aria-hidden="true">
              {'•'.repeat(tine.dots)}
            </span>
            <strong>{tine.degree}</strong>
            <small>{tine.note}</small>
          </button>
        ))}
      </div>
      <div className="tool-foot">
        <span role="status">{status || '点击任意簧片听参考音，对照实物上的左/右偏离位置。'}</span>
        {started && (
          <button className="text-button" onClick={() => setStarted(false)}>
            结束试弹
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Interactive Baroque (English) soprano C recorder fingering chart.
 * Shows thumb hole (0, including half-hole ½) and 7 front holes as clear SVG circles,
 * with wind reference playback for every note.
 */
export function RecorderFingeringWidget({ notes, compact = false }: { notes?: string[]; compact?: boolean }) {
  const { notify, exercise } = useLearningActions();
  const lessonNotes = (notes ?? []).filter(note => recorderNotes.includes(note));
  const [showAll, setShowAll] = useState(lessonNotes.length === 0);
  const available = showAll || !lessonNotes.length ? recorderNotes : lessonNotes;
  const [selected, setSelected] = useState(available[0] ?? 'G5');
  const currentNote = available.includes(selected) ? selected : available[0];
  const [started, setStarted] = useState(false);
  useStudyClock(started);

  const diagram = recorderDiagram(currentNote);

  function choose(note: string) {
    setSelected(note);
    if (!started) exercise();
    setStarted(true);
    playNote(note, 'wind').catch(() => notify('暂时无法发声，请检查浏览器声音权限。'));
  }

  const holeY = [46, 72, 98, 134, 160, 186, 212];

  return (
    <div className="sb-widget">
      <div className="jp-head">
        <div>
          <strong>{compact ? '英式高音竖笛指孔图' : '英式（巴洛克式）C 调高音竖笛 · 指法图'}</strong>
          <span>● 按严　◐ 背孔留窄缝（半孔高音）　○ 放开。点音名可听参考音。</span>
        </div>
        <div className="jp-actions">
          {lessonNotes.length > 0 && lessonNotes.length < recorderNotes.length && (
            <button className="text-button" onClick={() => setShowAll(value => !value)}>
              {showAll ? '只看本课用音' : '全部 14 音'}
            </button>
          )}
          <button className="button primary small" onClick={() => choose(currentNote)}>
            <Volume2 size={14} />听 {prettyPitch(currentNote)}
          </button>
        </div>
      </div>
      <div className="recorder-layout">
        <svg
          className="recorder-svg"
          viewBox="0 0 132 246"
          role="img"
          aria-label={`英式高音竖笛 ${currentNote} 指法 ${diagram.code}`}
        >
          <rect x="52" y="10" width="32" height="224" rx="14" className="recorder-body" />
          <line x1="52" y1="30" x2="84" y2="30" stroke="#c8d1bf" strokeWidth="1.5" />
          <line x1="52" y1="116" x2="84" y2="116" stroke="#c8d1bf" strokeWidth="1.5" />
          <text x="16" y="34" className="recorder-hand">
            背孔
          </text>
          <g aria-label={`背孔：${diagram.thumb === 'half' ? '半孔' : diagram.thumb === 'closed' ? '按严' : '放开'}`}>
            <circle cx="24" cy="48" r="9" className={diagram.thumb === 'closed' ? 'hole closed' : 'hole open'} />
            {diagram.thumb === 'half' && <path d="M 24 39 A 9 9 0 0 0 24 57 Z" className="hole-half" />}
            <text x="24" y="70" textAnchor="middle" className="recorder-num">
              {diagram.thumb === 'half' ? '½' : '0'}
            </text>
          </g>
          <text x="108" y="74" className="recorder-hand">
            左手
          </text>
          <text x="108" y="176" className="recorder-hand">
            右手
          </text>
          {diagram.holes.map((closed, index) => (
            <g key={index}>
              <circle
                cx="68"
                cy={holeY[index]}
                r={index >= 5 ? 7.5 : 8.5}
                className={closed ? 'hole closed' : 'hole open'}
              />
              <text x="94" y={holeY[index] + 4} className="recorder-num">
                {index + 1}
              </text>
            </g>
          ))}
        </svg>
        <div className="recorder-panel">
          <div className="recorder-note-pills" role="group" aria-label="选择竖笛音高">
            {available.map(note => (
              <button
                key={note}
                type="button"
                className={note === currentNote ? 'selected' : ''}
                onClick={() => choose(note)}
              >
                {prettyPitch(note)}
              </button>
            ))}
          </div>
          <div className="recorder-readout" role="status">
            <strong>
              {prettyPitch(currentNote)} · 指法 {diagram.code}
            </strong>
            <p className="muted">
              {diagram.highRegister
                ? '高音区：左手拇指留出约三分之一窄缝（½），配合轻而集中的气息。'
                : diagram.thumb === 'open'
                  ? '背孔完全放开，其余按孔用指腹盖严，避免漏气。'
                  : '左手拇指盖严背孔 0，按黑点位置用指腹轻压封严。'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
