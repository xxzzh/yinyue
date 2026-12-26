import { lazy, useState } from 'react';
import {
  AudioLines,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileMusic,
  Guitar,
  Headphones,
  Layers,
  Mic,
  Music2,
  PenLine,
  Piano,
  Sparkles,
  Volume2,
} from 'lucide-react';

const PianoTool = lazy(() => import('./Tools').then(m => ({ default: m.PianoTool })));
const GuitarTool = lazy(() => import('./Tools').then(m => ({ default: m.GuitarTool })));
const EarTool = lazy(() => import('./Tools').then(m => ({ default: m.EarTool })));
const RhythmTool = lazy(() => import('./Tools').then(m => ({ default: m.RhythmTool })));
const TheoryPlayer = lazy(() => import('./Tools').then(m => ({ default: m.TheoryPlayer })));
const DrumTool = lazy(() => import('./InstrumentTools').then(m => ({ default: m.DrumTool })));
const InstrumentPractice = lazy(() => import('./InstrumentTools').then(m => ({ default: m.InstrumentPractice })));
const SightReading = lazy(() => import('./LessonWidgets').then(m => ({ default: m.SightReading })));
const PitchWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.PitchWidget })));
const DictationWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.DictationWidget })));
const ProgressionWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.ProgressionWidget })));
const ChoraleWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.ChoraleWidget })));
const CircleOfFifthsWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.CircleOfFifthsWidget })));
const UkuleleDiagramWidget = lazy(() =>
  import('./SecondBatchWidgets').then(m => ({ default: m.UkuleleDiagramWidget })),
);
const KalimbaWidget = lazy(() => import('./SecondBatchWidgets').then(m => ({ default: m.KalimbaWidget })));
const RecorderFingeringWidget = lazy(() =>
  import('./SecondBatchWidgets').then(m => ({ default: m.RecorderFingeringWidget })),
);
const RepertoireWidget = lazy(() => import('./RepertoireWidget').then(m => ({ default: m.RepertoireWidget })));
const ComposerWidget = lazy(() => import('./ComposerWidget').then(m => ({ default: m.ComposerWidget })));

interface PracticeTabItem {
  id: string;
  title: string;
  hint: string;
  icon: typeof Piano;
}

const starterTabs: PracticeTabItem[] = [
  { id: 'repertoire', title: '完整曲目慢练', hint: '选经典曲放慢到 75%，用 A–B 循环攻克难点', icon: FileMusic },
  { id: 'piano', title: '虚拟钢琴', hint: '屏幕或电脑键盘即刻发声，建立音高感觉', icon: Piano },
  { id: 'compose', title: '简谱写谱台', hint: '敲数字 1–7 写旋律，实时生成五线谱并导出', icon: PenLine },
  { id: 'rhythm', title: '节拍器', hint: '跟着稳拍练节奏，告别弹着弹着越弹越快', icon: AudioLines },
];

const moreGroups: { label: string; items: PracticeTabItem[] }[] = [
  {
    label: '更多乐器模拟',
    items: [
      { id: 'guitar', title: '吉他指板', hint: '前五品音位图与常用开放和弦按法', icon: Guitar },
      { id: 'ukulele', title: '尤克里里和弦', hint: '四弦高 G 常见和弦图与扫弦试听', icon: Guitar },
      { id: 'kalimba', title: '卡林巴键位', hint: '17 键 C 调拇指琴互动弹奏图', icon: Music2 },
      { id: 'recorder', title: '竖笛指法', hint: '英式高音竖笛开闭孔对照图', icon: Music2 },
      { id: 'drums', title: '八步鼓机', hint: '点亮格子编排底鼓、军鼓与踩镲律动', icon: AudioLines },
      { id: 'instruments', title: '乐器参考音', hint: '古筝、二胡、贝斯、小提琴、长笛、萨克斯定弦音', icon: Music2 },
    ],
  },
  {
    label: '听辨与进阶乐理',
    items: [
      { id: 'ear', title: '音程听辨', hint: '听两个音猜距离，每天 3 分钟练出好耳朵', icon: Headphones },
      { id: 'sing', title: '跟唱音阶', hint: '跟着钢琴参考音开口唱准 do re mi', icon: Music2 },
      { id: 'tuner', title: '音准与调音', hint: '用麦克风实时看唱/弹的音偏高还是偏低', icon: Mic },
      { id: 'sight', title: '视奏练习', hint: '随机生成短旋律，练拿到新谱直接慢读', icon: BookOpen },
      { id: 'dictation', title: '听写与五度圈', hint: '节奏/旋律听写 + 一秒查 12 调升降号的五度圈', icon: Headphones },
      { id: 'chorale', title: '四部和声', hint: '进阶（L4–L5）：自动检查多声部编写与平行五八度', icon: Layers },
    ],
  },
];

const allTabs = [...starterTabs, ...moreGroups.flatMap(g => g.items)];
const starterIds = new Set(starterTabs.map(t => t.id));
const tabById = new Map(allTabs.map(t => [t.id, t]));

export function PracticePage({ go, tool }: { go: (path: string) => void; tool: string }) {
  const [showMore, setShowMore] = useState(false);
  const selected = tabById.has(tool) ? tool : 'repertoire';
  const activeTab = tabById.get(selected)!;
  const moreExpanded = showMore || !starterIds.has(selected);
  return (
    <>
      <div className="page-intro">
        <div>
          <span className="eyebrow">A LITTLE PRACTICE, EVERY DAY</span>
          <h1>这里，只有你和音乐。</h1>
          <p>新手先玩最常用的 4 件套即可；随时可以展开更多乐器模拟与进阶乐理工具。</p>
        </div>
        <div className="practice-intro-actions">
          <button type="button" className="button outline small" onClick={() => go('/glossary')}>
            <BookMarked size={14} />
            术语不懂？随时查词典
          </button>
          <span className="pill">
            <span className="status-dot" />
            零延迟发声
          </span>
        </div>
      </div>

      <section className="practice-starter-bar" aria-label="新手常用工具">
        <div className="practice-starter-head">
          <span className="practice-group-label">
            <Sparkles size={13} /> 新手最常用 4 件套
          </span>
          <button
            type="button"
            className="text-button"
            aria-expanded={moreExpanded}
            onClick={() => setShowMore(v => !v)}
          >
            {moreExpanded ? '收起更多工具' : '展开更多乐器与进阶工具（12 项）'}
            {moreExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
        <div className="practice-starter-grid" role="tablist" aria-label="新手常用练习工具">
          {starterTabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === selected}
              className={`practice-starter-card ${tab.id === selected ? 'active' : ''}`}
              onClick={() => go(`/practice/${tab.id}`)}
            >
              <span className="practice-starter-icon">
                <tab.icon size={17} />
              </span>
              <div>
                <strong>{tab.title}</strong>
                <small>{tab.hint}</small>
              </div>
            </button>
          ))}
        </div>

        {moreExpanded && (
          <div className="practice-more-groups" role="tablist" aria-label="更多乐器与进阶乐理工具">
            {moreGroups.map(group => (
              <div className="practice-group" key={group.label}>
                <span className="practice-group-label">{group.label}</span>
                <div className="practice-group-tabs">
                  {group.items.map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      title={tab.hint}
                      aria-selected={tab.id === selected}
                      className={tab.id === selected ? 'active' : ''}
                      onClick={() => go(`/practice/${tab.id}`)}
                    >
                      <tab.icon size={15} />
                      {tab.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="practice-active-hint">
          <strong>{activeTab.title}：</strong>
          {activeTab.hint}
        </p>
      </section>
      <section className="practice-panel" key={selected}>
        {selected === 'piano' ? (
          <PianoTool />
        ) : selected === 'guitar' ? (
          <GuitarTool />
        ) : selected === 'ukulele' ? (
          <UkuleleDiagramWidget />
        ) : selected === 'kalimba' ? (
          <KalimbaWidget />
        ) : selected === 'recorder' ? (
          <RecorderFingeringWidget />
        ) : selected === 'repertoire' ? (
          <RepertoireWidget />
        ) : selected === 'compose' ? (
          <ComposerWidget />
        ) : selected === 'ear' ? (
          <EarTool />
        ) : selected === 'rhythm' ? (
          <RhythmTool />
        ) : selected === 'instruments' ? (
          <InstrumentPractice />
        ) : selected === 'drums' ? (
          <DrumTool />
        ) : selected === 'chorale' ? (
          <>
            <div className="tool-heading">
              <div>
                <span className="eyebrow">FOUR-PART WRITING</span>
                <h2>写四部和声，自动检查</h2>
              </div>
            </div>
            <ChoraleWidget
              task={{
                title: 'C 大调 I–IV–V–I：为低音配上三个上方声部',
                labels: ['I', 'IV', 'V', 'I'],
                given: [
                  ['', '', '', ''],
                  ['', '', '', ''],
                  ['', '', '', ''],
                  ['C3', 'F2', 'G2', 'C3'],
                ],
                solution: [
                  ['E4', 'F4', 'D4', 'C4'],
                  ['C4', 'C4', 'B3', 'C4'],
                  ['G3', 'A3', 'G3', 'E3'],
                  ['C3', 'F2', 'G2', 'C3'],
                ],
              }}
            />
          </>
        ) : selected === 'dictation' ? (
          <>
            <div className="tool-heading">
              <div>
                <span className="eyebrow">HEAR IT, WRITE IT</span>
                <h2>听一遍，写下来</h2>
              </div>
            </div>
            <DictationWidget task={{ kind: 'rhythm', cells: ['q', 'ee', 'ssss', 'es', 'r', 'hold'] }} />
            <DictationWidget task={{ kind: 'melody', range: [-3, 5] }} />
            <ProgressionWidget task={{ pool: ['I', 'ii', 'IV', 'V', 'vi'] }} />
            <CircleOfFifthsWidget />
          </>
        ) : selected === 'tuner' ? (
          <>
            <div className="tool-heading">
              <div>
                <span className="eyebrow">HOW IN TUNE AM I?</span>
                <h2>唱一个音，或者拨一根弦</h2>
              </div>
            </div>
            <PitchWidget task={{ title: '音准与调音', note: '可以用来检查唱的长音，也可以给吉他、古筝逐弦调音。' }} />
          </>
        ) : selected === 'sight' ? (
          <>
            <div className="tool-heading">
              <div>
                <span className="eyebrow">READ, THEN PLAY</span>
                <h2>每天读几条新旋律</h2>
              </div>
            </div>
            <SightReading choose />
          </>
        ) : (
          <>
            <div className="tool-heading">
              <div>
                <span className="eyebrow">LET YOUR VOICE FIND THE NOTES</span>
                <h2>先听一个音，再轻轻唱出来</h2>
              </div>
            </div>
            <TheoryPlayer type="sing" />
          </>
        )}
      </section>
      <div className="practice-bottom">
        <Volume2 size={18} />
        <p>声音基于原生 Web Audio 即时合成，零延迟响应。建议从适中音量开始练习。</p>
      </div>
    </>
  );
}
