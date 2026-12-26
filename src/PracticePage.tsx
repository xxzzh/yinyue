import { lazy } from 'react';
import {
  AudioLines,
  BookOpen,
  FileMusic,
  Guitar,
  Headphones,
  Layers,
  Mic,
  Music2,
  PenLine,
  Piano,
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

const practiceGroups = [
  {
    label: '曲目与创作',
    items: [
      { id: 'repertoire', title: '完整曲目慢练', icon: FileMusic },
      { id: 'compose', title: '简谱写谱台', icon: PenLine },
    ],
  },
  {
    label: '乐器模拟',
    items: [
      { id: 'piano', title: '虚拟钢琴', icon: Piano },
      { id: 'guitar', title: '吉他指板', icon: Guitar },
      { id: 'ukulele', title: '尤克里里和弦', icon: Guitar },
      { id: 'kalimba', title: '卡林巴键位', icon: Music2 },
      { id: 'recorder', title: '竖笛指法', icon: Music2 },
      { id: 'drums', title: '八步鼓机', icon: AudioLines },
      { id: 'instruments', title: '乐器参考音', icon: Music2 },
    ],
  },
  {
    label: '听辨与乐理',
    items: [
      { id: 'ear', title: '音程听辨', icon: Headphones },
      { id: 'rhythm', title: '节拍器', icon: AudioLines },
      { id: 'sing', title: '跟唱音阶', icon: Music2 },
      { id: 'sight', title: '视奏练习', icon: BookOpen },
      { id: 'tuner', title: '音准与调音', icon: Mic },
      { id: 'dictation', title: '听写与五度圈', icon: Headphones },
      { id: 'chorale', title: '四部和声', icon: Layers },
    ],
  },
];

const allTabIds = new Set(practiceGroups.flatMap(g => g.items.map(t => t.id)));

export function PracticePage({ go, tool }: { go: (path: string) => void; tool: string }) {
  const selected = allTabIds.has(tool) ? tool : 'repertoire';
  return (
    <>
      <div className="page-intro">
        <div>
          <span className="eyebrow">A LITTLE PRACTICE, EVERY DAY</span>
          <h1>这里，只有你和音乐。</h1>
          <p>按场景分好三组工具：点开就能弹、能唱、能慢练曲子、也能写自己的旋律。</p>
        </div>
        <span className="pill">
          <span className="status-dot" />
          零延迟发声
        </span>
      </div>
      <div className="practice-groups" role="tablist" aria-label="练习室工具分组">
        {practiceGroups.map(group => (
          <div className="practice-group" key={group.label}>
            <span className="practice-group-label">{group.label}</span>
            <div className="practice-group-tabs">
              {group.items.map(tab => (
                <button
                  key={tab.id}
                  role="tab"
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
