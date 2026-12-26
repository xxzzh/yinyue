import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Search, Sparkles, Square, Volume2, X } from 'lucide-react';
import { playEvents } from './audio';
import { parseSequence } from './jianpu';
import { findGlossaryTerm, glossaryCategories, glossaryTerms, searchGlossary } from './glossary';
import type { GlossaryCategory, GlossaryTerm } from './glossary';
import { useLearningActions } from './learning';

export function GlossaryCard({
  item,
  playingId,
  highlighted,
  onPlay,
  onGo,
}: {
  item: GlossaryTerm;
  playingId: string;
  highlighted?: boolean;
  onPlay: (item: GlossaryTerm) => void;
  onGo: (path: string) => void;
}) {
  const catLabel = glossaryCategories.find(c => c.id === item.category)?.label ?? '';
  const isPlaying = playingId === item.id;
  return (
    <article
      id={`term-${item.id}`}
      className={`glossary-card ${highlighted ? 'highlighted' : ''}`}
      aria-label={item.term}
    >
      <div className="glossary-card-head">
        <div>
          <h3>{item.term}</h3>
          <span className="glossary-en">{item.english}</span>
        </div>
        <span className="glossary-cat">{catLabel}</span>
      </div>
      <p className="glossary-plain">{item.plain}</p>
      <p className="glossary-example">
        <strong>举个例子：</strong>
        {item.example}
      </p>
      {(item.demo || item.path) && (
        <div className="glossary-actions">
          {item.demo && (
            <button type="button" className={`button small ${isPlaying ? 'dark' : ''}`} onClick={() => onPlay(item)}>
              {isPlaying ? <Square size={12} fill="currentColor" /> : <Volume2 size={13} />}
              {isPlaying ? '停止试听' : item.demo.label}
            </button>
          )}
          {item.path && (
            <button type="button" className="text-button" onClick={() => onGo(item.path!)}>
              {item.pathLabel ?? '去练习 / 学习'}
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export function GlossaryPage({ go, focusId }: { go: (path: string) => void; focusId?: string }) {
  const { notify } = useLearningActions();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlossaryCategory | 'all'>('all');
  const [playingId, setPlayingId] = useState('');
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  useEffect(() => {
    if (!focusId || !findGlossaryTerm(focusId)) return;
    const el = document.getElementById(`term-${focusId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusId]);

  const popularTerms = useMemo(() => glossaryTerms.filter(t => t.popular), []);
  const results = useMemo(() => searchGlossary(query, category), [query, category]);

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
        notify('暂时无法播放声音示例，请检查浏览器音频权限。');
      });
  }

  return (
    <div className="glossary-page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">
            <BookMarked size={12} /> PLAIN-LANGUAGE MUSIC GLOSSARY
          </span>
          <h1>音乐术语大白话词典</h1>
          <p>
            学着学着遇到不懂的词？这里收录了 {glossaryTerms.length}{' '}
            个零基础最常碰到的音乐术语，用大白话讲清含义，部分还带一键声音示范。
          </p>
        </div>
        <span className="pill">
          <Sparkles size={13} />
          随时可用 Ctrl+K 速查
        </span>
      </div>

      <section className="glossary-toolbar" aria-label="术语搜索与分类">
        <div className="glossary-search-box">
          <Search size={16} />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="输入术语、英文或疑问，如：附点、切分音、大横按、五度圈、BPM…"
            aria-label="搜索音乐术语"
          />
          {query && (
            <button type="button" className="icon-button" aria-label="清空搜索" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>
        <div className="glossary-popular">
          <span>新手常查：</span>
          {popularTerms.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCategory('all');
                setQuery(item.term.replace(/（[^）]*）/g, ''));
              }}
            >
              {item.term.replace(/（[^）]*）/g, '')}
            </button>
          ))}
        </div>
        <div className="glossary-cats" role="tablist" aria-label="术语分类">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            className={category === 'all' ? 'active' : ''}
            onClick={() => setCategory('all')}
          >
            全部（{glossaryTerms.length}）
          </button>
          {glossaryCategories.map(cat => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={category === cat.id ? 'active' : ''}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {results.length === 0 ? (
        <div className="empty-state">
          <h3>词典里暂时没有“{query}”</h3>
          <p>试试换个近义词（如“拍速”“和弦”“横按”），或者按 Ctrl+K 直接搜全站 1,534 节课程正文。</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
          >
            查看全部 {glossaryTerms.length} 个术语
          </button>
        </div>
      ) : (
        <div className="glossary-grid">
          {results.map(item => (
            <GlossaryCard
              key={item.id}
              item={item}
              playingId={playingId}
              highlighted={focusId === item.id}
              onPlay={handlePlay}
              onGo={go}
            />
          ))}
        </div>
      )}
    </div>
  );
}
