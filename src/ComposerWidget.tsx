import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, Keyboard, Play, Repeat, RotateCcw, Save, Square, Trash2 } from 'lucide-react';
import { playEvents } from './audio';
import type { Voice } from './audio';
import { buildComposerScore, composerTemplates as templates } from './composer-model';
import type { BassChord, ComposerDraft, ComposerNote } from './composer-model';
import { barBeats, jianpuEvents, jianpuToMusicXml, measureBeats, measures, mergeParts, parseJianpu } from './jianpu';
import { JianpuLine } from './LessonWidgets';
import { StaffSvg } from './StaffSvg';
import { useLearningActions, useStudyClock } from './learning';

const STORAGE_KEY = 'yinxu.composer.draft.v1';

const chordChoices: { id: BassChord; label: string }[] = [
  { id: '', label: '无' },
  { id: '1,', label: 'I (1)' },
  { id: '6,,', label: 'vi (6)' },
  { id: '4,', label: 'IV (4)' },
  { id: '5,,', label: 'V (5)' },
  { id: '2,', label: 'ii (2)' },
  { id: '3,', label: 'iii (3)' },
];

const durationChoices: { beats: ComposerNote['beats']; label: string; hint: string }[] = [
  { beats: 0.5, label: '半拍', hint: '八分' },
  { beats: 1, label: '一拍', hint: '四分' },
  { beats: 1.5, label: '一拍半', hint: '附点四分' },
  { beats: 2, label: '两拍', hint: '二分' },
  { beats: 4, label: '四拍', hint: '全音符' },
];

function loadDraft(): ComposerDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return templates[0].draft;
    const parsed = JSON.parse(raw) as Partial<ComposerDraft>;
    if (
      typeof parsed.title === 'string' &&
      ['C', 'G', 'F', 'D'].includes(String(parsed.key)) &&
      [2, 3, 4].includes(Number(parsed.meter)) &&
      Array.isArray(parsed.notes)
    ) {
      return {
        title: parsed.title,
        key: parsed.key as ComposerDraft['key'],
        meter: parsed.meter as ComposerDraft['meter'],
        tempo: typeof parsed.tempo === 'number' ? Math.min(160, Math.max(48, parsed.tempo)) : 84,
        instrument:
          parsed.instrument === 'guitar' || parsed.instrument === 'wind' || parsed.instrument === 'kalimba'
            ? parsed.instrument
            : 'piano',
        notes: parsed.notes,
        bass: Array.isArray(parsed.bass) ? parsed.bass : [],
      };
    }
  } catch {
    // ignore invalid local draft
  }
  return templates[0].draft;
}

const formatPill = (note: ComposerNote) => {
  if (note.degree === '0') return `0(${note.beats})`;
  const acc = note.accidental === '#' ? '♯' : note.accidental === 'b' ? '♭' : '';
  const oct = note.octave > 0 ? '·' : note.octave < 0 ? '̣' : '';
  return `${acc}${note.degree}${oct}`;
};

export function ComposerWidget() {
  const { notify, exercise } = useLearningActions();
  const [draft, setDraft] = useState<ComposerDraft>(loadDraft);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [octave, setOctave] = useState<-1 | 0 | 1>(0);
  const [accidental, setAccidental] = useState<'' | '#' | 'b'>('');
  const [beats, setBeats] = useState<ComposerNote['beats']>(1);
  const [showStaff, setShowStaff] = useState(true);
  const [click, setClick] = useState(false);
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const stopRef = useRef<(() => void) | null>(null);
  const runRef = useRef(0);
  useStudyClock(playing);

  const safeSelected = selectedIndex !== null && selectedIndex < draft.notes.length ? selectedIndex : null;

  useEffect(
    () => () => {
      runRef.current++;
      stopRef.current?.();
    },
    [],
  );

  const halt = useCallback(() => {
    runRef.current++;
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
    setStep(-1);
  }, []);

  const built = useMemo(() => buildComposerScore(draft), [draft]);
  const parsed = useMemo(() => parseJianpu(built.score), [built.score]);
  const parsedLeft = useMemo(() => (built.left ? parseJianpu(built.left) : undefined), [built.left]);
  const events = useMemo(
    () => (parsedLeft ? mergeParts(jianpuEvents(parsed), jianpuEvents(parsedLeft)) : jianpuEvents(parsed)),
    [parsed, parsedLeft],
  );

  const activeRight = (() => {
    if (!playing || step < 0) return -1;
    for (let i = step; i >= 0; i--) if (!parsedLeft || events[i]?.part === 'right') return events[i]?.token ?? -1;
    return -1;
  })();
  const activeLeft = (() => {
    if (!playing || step < 0 || !parsedLeft) return -1;
    for (let i = step; i >= 0; i--) if (events[i]?.part === 'left') return events[i]?.token ?? -1;
    return -1;
  })();

  const applyNote = useCallback(
    (degree: string) => {
      halt();
      const usableBeats = beats > draft.meter ? (draft.meter === 2 ? 2 : 1) : beats;
      const entry: ComposerNote = {
        degree,
        accidental: degree === '0' ? '' : accidental,
        octave: degree === '0' ? 0 : octave,
        beats: usableBeats,
      };
      if (safeSelected !== null) {
        setDraft(previous => ({
          ...previous,
          notes: previous.notes.map((item, i) => (i === safeSelected ? entry : item)),
        }));
      } else {
        setDraft(previous => ({ ...previous, notes: [...previous.notes, entry] }));
      }
      setAccidental('');
    },
    [halt, beats, draft.meter, accidental, octave, safeSelected],
  );

  const removeNote = useCallback(() => {
    halt();
    if (safeSelected !== null) {
      setDraft(prev => ({ ...prev, notes: prev.notes.filter((_, i) => i !== safeSelected) }));
      setSelectedIndex(prev => (prev !== null && prev > 0 ? prev - 1 : null));
    } else {
      setDraft(prev => ({ ...prev, notes: prev.notes.slice(0, -1) }));
    }
  }, [halt, safeSelected]);

  const togglePlay = useCallback(() => {
    if (playing) return halt();
    if (!draft.notes.length) {
      notify('先点几个音符写下旋律，再点击播放。');
      return;
    }
    const current = ++runRef.current;
    setPlaying(true);
    exercise();
    playEvents(events, draft.tempo, {
      instrument: draft.instrument,
      click,
      loop,
      onStep: index => {
        if (runRef.current !== current) return;
        if (index < 0) {
          setPlaying(false);
          setStep(-1);
        } else setStep(index);
      },
    })
      .then(dispose => {
        if (runRef.current === current) stopRef.current = dispose;
        else dispose();
      })
      .catch(() => {
        if (runRef.current !== current) return;
        setPlaying(false);
        notify('播放失败，请检查浏览器的声音权限。');
      });
  }, [playing, halt, draft.notes.length, draft.tempo, draft.instrument, events, click, loop, notify, exercise]);

  // Direct keyboard entry: 1-7/0 to input notes, Backspace to delete, Left/Right to move selection, Space to play.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (/^[0-7]$/.test(event.key)) {
        event.preventDefault();
        applyNote(event.key);
      } else if (event.key === 'Backspace') {
        if (!draft.notes.length) return;
        event.preventDefault();
        removeNote();
      } else if (event.key === ' ') {
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'ArrowLeft' && draft.notes.length) {
        event.preventDefault();
        setSelectedIndex(prev => (prev === null ? draft.notes.length - 1 : Math.max(0, prev - 1)));
      } else if (event.key === 'ArrowRight' && draft.notes.length) {
        event.preventDefault();
        setSelectedIndex(prev => (prev === null || prev >= draft.notes.length - 1 ? null : prev + 1));
      } else if (event.key === 'Escape' && safeSelected !== null) {
        setSelectedIndex(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [applyNote, removeNote, togglePlay, draft.notes.length, safeSelected]);

  function selectNoteAt(index: number) {
    if (index < 0 || index >= draft.notes.length) return;
    setSelectedIndex(index);
    const target = draft.notes[index];
    setBeats(target.beats);
    setOctave(target.octave);
    setAccidental(target.accidental);
  }

  function updateSelected(patch: Partial<ComposerNote>) {
    if (safeSelected === null) return;
    halt();
    setDraft(prev => ({
      ...prev,
      notes: prev.notes.map((item, i) => (i === safeSelected ? { ...item, ...patch } : item)),
    }));
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
      notify('乐谱草稿已保存到当前浏览器。');
    } catch {
      notify('浏览器未允许保存草稿，可直接导出 MusicXML 文件备份。');
    }
  }

  function exportXml() {
    try {
      const ok = measures(parsed).every(m => Math.abs(measureBeats(m) - barBeats(parsed)) < 1e-4);
      if (!ok) throw new Error('unaligned');
      const xml = jianpuToMusicXml(parsed, draft.title || '音序习作', { left: parsedLeft });
      const blob = new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${(draft.title || '我的旋律').replace(/[\\/:*?"<>|]/g, '_')}.musicxml`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('已导出 MusicXML 乐谱文件，可用 MuseScore 等打谱软件打开或打印。');
    } catch {
      notify('当前小节尚未对齐，请补齐或删去多余音符后再导出。');
    }
  }

  return (
    <div className="composer-widget">
      <div className="tool-heading">
        <div>
          <span className="eyebrow">WRITE YOUR FIRST MELODY</span>
          <h2>简谱写谱台：点选或敲数字键，0 延迟双谱同步</h2>
        </div>
        <div className="jp-actions">
          {templates.map(tpl => (
            <button
              key={tpl.id}
              className="text-button"
              onClick={() => {
                halt();
                setSelectedIndex(null);
                setDraft(tpl.draft);
              }}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <p className="beginner-tip-bar">
        <strong>新手上手秘诀：</strong>
        先点右上角任意模板试听，再点击五线谱或下方音符条里的任意音符，直接按数字键 1–7 就能改成你自己的旋律！
      </p>

      <div className="composer-settings">
        <label>
          曲名
          <input
            type="text"
            aria-label="乐谱标题"
            maxLength={32}
            value={draft.title}
            onChange={event => setDraft(prev => ({ ...prev, title: event.target.value }))}
          />
        </label>
        <label>
          调号
          <select
            aria-label="调号"
            value={draft.key}
            onChange={event => {
              halt();
              setDraft(prev => ({ ...prev, key: event.target.value as ComposerDraft['key'] }));
            }}
          >
            <option value="C">1=C（C 大调）</option>
            <option value="G">1=G（G 大调）</option>
            <option value="F">1=F（F 大调）</option>
            <option value="D">1=D（D 大调）</option>
          </select>
        </label>
        <label>
          拍号
          <select
            aria-label="拍号"
            value={draft.meter}
            onChange={event => {
              halt();
              setDraft(prev => ({ ...prev, meter: Number(event.target.value) as ComposerDraft['meter'] }));
            }}
          >
            <option value={4}>4/4 拍</option>
            <option value={3}>3/4 拍</option>
            <option value={2}>2/4 拍</option>
          </select>
        </label>
        <label>
          音色
          <select
            aria-label="播放音色"
            value={draft.instrument}
            onChange={event => {
              halt();
              setDraft(prev => ({ ...prev, instrument: event.target.value as Voice }));
            }}
          >
            <option value="piano">温润钢琴</option>
            <option value="guitar">明亮拨弦</option>
            <option value="kalimba">清脆卡林巴</option>
            <option value="wind">柔和吹管</option>
          </select>
        </label>
        <label>
          速度 {draft.tempo} BPM
          <input
            aria-label="播放速度"
            type="range"
            min="52"
            max="144"
            value={draft.tempo}
            onChange={event => {
              halt();
              setDraft(prev => ({ ...prev, tempo: Number(event.target.value) }));
            }}
          />
        </label>
      </div>

      <div className="composer-controls">
        <div className="segmented" role="group" aria-label="选择时值">
          {durationChoices
            .filter(item => item.beats <= draft.meter)
            .map(item => (
              <button
                key={item.beats}
                className={beats === item.beats ? 'selected' : ''}
                onClick={() => {
                  setBeats(item.beats);
                  if (safeSelected !== null) updateSelected({ beats: item.beats });
                }}
                title={item.hint}
              >
                {item.label}
              </button>
            ))}
        </div>
        <div className="segmented" role="group" aria-label="选择音区">
          {(
            [
              [-1, '低音'],
              [0, '中音'],
              [1, '高音'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              className={octave === value ? 'selected' : ''}
              onClick={() => {
                setOctave(value);
                if (safeSelected !== null) updateSelected({ octave: value });
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="选择临时升降号">
          {(
            [
              ['', '自然'],
              ['#', '♯'],
              ['b', '♭'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              className={accidental === value ? 'selected' : ''}
              onClick={() => {
                setAccidental(value);
                if (safeSelected !== null) updateSelected({ accidental: value });
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="dictation-palette composer-pad" role="group" aria-label="点击添加或替换音符">
        {[
          ['1', 'do'],
          ['2', 're'],
          ['3', 'mi'],
          ['4', 'fa'],
          ['5', 'sol'],
          ['6', 'la'],
          ['7', 'si'],
          ['0', '休止'],
        ].map(([degree, name]) => (
          <button key={degree} onClick={() => applyNote(degree)}>
            <span className="dictation-cell">
              {degree === '0' ? '0' : `${accidental === '#' ? '♯' : accidental === 'b' ? '♭' : ''}${degree}`}
            </span>
            <small>{name}</small>
          </button>
        ))}
      </div>

      {draft.notes.length > 0 && (
        <div className="composer-strip" role="group" aria-label="点选音符定点修改">
          <span className="composer-strip-label">
            {safeSelected !== null ? `正在修改第 ${safeSelected + 1} 音（点音符按钮替换）：` : '点任意音符定点修改：'}
          </span>
          {draft.notes.map((note, idx) => (
            <button
              key={idx}
              type="button"
              className={`composer-chip${safeSelected === idx ? ' selected' : ''}`}
              onClick={() => (safeSelected === idx ? setSelectedIndex(null) : selectNoteAt(idx))}
            >
              {formatPill(note)}
            </button>
          ))}
          {safeSelected !== null && (
            <button type="button" className="text-button" onClick={() => setSelectedIndex(null)}>
              回到末尾追加
            </button>
          )}
        </div>
      )}

      <div className="composer-toolbar">
        <div className="jp-actions">
          <button className="text-button" disabled={!draft.notes.length} onClick={removeNote}>
            <RotateCcw size={14} />
            {safeSelected !== null ? '删除选中音' : '退一音'}
          </button>
          <button
            className="text-button"
            disabled={!draft.notes.length}
            onClick={() => {
              halt();
              setSelectedIndex(null);
              setDraft(prev => ({ ...prev, notes: [], bass: [] }));
            }}
          >
            <Trash2 size={14} />
            清空
          </button>
          <button className={`text-button${click ? ' selected' : ''}`} onClick={() => setClick(v => !v)}>
            节拍器
          </button>
          <button className={`text-button${loop ? ' selected' : ''}`} onClick={() => setLoop(v => !v)}>
            <Repeat size={14} />
            循环
          </button>
          <button className={`text-button${showStaff ? ' selected' : ''}`} onClick={() => setShowStaff(v => !v)}>
            <Eye size={14} />
            {showStaff ? '隐藏五线谱' : '显示五线谱'}
          </button>
        </div>
        <div className="jp-actions">
          <button className="button outline small" onClick={saveDraft}>
            <Save size={14} />
            保存草稿
          </button>
          <button className="button outline small" onClick={exportXml} disabled={!draft.notes.length}>
            <Download size={14} />
            导出 MusicXML
          </button>
          <button className="button primary small" onClick={togglePlay}>
            {playing ? <Square size={14} /> : <Play size={14} />}
            {playing ? '停止' : '试听作品'}
          </button>
        </div>
      </div>

      <div className="composer-bass-row" role="group" aria-label="每小节简易低音和弦伴奏">
        <span>每小节低音伴奏：</span>
        {Array.from({ length: built.barCount }, (_, bar) => (
          <label key={bar} className="composer-bass-cell">
            第 {bar + 1} 小节
            <select
              aria-label={`第 ${bar + 1} 小节低音伴奏`}
              value={draft.bass[bar] ?? ''}
              onChange={event => {
                halt();
                const value = event.target.value as BassChord;
                setDraft(prev => {
                  const next = Array.from(
                    { length: Math.max(prev.bass.length, bar + 1) },
                    (_, i) => prev.bass[i] ?? '',
                  );
                  next[bar] = value;
                  return { ...prev, bass: next };
                });
              }}
            >
              {chordChoices.map(choice => (
                <option key={choice.label} value={choice.id}>
                  {choice.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="jianpu-card">
        <div className="jp-head">
          <div>
            <strong>{draft.title || '未命名旋律'}</strong>
            <span>
              1={draft.key} · {draft.meter}/4 · 共 {built.barCount} 小节（{draft.notes.length} 个音符）
            </span>
          </div>
          <span className="composer-kbd-hint">
            <Keyboard size={13} />
            键盘 1–7 / 0 录入 · ←→ 选音 · Space 播停
          </span>
        </div>
        {parsedLeft ? (
          <div className="jp-hands">
            <span className="jp-hand-label">旋律</span>
            <JianpuLine score={parsed} active={activeRight} />
            <span className="jp-hand-label">低音</span>
            <JianpuLine score={parsedLeft} active={activeLeft} />
          </div>
        ) : (
          <JianpuLine score={parsed} active={activeRight} />
        )}
        {showStaff && (
          <div className="score-preview">
            <StaffSvg
              score={parsed}
              left={parsedLeft}
              activeRight={activeRight}
              activeLeft={activeLeft}
              selectedOrdinal={safeSelected ?? undefined}
              instrument={draft.instrument}
              label={`${draft.title || '习作'}五线谱`}
              onSelectNote={ordinal => {
                if (ordinal < draft.notes.length) selectNoteAt(ordinal);
              }}
            />
          </div>
        )}
      </div>
      <p className="muted fineprint">
        点击五线谱上任意一颗音符即可试听并选中修改。导出的 .musicxml 文件可在 MuseScore 等打谱软件中继续编辑和打印。
      </p>
    </div>
  );
}
