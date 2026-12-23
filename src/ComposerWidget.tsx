import { useEffect, useRef, useState } from 'react';
import { Download, Eye, Play, Repeat, RotateCcw, Save, Square, Trash2 } from 'lucide-react';
import { playEvents } from './audio';
import type { Voice } from './audio';
import { buildComposerScore, composerTemplates as templates } from './composer-model';
import type { BassChord, ComposerDraft, ComposerNote } from './composer-model';
import { barBeats, jianpuEvents, jianpuToMusicXml, measureBeats, measures, mergeParts, parseJianpu } from './jianpu';
import { JianpuLine } from './LessonWidgets';
import { ScorePreview } from './Tools';
import { useLearning, useStudyClock } from './learning';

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
        instrument: parsed.instrument === 'guitar' || parsed.instrument === 'wind' ? parsed.instrument : 'piano',
        notes: parsed.notes,
        bass: Array.isArray(parsed.bass) ? parsed.bass : [],
      };
    }
  } catch {
    // ignore invalid local draft
  }
  return templates[0].draft;
}

export function ComposerWidget() {
  const { notify, exercise } = useLearning();
  const [draft, setDraft] = useState<ComposerDraft>(loadDraft);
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

  useEffect(
    () => () => {
      runRef.current++;
      stopRef.current?.();
    },
    [],
  );

  function halt() {
    runRef.current++;
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
    setStep(-1);
  }

  const built = buildComposerScore(draft);
  const parsed = parseJianpu(built.score);
  const parsedLeft = built.left ? parseJianpu(built.left) : undefined;
  const events = parsedLeft ? mergeParts(jianpuEvents(parsed), jianpuEvents(parsedLeft)) : jianpuEvents(parsed);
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

  const xml = (() => {
    try {
      const ok = measures(parsed).every(m => Math.abs(measureBeats(m) - barBeats(parsed)) < 1e-4);
      if (!ok) return '';
      return jianpuToMusicXml(parsed, draft.title || '音序习作', { left: parsedLeft });
    } catch {
      return '';
    }
  })();

  function addNote(degree: string) {
    halt();
    const usableBeats = beats > draft.meter ? (draft.meter === 2 ? 2 : 1) : beats;
    setDraft(previous => ({
      ...previous,
      notes: [
        ...previous.notes,
        {
          degree,
          accidental: degree === '0' ? '' : accidental,
          octave: degree === '0' ? 0 : octave,
          beats: usableBeats,
        },
      ],
    }));
    setAccidental('');
  }

  function play() {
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
    if (!xml) {
      notify('当前小节尚未对齐，请补齐或删去多余音符后再导出。');
      return;
    }
    const blob = new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(draft.title || '我的旋律').replace(/[\\/:*?"<>|]/g, '_')}.musicxml`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('已导出 MusicXML 乐谱文件，可用 MuseScore 等打谱软件打开或打印。');
  }

  return (
    <div className="composer-widget">
      <div className="tool-heading">
        <div>
          <span className="eyebrow">WRITE YOUR FIRST MELODY</span>
          <h2>简谱写谱台：点选音符，即刻生成五线谱并播放</h2>
        </div>
        <div className="jp-actions">
          {templates.map(tpl => (
            <button
              key={tpl.id}
              className="text-button"
              onClick={() => {
                halt();
                setDraft(tpl.draft);
              }}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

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
            <option value="piano">钢琴参考音</option>
            <option value="guitar">拨弦参考音</option>
            <option value="wind">吹管参考音</option>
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
                onClick={() => setBeats(item.beats)}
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
            <button key={label} className={octave === value ? 'selected' : ''} onClick={() => setOctave(value)}>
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
            <button key={label} className={accidental === value ? 'selected' : ''} onClick={() => setAccidental(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="dictation-palette composer-pad" role="group" aria-label="点击添加音符">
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
          <button key={degree} onClick={() => addNote(degree)}>
            <span className="dictation-cell">
              {degree === '0' ? '0' : `${accidental === '#' ? '♯' : accidental === 'b' ? '♭' : ''}${degree}`}
            </span>
            <small>{name}</small>
          </button>
        ))}
      </div>

      <div className="composer-toolbar">
        <div className="jp-actions">
          <button
            className="text-button"
            disabled={!draft.notes.length}
            onClick={() => {
              halt();
              setDraft(prev => ({ ...prev, notes: prev.notes.slice(0, -1) }));
            }}
          >
            <RotateCcw size={14} />
            退一音
          </button>
          <button
            className="text-button"
            disabled={!draft.notes.length}
            onClick={() => {
              halt();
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
          <button className="button primary small" onClick={play}>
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
        {showStaff && xml && (
          <ScorePreview
            key={xml}
            xml={xml}
            label={`${draft.title || '习作'}五线谱`}
            fallback="五线谱预览暂不可用，可先对照简谱试听或导出 MusicXML。"
          />
        )}
      </div>
      <p className="muted fineprint">
        小节会自动按拍号对齐（未满的最后一小节自动用休止补齐）。导出的 .musicxml 文件可在 MuseScore、Dorico、Sibelius
        等打谱软件中继续编辑和打印。
      </p>
    </div>
  );
}
