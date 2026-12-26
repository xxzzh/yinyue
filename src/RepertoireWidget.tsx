import { useState } from 'react';
import { JianpuWidget, TabWidget } from './LessonWidgets';
import { repertoirePieces } from './repertoire';

export function RepertoireWidget() {
  const [selectedId, setSelectedId] = useState(repertoirePieces[0].id);
  const piece = repertoirePieces.find(item => item.id === selectedId) ?? repertoirePieces[0];
  return (
    <div className="repertoire-widget">
      <div className="tool-heading">
        <div>
          <span className="eyebrow">PLAY A COMPLETE PIECE</span>
          <h2>挑一首完整入门曲，慢速循环练熟</h2>
        </div>
        <span className="pill">{repertoirePieces.length} 首公版曲目</span>
      </div>
      <p className="beginner-tip-bar">
        <strong>新手练曲三步：</strong>
        先点“播放”听一遍熟悉旋律 → 把速度调到 75% → 打开“循环”只反复练最卡壳的 4 个小节。
      </p>
      <div className="repertoire-picker" role="tablist" aria-label="选择入门练习曲">
        {repertoirePieces.map(item => (
          <button
            key={item.id}
            role="tab"
            aria-selected={item.id === piece.id}
            className={`repertoire-tab${item.id === piece.id ? ' active' : ''}`}
            onClick={() => setSelectedId(item.id)}
          >
            <span className="repertoire-stage">{item.stage}</span>
            <strong>{item.title}</strong>
            <small>{item.instruments}</small>
          </button>
        ))}
      </div>
      <p className="muted repertoire-desc">{piece.description}</p>
      {piece.kind === 'jianpu' && piece.jianpu ? (
        <JianpuWidget key={piece.id} examples={[piece.jianpu]} />
      ) : piece.tab ? (
        <TabWidget key={piece.id} examples={[piece.tab]} />
      ) : null}
    </div>
  );
}
