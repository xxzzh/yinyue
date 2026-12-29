import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Square, Volume2, X } from 'lucide-react';
import { playEvents } from './audio';
import { parseSequence } from './jianpu';
import { annotateGlossaryTerms } from './glossary';
import type { GlossarySegment, GlossaryTerm } from './glossary';
import { useLearningActions } from './learning';

/** Renders lesson prose where the first appearance of each music term is clickable for an in-place plain-Chinese card. */
export function GlossaryProse({
  intro,
  sections,
  takeaway,
  figure,
  onOpenGlossary,
}: {
  intro: string;
  sections: { title: string; body: string }[];
  takeaway: string;
  figure?: React.ReactNode;
  onOpenGlossary: (path: string) => void;
}) {
  const { notify } = useLearningActions();
  const [active, setActive] = useState<GlossaryTerm | null>(null);
  const [playingId, setPlayingId] = useState('');
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  // Share a single `seen` set across the lesson so each term highlights once (first mention only).
  const parsed = useMemo(() => {
    const seen = new Set<string>();
    return {
      intro: annotateGlossaryTerms(intro, seen),
      sections: sections.map(s => ({ title: s.title, segments: annotateGlossaryTerms(s.body, seen) })),
      takeaway: annotateGlossaryTerms(takeaway, seen),
      termCount: seen.size,
    };
  }, [intro, sections, takeaway]);

  function handlePlay(term: GlossaryTerm) {
    stopRef.current?.();
    stopRef.current = null;
    if (playingId === term.id || !term.demo) {
      setPlayingId('');
      return;
    }
    setPlayingId(term.id);
    playEvents(parseSequence(term.demo.seq), term.demo.tempo ?? 92, {
      instrument: term.demo.voice ?? 'piano',
      onStep: step => {
        if (step < 0) {
          setPlayingId('');
          stopRef.current = null;
        }
      },
    })
      .then(stop => {
        stopRef.current = stop;
      })
      .catch(() => {
        setPlayingId('');
        notify('暂时无法播放声音示例。');
      });
  }

  function renderSegments(segments: GlossarySegment[]) {
    return segments.map((seg, i) =>
      seg.kind === 'text' ? (
        <span key={i}>{seg.text}</span>
      ) : (
        <button
          key={`${seg.term.id}-${i}`}
          type="button"
          className={`inline-term ${active?.id === seg.term.id ? 'active' : ''}`}
          title={`${seg.term.term}：${seg.term.plain}`}
          onClick={() => setActive(prev => (prev?.id === seg.term.id ? null : seg.term))}
        >
          {seg.text}
        </button>
      ),
    );
  }

  return (
    <>
      {parsed.termCount > 0 && (
        <p className="inline-term-hint">
          <BookMarked size={13} />
          正文带虚线的词（共 {parsed.termCount} 处）可直接点击查看大白话解释与试听。
        </p>
      )}

      {active && (
        <aside className="inline-term-card" role="status" aria-label={`术语解释：${active.term}`}>
          <div className="inline-term-card-head">
            <div>
              <strong>{active.term}</strong>
              <small>{active.english}</small>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="关闭术语解释"
              onClick={() => {
                stopRef.current?.();
                setPlayingId('');
                setActive(null);
              }}
            >
              <X size={15} />
            </button>
          </div>
          <p className="inline-term-plain">{active.plain}</p>
          <p className="inline-term-ex">例：{active.example}</p>
          <div className="inline-term-actions">
            {active.demo && (
              <button
                type="button"
                className={`button small ${playingId === active.id ? 'dark' : ''}`}
                onClick={() => handlePlay(active)}
              >
                {playingId === active.id ? <Square size={11} fill="currentColor" /> : <Volume2 size={12} />}
                {playingId === active.id ? '停止' : active.demo.label}
              </button>
            )}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                stopRef.current?.();
                onOpenGlossary(`/glossary/${active.id}`);
              }}
            >
              在词典中查看
              <ArrowRight size={12} />
            </button>
          </div>
        </aside>
      )}

      <p className="lesson-intro">{renderSegments(parsed.intro)}</p>
      {figure}
      {parsed.sections.map(section => (
        <section className="article-section" key={section.title}>
          <h2>{section.title}</h2>
          <p>{renderSegments(section.segments)}</p>
        </section>
      ))}
      <div className="takeaway">
        <span className="takeaway-spark" aria-hidden="true">
          ✦
        </span>
        <div>
          <strong>带走这一个小知识</strong>
          <p>{renderSegments(parsed.takeaway)}</p>
        </div>
      </div>
    </>
  );
}
