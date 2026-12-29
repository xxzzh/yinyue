import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Check, Play, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { playEvents, playNote } from './audio';
import { parseSequence } from './jianpu';

const scaleKeys = [
  { degree: '1', solfege: 'do', note: 'C4' },
  { degree: '2', solfege: 're', note: 'D4' },
  { degree: '3', solfege: 'mi', note: 'E4' },
  { degree: '4', solfege: 'fa', note: 'F4' },
  { degree: '5', solfege: 'sol', note: 'G4' },
  { degree: '6', solfege: 'la', note: 'A4' },
  { degree: '7', solfege: 'si', note: 'B4' },
] as const;

const twinkleTarget = ['1', '1', '5', '5', '6', '6', '5'] as const;
const twinkleDemoSeq = 'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2';
const celebrationSeq = 'C4:0.35 E4:0.35 G4:0.35 C5:1.2';

/** Interactive 10-second first-time experience: play "Twinkle Twinkle" right on the homepage. */
export function StarterPlayCard({ go }: { go: (path: string) => void }) {
  const [step, setStep] = useState(0);
  const [activeDegree, setActiveDegree] = useState<string | null>(null);
  const [demoing, setDemoing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const flashRef = useRef<number | null>(null);

  const completed = step >= twinkleTarget.length;
  const expectedDegree = completed ? null : twinkleTarget[step];

  useEffect(
    () => () => {
      stopRef.current?.();
      if (flashRef.current) window.clearTimeout(flashRef.current);
    },
    [],
  );

  const pressDegree = useCallback((degree: string) => {
    const found = scaleKeys.find(k => k.degree === degree);
    if (!found) return;
    void playNote(found.note, 'piano');
    setActiveDegree(degree);
    if (flashRef.current) window.clearTimeout(flashRef.current);
    flashRef.current = window.setTimeout(() => setActiveDegree(null), 180);

    setStep(prev => {
      if (prev >= twinkleTarget.length) return prev;
      if (twinkleTarget[prev] === degree) {
        const next = prev + 1;
        if (next === twinkleTarget.length) {
          window.setTimeout(() => {
            void playEvents(parseSequence(celebrationSeq), 132, { instrument: 'piano' });
          }, 380);
        }
        return next;
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    if (dismissed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^[1-7]$/.test(event.key)) {
        pressDegree(event.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dismissed, pressDegree]);

  function playDemo() {
    stopRef.current?.();
    stopRef.current = null;
    if (demoing) {
      setDemoing(false);
      return;
    }
    setDemoing(true);
    playEvents(parseSequence(twinkleDemoSeq), 108, {
      instrument: 'piano',
      onStep: index => {
        if (index < 0) {
          setDemoing(false);
          stopRef.current = null;
        }
      },
    })
      .then(stop => {
        stopRef.current = stop;
      })
      .catch(() => setDemoing(false));
  }

  if (dismissed) return null;

  return (
    <section className="starter-play-card" aria-label="10 秒新手弹奏体验">
      <div className="starter-play-top">
        <div>
          <span className="eyebrow">
            <Sparkles size={12} /> NEW HERE · 10 SECONDS TO YOUR FIRST MELODY
          </span>
          <h2>零基础 10 秒上手：照着亮灯按钮，弹出《小星星》第一句</h2>
          <p>不需要懂任何乐理。直接用鼠标点下方亮灯的琴键（或直接敲电脑数字键 1–7），马上听见自己的旋律。</p>
        </div>
        <div className="starter-play-controls">
          <button type="button" className="button small" onClick={playDemo}>
            <Volume2 size={14} />
            {demoing ? '停止示范' : '先听一遍'}
          </button>
          {step > 0 && (
            <button type="button" className="button outline small" onClick={() => setStep(0)}>
              <RotateCcw size={13} />
              重弹
            </button>
          )}
          <button type="button" className="text-button" onClick={() => setDismissed(true)}>
            稍后再试
          </button>
        </div>
      </div>

      <div className="starter-melody-track" aria-label="小星星目标音符进度">
        {twinkleTarget.map((deg, index) => {
          const isDone = index < step;
          const isNext = index === step;
          return (
            <span key={`${deg}-${index}`} className={`starter-target-note ${isDone ? 'done' : isNext ? 'next' : ''}`}>
              {isDone ? <Check size={12} /> : deg}
              <small>{scaleKeys.find(k => k.degree === deg)?.solfege}</small>
            </span>
          );
        })}
        <span className="starter-track-status">
          {completed ? '已完成第一句！' : `第 ${step + 1} / ${twinkleTarget.length} 个音 · 请按「${expectedDegree}」`}
        </span>
      </div>

      <div className="starter-keys" role="group" aria-label="七声音阶快捷琴键">
        {scaleKeys.map(item => {
          const isTarget = expectedDegree === item.degree;
          const isPressed = activeDegree === item.degree;
          return (
            <button
              key={item.degree}
              type="button"
              className={`starter-key ${isTarget ? 'target' : ''} ${isPressed ? 'pressed' : ''}`}
              onClick={() => pressDegree(item.degree)}
            >
              <strong>{item.degree}</strong>
              <span>{item.solfege}</span>
            </button>
          );
        })}
      </div>

      {completed ? (
        <div className="starter-success" role="status">
          <div>
            <strong>太棒了！你刚刚亲手弹出了《小星星》第一句。</strong>
            <p>音乐入门就这么直接。接下来挑一条最顺手的路继续：</p>
          </div>
          <div className="starter-success-actions">
            <button type="button" className="button dark" onClick={() => go('/choose')}>
              <Play size={14} fill="currentColor" />
              30 秒测测适合什么乐器
              <ArrowRight size={15} />
            </button>
            <button type="button" className="button outline" onClick={() => go('/lesson/rh0-01')}>
              直接开始 L0 第一课
            </button>
            <button type="button" className="text-button" onClick={() => go('/practice/compose')}>
              去写谱台改这段旋律
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      ) : (
        <div className="starter-quick-links">
          <button type="button" className="text-button" onClick={() => go('/choose')}>
            不知道学什么乐器？30 秒智能选琴
            <ArrowRight size={13} />
          </button>
          <button type="button" className="text-button" onClick={() => go('/glossary')}>
            <BookMarked size={13} />
            看不懂乐理词？打开大白话术语词典
          </button>
        </div>
      )}
    </section>
  );
}
