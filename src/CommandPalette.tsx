import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookMarked, BookOpen, FileMusic, Music2, Search, Sparkles, Wrench, X } from 'lucide-react';
import { unifiedSearch } from './search-engine';
import type { SearchHit } from './search-engine';

const quickTags = ['附点', '切分音', '五度圈', '茉莉花', '大横按', '简谱写谱', '调音', '30 秒选乐器'];

const kindMeta: Record<SearchHit['kind'], { label: string; icon: typeof BookOpen }> = {
  tool: { label: '练习工具', icon: Wrench },
  repertoire: { label: '完整曲目', icon: FileMusic },
  glossary: { label: '术语大白话', icon: BookMarked },
  lesson: { label: '直达课程', icon: BookOpen },
  course: { label: '路线与乐器', icon: Music2 },
};

export function CommandPalette({
  open,
  initialQuery = '',
  onClose,
  onSelect,
}: {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelect: (path: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const hits = useMemo(() => unifiedSearch(query, 18), [query]);
  const activeIndex = hits.length ? Math.min(cursor, hits.length - 1) : 0;

  if (!open) return null;

  function choose(path: string) {
    onClose();
    onSelect(path);
  }

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全局快捷搜索"
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="cmd-panel">
        <div className="cmd-input-row">
          <Search size={18} />
          <input
            ref={inputRef}
            type="text"
            aria-label="搜索课程、乐器、曲目或练习工具"
            placeholder="搜任何知识点、乐器、曲目或工具…（如 切分音 / 茉莉花 / 五度圈）"
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setCursor(0);
            }}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
              } else if (event.key === 'ArrowDown' && hits.length) {
                event.preventDefault();
                setCursor(c => (c + 1) % hits.length);
              } else if (event.key === 'ArrowUp' && hits.length) {
                event.preventDefault();
                setCursor(c => (c - 1 + hits.length) % hits.length);
              } else if (event.key === 'Enter' && hits[activeIndex]) {
                event.preventDefault();
                choose(hits[activeIndex].path);
              }
            }}
          />
          {query && (
            <button className="icon-button" aria-label="清空搜索" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          )}
          <button className="icon-button" aria-label="关闭搜索" onClick={onClose}>
            <kbd>Esc</kbd>
          </button>
        </div>

        {!query.trim() ? (
          <div className="cmd-empty-guide">
            <div className="cmd-section-label">
              <Sparkles size={13} />
              试试直接搜这些高频主题（一键直达那一课或工具）
            </div>
            <div className="cmd-quick-tags">
              {quickTags.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setQuery(tag);
                    setCursor(0);
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        ) : hits.length === 0 ? (
          <div className="cmd-no-results">
            <p>没有找到与“{query}”直接匹配的课程、工具或乐器。</p>
            <small>可以换更简短的词试试，如“节奏”“和弦”“古筝”“调音”。</small>
          </div>
        ) : (
          <div className="cmd-results" role="listbox" aria-label="搜索结果">
            {hits.map((hit, index) => {
              const meta = kindMeta[hit.kind];
              const Icon = meta.icon;
              return (
                <button
                  key={hit.id}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`cmd-item${index === activeIndex ? ' active' : ''}`}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => choose(hit.path)}
                >
                  <span className={`cmd-badge ${hit.kind}`}>
                    <Icon size={13} />
                    {meta.label}
                  </span>
                  <span className="cmd-copy">
                    <strong>{hit.title}</strong>
                    <small>{hit.subtitle}</small>
                  </span>
                  <ArrowRight size={14} />
                </button>
              );
            })}
          </div>
        )}
        <div className="cmd-footer">
          <span>↑↓ 选择</span>
          <span>↵ 直达</span>
          <span>Ctrl / ⌘ + K 随时呼出</span>
        </div>
      </div>
    </div>
  );
}
