import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Search, Square, Volume2, X } from 'lucide-react';
import { playEvents } from './audio';
import { parseSequence } from './jianpu';
import { glossaryCategories, glossaryTerms, searchGlossary } from './glossary';
import type { GlossaryCategory, GlossaryTerm } from './glossary';
import { useLearningActions } from './learning';

const starterEssentialIds = new Set([
  'beat',
  'time-signature',
  'bpm',
  'dotted-note',
  'tie',
  'rest',
  'syncopation',
  'pitch-solfege',
  'jianpu',
  'staff',
  'octave',
  'major-minor',
  'circle-of-fifths',
  'triad',
  'progression',
  'musicxml',
]);

type HomeGlossaryTab = 'essentials' | GlossaryCategory;

/** Compact universal music glossary table embedded directly on the homepage for instant beginner lookup. */
export function HomeGlossarySection({ go }: { go: (path: string) => void }) {
  const { notify } = useLearningActions();
  const [tab, setTab] = useState<HomeGlossaryTab>('essentials');
  const [query, setQuery] = useState('');
  const [playingId, setPlayingId] = useState('');
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const items = useMemo(() => {
    if (query.trim()) return searchGlossary(query, 'all').slice(0, 12);
    if (tab === 'essentials') return glossaryTerms.filter(item => starterEssentialIds.has(item.id));
    return glossaryTerms.filter(item => item.category === tab);
  }, [tab, query]);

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
        notify('暂时无法播放声音示例，请检查浏览器声音权限。');
      });
  }

  return (
    <section className="section-block home-glossary" aria-label="通用音乐术语速查表">
      <div className="section-title">
        <div>
          <h2>
            <BookMarked size={20} className="home-glossary-icon" />
            通用音乐术语速查表
          </h2>
          <p>零基础学着学着遇到不懂的词？这里直接用大白话讲清，支持搜索和一键听示范。</p>
        </div>
        <button type="button" className="text-button" onClick={() => go('/glossary')}>
          查看全部 {glossaryTerms.length} 条完整词典
          <ArrowRight size={15} />
        </button>
      </div>

      <div className="home-glossary-shell">
        <div className="home-glossary-bar">
          <div className="home-glossary-tabs" role="tablist" aria-label="首页术语分类">
            <button
              type="button"
              role="tab"
              aria-selected={!query.trim() && tab === 'essentials'}
              className={!query.trim() && tab === 'essentials' ? 'active' : ''}
              onClick={() => {
                setQuery('');
                setTab('essentials');
              }}
            >
              新手最常用（{starterEssentialIds.size}）
            </button>
            {glossaryCategories.map(cat => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={!query.trim() && tab === cat.id}
                className={!query.trim() && tab === cat.id ? 'active' : ''}
                onClick={() => {
                  setQuery('');
                  setTab(cat.id);
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <label className="home-glossary-search">
            <Search size={15} />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="速查：附点、切分、BPM、和弦…"
              aria-label="在首页术语表中搜索"
            />
            {query && (
              <button type="button" className="icon-button" aria-label="清空搜索" onClick={() => setQuery('')}>
                <X size={13} />
              </button>
            )}
          </label>
        </div>

        {items.length === 0 ? (
          <div className="home-glossary-empty">
            <span>没找到“{query}”，可以试试更短的词，或去完整词典浏览。</span>
            <button type="button" className="text-button" onClick={() => setQuery('')}>
              恢复常用术语
            </button>
          </div>
        ) : (
          <div className="home-glossary-grid">
            {items.map(item => {
              const isPlaying = playingId === item.id;
              return (
                <div className="home-glossary-row" key={item.id}>
                  <div className="home-glossary-term">
                    <strong>{item.term}</strong>
                    <small>{item.english}</small>
                  </div>
                  <p className="home-glossary-plain">{item.plain}</p>
                  <div className="home-glossary-ops">
                    {item.demo && (
                      <button
                        type="button"
                        className={`button small ${isPlaying ? 'dark' : 'outline'}`}
                        onClick={() => handlePlay(item)}
                      >
                        {isPlaying ? <Square size={10} fill="currentColor" /> : <Volume2 size={12} />}
                        {isPlaying ? '停止' : '听一下'}
                      </button>
                    )}
                    <button type="button" className="text-button" onClick={() => go(`/glossary/${item.id}`)}>
                      详解
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
