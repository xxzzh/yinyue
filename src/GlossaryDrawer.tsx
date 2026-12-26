import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Search, Square, Volume2, X } from 'lucide-react';
import { playEvents } from './audio';
import { parseSequence } from './jianpu';
import { detectLessonTerms, glossaryTerms, searchGlossary } from './glossary';
import type { GlossaryTerm } from './glossary';
import { useLearningActions } from './learning';

/** Slide-over plain-language glossary drawer usable mid-lesson without losing lesson or quiz state. */
export function GlossaryDrawer({
  open,
  lessonText,
  onClose,
  onOpenFull,
}: {
  open: boolean;
  lessonText: string;
  onClose: () => void;
  onOpenFull: (path: string) => void;
}) {
  const { notify } = useLearningActions();
  const [query, setQuery] = useState('');
  const [playingId, setPlayingId] = useState('');
  const stopRef = useRef<(() => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      stopRef.current?.();
      stopRef.current = null;
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => () => stopRef.current?.(), []);

  const contextual = useMemo(() => detectLessonTerms(lessonText, 8), [lessonText]);
  const list = useMemo(() => {
    if (query.trim()) return searchGlossary(query);
    if (contextual.length) return contextual;
    return glossaryTerms.filter(t => t.popular);
  }, [query, contextual]);

  function handlePlay(item: GlossaryTerm) {
    stopRef.current?.();
    stopRef.current = null;
    if (playingId === item.id || !item.demo) {
      setPlayingId('');
      return;
    }
    setPlayingId(item.id);
    playEvents(parseSequence(item.demo.seq), item.demo.tempo ?? 92, {
      instrument: item.demo.voice ?? 'piano',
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

  if (!open) return null;

  return (
    <div
      className="glossary-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="随堂术语速查"
      onClick={onClose}
    >
      <aside className="glossary-drawer" onClick={e => e.stopPropagation()}>
        <div className="glossary-drawer-head">
          <div>
            <span className="eyebrow">
              <BookMarked size={12} /> 随堂术语速查
            </span>
            <h2>看不懂的词，随手一查</h2>
          </div>
          <button type="button" className="icon-button" aria-label="关闭术语速查" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="glossary-search-box compact">
          <Search size={15} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="搜术语，如：附点、切分、拍号、和弦…"
            aria-label="在随堂术语速查中搜索"
          />
          {query && (
            <button type="button" className="icon-button" aria-label="清空" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>

        <p className="glossary-drawer-hint">
          {query.trim()
            ? `找到 ${list.length} 条解释`
            : contextual.length
              ? `已自动挑出本课提到的 ${contextual.length} 个常见术语：`
              : '新手最常查询的术语：'}
        </p>

        <div className="glossary-drawer-list">
          {list.length === 0 ? (
            <p className="muted">没搜到“{query}”，可以试试更短的关键词（如“附点”“八度”“横按”）。</p>
          ) : (
            list.map(item => {
              const isPlaying = playingId === item.id;
              return (
                <article className="glossary-mini" key={item.id}>
                  <div className="glossary-mini-top">
                    <strong>{item.term}</strong>
                    <small>{item.english}</small>
                  </div>
                  <p>{item.plain}</p>
                  <p className="glossary-mini-ex">例：{item.example}</p>
                  {item.demo && (
                    <button
                      type="button"
                      className={`button small ${isPlaying ? 'dark' : ''}`}
                      onClick={() => handlePlay(item)}
                    >
                      {isPlaying ? <Square size={11} fill="currentColor" /> : <Volume2 size={12} />}
                      {isPlaying ? '停止' : item.demo.label}
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>

        <div className="glossary-drawer-foot">
          <button
            type="button"
            className="text-button"
            onClick={() => {
              onClose();
              onOpenFull('/glossary');
            }}
          >
            打开完整术语词典（全部 {glossaryTerms.length} 条）
            <ArrowRight size={13} />
          </button>
        </div>
      </aside>
    </div>
  );
}
