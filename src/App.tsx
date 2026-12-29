import { lazy, Suspense, use, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BookMarked,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Globe2,
  Guitar,
  Headphones,
  LayoutDashboard,
  Menu,
  Music2,
  Piano,
  Play,
  RotateCcw,
  Route,
  Search,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  allLessons,
  courseFamilies,
  courses,
  filterCourses,
  findCourse,
  findLesson,
  lessonCourse,
  loadLessonIntros,
  preloadLesson,
} from './course-index';
import type { CourseMeta } from './course-meta';
import type { Track } from './data';
import { localDate, streak } from './progress';
import { BrandMark, CourseArt } from './Art';
import { LearningProvider } from './state';
import { CatalogPager } from './CatalogPager';
import { useCatalogPage } from './useCatalogPage';
import { useLearning } from './learning';
import { Dialog } from './Dialog';
import { LoadBoundary, loading } from './LoadBoundary';
import {
  findLine,
  isGradedInstrument,
  nextStep,
  reviewSchedule,
  stageLabel,
  stagePassed,
  stepPath,
} from './curriculum';
import type { NextStep } from './curriculum';

// Pages and interactive tools load on demand so the first screen stays fast and minimal.
const TraditionalPage = lazy(() => import('./Traditional').then(m => ({ default: m.TraditionalPage })));
const WorldPage = lazy(() => import('./World').then(m => ({ default: m.WorldPage })));
const InstrumentChooser = lazy(() => import('./InstrumentChooser').then(m => ({ default: m.InstrumentChooser })));
const InstrumentCharacter = lazy(() => import('./InstrumentChooser').then(m => ({ default: m.InstrumentCharacter })));
const PathPage = lazy(() => import('./Path').then(m => ({ default: m.PathPage })));
const PracticePage = lazy(() => import('./PracticePage').then(m => ({ default: m.PracticePage })));
const ProgressPage = lazy(() => import('./ProgressPage').then(m => ({ default: m.ProgressPage })));
const LessonReader = lazy(() => import('./LessonReader').then(m => ({ default: m.LessonReader })));
const ReviewPage = lazy(() => import('./ReviewPage').then(m => ({ default: m.ReviewPage })));
const CourseVisual = lazy(() => import('./CourseVisual').then(m => ({ default: m.CourseVisual })));
const CommandPalette = lazy(() => import('./CommandPalette').then(m => ({ default: m.CommandPalette })));
const GlossaryPage = lazy(() => import('./GlossaryPage').then(m => ({ default: m.GlossaryPage })));
const HomeGlossarySection = lazy(() => import('./HomeGlossarySection').then(m => ({ default: m.HomeGlossarySection })));
const StarterPlayCard = lazy(() => import('./StarterPlayCard').then(m => ({ default: m.StarterPlayCard })));

const trackIcons: Partial<Record<Track, LucideIcon>> = {
  theory: BookOpen,
  ear: Headphones,
  piano: Piano,
  guitar: Guitar,
  ukulele: Guitar,
  bass: Guitar,
  violin: Music2,
  drums: AudioLines,
  flute: Music2,
  saxophone: Music2,
  guzheng: AudioLines,
  erhu: Music2,
};

const navGroups = [
  {
    label: '今日与路线',
    items: [
      { id: 'overview', title: '学习概览', icon: LayoutDashboard },
      { id: 'path', title: '学习路线', icon: Route },
    ],
  },
  {
    label: '探索与选琴',
    items: [
      { id: 'choose', title: '选适合的乐器', icon: Compass },
      { id: 'courses', title: '探索课程', icon: BookOpen },
      { id: 'traditional', title: '中国传统乐器', icon: Music2 },
      { id: 'world', title: '世界乐器', icon: Globe2 },
    ],
  },
  {
    label: '练习与复盘',
    items: [
      { id: 'practice', title: '我的练习室', icon: Piano },
      { id: 'glossary', title: '音乐术语词典', icon: BookMarked },
      { id: 'review', title: '错题复习', icon: RotateCcw },
      { id: 'progress', title: '学习记录', icon: TrendingUp },
    ],
  },
];

const navItems = navGroups.flatMap(group => group.items);

function useRoute() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || '/overview');
  useEffect(() => {
    const onHash = () => {
      setRoute(window.location.hash.slice(1) || '/overview');
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  function go(path: string) {
    window.location.hash = path;
  }
  return { route, go };
}
type Go = (path: string) => void;

function GoalRing({ percent, small = false }: { percent: number; small?: boolean }) {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div
      className={`goal-ring ${small ? 'small-ring' : ''}`}
      style={{ background: `conic-gradient(#54745e ${value * 3.6}deg, #e9ede5 0deg)` }}
    >
      <div>
        {small ? (
          <Target size={20} />
        ) : (
          <>
            <span>
              {Math.round(value)}
              <small>%</small>
            </span>
            <em>今日目标</em>
          </>
        )}
      </div>
    </div>
  );
}

function CourseCard({ course, onOpen }: { course: CourseMeta; onOpen: () => void }) {
  const { completedSet } = useLearning();
  const count = course.lessons.filter(lesson => completedSet.has(lesson.id)).length;
  const Icon = trackIcons[course.id] ?? Music2;
  const isGraded = isGradedInstrument(course.id) || course.id === 'theory' || course.id === 'ear';
  return (
    <button className={`course-card ${course.color}`} onClick={onOpen}>
      <div className="course-cover">
        <span className="cover-label">{course.english}</span>
        <CourseArt track={course.id} />
        <span className="cover-corner">{String(courses.indexOf(course) + 1).padStart(2, '0')}</span>
      </div>
      <div className="course-info">
        <span className={`course-category ${course.color}`}>
          <Icon size={13} />
          {course.tag}
        </span>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="course-meta">
          <span>
            {course.lessons.length} 节课<span className="dot-separator">·</span>
            {isGraded ? 'L0–L5 分级' : course.level ? '认识与启蒙' : '零基础友好'}
          </span>
          <span className="card-arrow">
            <ArrowRight size={16} />
          </span>
        </div>
        <div className="course-progress">
          <span style={{ width: `${Math.round((count / course.lessons.length) * 100)}%` }} />
        </div>
        <div className="course-progress-caption">
          <span>{count ? `已完成 ${count} 节` : '从这里开始'}</span>
          <span>{Math.round((count / course.lessons.length) * 100)}%</span>
        </div>
      </div>
    </button>
  );
}

function stepTitle(step: NextStep | undefined, prefix: string) {
  if (!step) return `${prefix}：先通过主线当前阶段`;
  if (step.kind === 'lesson') return `${prefix}：${findLesson(step.lesson)?.title ?? '下一课'}`;
  if (step.kind === 'test') return `${prefix}：${stageLabel(step.stage)} 阶段测验`;
  if (step.kind === 'portfolio') return `${prefix}：L5 结业作品集`;
  return `${prefix}：${stageLabel(step.stage)} 课程编写中`;
}

function Overview({ go, onSettings }: { go: Go; onSettings: () => void }) {
  const { progress } = useLearning();
  const date = localDate();
  const today = progress.days[date] ?? { seconds: 0, lessons: 0, exercises: 0 };
  const due = reviewSchedule(progress).filter(entry => entry.due <= date).length;
  const coreStep = nextStep(progress, 'core');
  const instrumentLine = progress.instrument ? findLine(progress.instrument) : undefined;
  const instrumentStep = instrumentLine ? nextStep(progress, instrumentLine.id) : undefined;
  const instrumentComplete = !!instrumentLine && stagePassed(progress, instrumentLine.id, 5);
  const heroStep = [coreStep, instrumentStep].find(step => step && step.kind !== 'waiting');
  const heroLesson = heroStep?.kind === 'lesson' ? findLesson(heroStep.lesson) : undefined;
  const totalSeconds = Object.values(progress.days).reduce((sum, day) => sum + day.seconds, 0);
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const tasks = [
    {
      title: coreStep ? stepTitle(coreStep, '主线') : '主线：L5 已完成',
      detail: coreStep ? `音乐素养主线 · ${stageLabel(coreStep.stage)}` : '音乐素养主线',
      done: !coreStep || (coreStep.kind === 'lesson' && today.lessons > 0),
      path: coreStep ? stepPath(coreStep) : '/path/core',
    },
    instrumentLine
      ? {
          title: instrumentComplete
            ? `${instrumentLine.name}：L5 已结业`
            : stepTitle(instrumentStep, instrumentLine.name),
          detail: instrumentStep ? `我的乐器 · ${stageLabel(instrumentStep.stage)}` : '我的乐器',
          done: instrumentComplete,
          path: instrumentStep ? stepPath(instrumentStep) : `/path/${instrumentLine.id}`,
        }
      : {
          title: '选一件乐器同行',
          detail: '九条 L0–L5 乐器路线，挑选一件和主线一起学',
          done: false,
          path: '/choose',
        },
    { title: '听一听，两个音有多远', detail: '听觉训练 · 音程听辨', done: today.exercises > 0, path: '/practice/ear' },
    {
      title: '错题复习',
      detail: due ? `今日 ${due} 道到期错题` : '今天暂无到期错题',
      done: due === 0,
      path: '/review',
    },
  ];
  return (
    <>
      <div className="page-intro">
        <div>
          <div className="greeting">
            <span className="sun-mark">✳</span>
            {greeting}，爱音乐的你
          </div>
          <h1>
            让音乐，成为日常<span className="heading-dot">。</span>
          </h1>
          <p>不必急于抵达，每一个小小的练习，都在让你更靠近音乐。</p>
        </div>
        <span className="intro-note">
          <Music2 size={16} />按 Ctrl + K 可秒搜任意课程、乐器或工具
        </span>
      </div>
      {progress.completed.length === 0 && (
        <Suspense fallback={null}>
          <StarterPlayCard go={go} />
        </Suspense>
      )}
      <div className="hero-grid">
        <section className="hero-card">
          <div className="hero-copy">
            <span className="hero-kicker">
              <span />
              YOUR MUSICAL JOURNEY
            </span>
            <h2>
              从第一颗音符，
              <br />
              听见更多可能。
            </h2>
            <p>
              把好奇交给耳朵，把旋律交给指尖。
              <br />
              你的音乐旅程，就从这一刻开始。
            </p>
            <button className="button dark" onClick={() => go(heroStep ? stepPath(heroStep) : '/path')}>
              <Play size={14} fill="currentColor" />
              {!heroStep
                ? '查看学习路线'
                : heroStep.kind === 'test'
                  ? '参加阶段测验'
                  : heroStep.kind === 'portfolio'
                    ? '完成结业作品集'
                    : progress.completed.length
                      ? '继续我的学习'
                      : '开始学习'}
              <ArrowRight size={16} />
            </button>
            <div className="hero-caption">
              <span className="tiny-badge">
                <Music2 size={10} />
              </span>
              {heroStep
                ? `${stageLabel(heroStep.stage)} · ${heroLesson?.title ?? (heroStep.kind === 'portfolio' ? '结业作品集' : '阶段测验')}`
                : '音乐素养主线已完成'}
            </div>
          </div>
          <div className="hero-visual">
            <span className="hero-orbit orbit-one" />
            <span className="hero-orbit orbit-two" />
            <CourseArt track="piano" hero />
            <span className="floating-note note-one">♪</span>
            <span className="floating-note note-two">♫</span>
            <span className="hero-visual-label">ONE NOTE AT A TIME</span>
          </div>
        </section>
        <section className="daily-card">
          <div className="section-top">
            <h3>今天的小目标</h3>
            <button className="icon-button" aria-label="调整每日学习目标" onClick={onSettings}>
              <Settings2 size={16} />
            </button>
          </div>
          <div className="daily-ring-row">
            <GoalRing percent={(today.seconds / (progress.dailyGoal * 60)) * 100} />
            <div>
              <strong>
                {Math.floor(today.seconds / 60)}
                <span> / {progress.dailyGoal} 分钟</span>
              </strong>
              <p>{today.seconds ? '一点一滴，都会被记住。' : '给音乐一点时间。'}</p>
            </div>
          </div>
          <div className="daily-tasks">
            {tasks.map(task => (
              <button key={task.title} onClick={() => go(task.path)}>
                <span className={`task-check ${task.done ? 'checked' : ''}`}>{task.done && <Check size={11} />}</span>
                <span>
                  <strong>{task.title}</strong>
                  <small>{task.detail}</small>
                </span>
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className="section-block">
        <div className="section-title">
          <div>
            <h2>让练习，轻一点</h2>
            <p>不用准备好一切，打开就能练。</p>
          </div>
          <button className="text-button" onClick={() => go('/practice')}>
            进入练习室
            <ArrowRight size={15} />
          </button>
        </div>
        <div className="quick-tools">
          {[
            {
              id: 'repertoire',
              title: '完整曲目慢练',
              desc: '挑一首经典曲，慢速并循环攻克难点小节',
              icon: Music2,
              color: 'sage',
              tag: 'A–B 循环练曲',
            },
            {
              id: 'compose',
              title: '简谱写谱台',
              desc: '点选音符与和弦，0 延迟生成五线谱并导出',
              icon: Sparkles,
              color: 'peach',
              tag: '写第一段旋律',
            },
            {
              id: 'piano',
              title: '指尖上的钢琴',
              desc: '随时弹奏，零延迟发声让灵感落地',
              icon: Piano,
              color: 'lavender',
              tag: '随心弹一弹',
            },
          ].map(tool => (
            <button key={tool.id} className="quick-tool" onClick={() => go(`/practice/${tool.id}`)}>
              <span className={`tool-icon ${tool.color}`}>
                <tool.icon size={24} strokeWidth={1.5} />
              </span>
              <span className="quick-tool-copy">
                <strong>{tool.title}</strong>
                <small>{tool.desc}</small>
                <em>
                  {tool.tag}
                  <ArrowRight size={12} />
                </em>
              </span>
            </button>
          ))}
        </div>
      </section>
      <Suspense fallback={null}>
        <HomeGlossarySection go={go} />
      </Suspense>
      <section className="section-block">
        <div className="section-title">
          <div>
            <h2>探索你的音乐世界</h2>
            <p>从感兴趣的地方开始，找到适合自己的学习节奏。</p>
          </div>
          <button className="text-button" onClick={() => go('/courses')}>
            全部课程
            <ArrowRight size={15} />
          </button>
        </div>
        <div className="course-grid">
          {courses.slice(0, 4).map(course => (
            <CourseCard key={course.id} course={course} onOpen={() => go(`/courses/${course.id}`)} />
          ))}
        </div>
      </section>
      <section className="heritage-invitation">
        <div>
          <span className="eyebrow">THE SOUNDS OF CHINA</span>
          <h2>你感兴趣的国乐，在这里。</h2>
          <p>
            {courses.filter(course => course.traditional).length}{' '}
            种代表乐器，从古琴、琵琶到各地民族乐器，慢慢听，慢慢认识。
          </p>
        </div>
        <button className="button dark" onClick={() => go('/traditional')}>
          走进中国传统乐器
          <ArrowRight size={16} />
        </button>
      </section>
      <section className="world-invitation">
        <Globe2 size={28} strokeWidth={1.2} />
        <div>
          <h2>先找到喜欢的声音，再选一件适合的乐器。</h2>
          <p>30 秒问答推荐，或按音色、扰民程度、便携性并排比较。</p>
        </div>
        <button className="text-button" onClick={() => go('/choose')}>
          选适合的乐器
          <ArrowRight size={16} />
        </button>
      </section>
      <div className="bottom-grid">
        <section className="daily-note">
          <div className="note-heading">
            <Sparkles size={16} />
            <span>每天懂一点音乐</span>
          </div>
          <h3>为什么 E 和 F 之间没有黑键？</h3>
          <p>因为它们已经相隔一个半音——键盘上最小的相邻距离。B 和 C 也是如此。</p>
          <button className="text-button" onClick={() => go('/lesson/theory-3')}>
            听听看，理解音阶的秘密
            <ArrowRight size={14} />
          </button>
          <span className="note-decoration">♮</span>
        </section>
        <section className="journey-note">
          <div className="note-heading">
            <TrendingUp size={16} />
            <span>每一步，都算数</span>
          </div>
          <div className="mini-stats">
            <div>
              <strong>
                {progress.completed.filter(id => !!findLesson(id)).length}
                <small>节</small>
              </strong>
              <span>已完成课程</span>
            </div>
            <div>
              <strong>
                {Math.floor(totalSeconds / 60)}
                <small>分钟</small>
              </strong>
              <span>累计练习</span>
            </div>
            <div>
              <strong>
                {streak(progress)}
                <small>天</small>
              </strong>
              <span>连续学习</span>
            </div>
          </div>
          <button className="text-button" onClick={() => go('/progress')}>
            看看我的音乐足迹
            <ArrowRight size={14} />
          </button>
        </section>
      </div>
      <footer className="page-footer">
        <span>音序 YINXU</span>
        <span>每一段旋律，都值得一个开始。</span>
        <span>MADE FOR YOUR MUSICAL EVERYDAY</span>
      </footer>
    </>
  );
}

function CourseLessonList({
  course,
  completedSet,
  go,
}: {
  course: CourseMeta;
  completedSet: ReadonlySet<string>;
  go: Go;
}) {
  const { lessonIntros } = use(loadLessonIntros());
  return (
    <div className="lesson-list">
      {course.lessons.map((lesson, index) => (
        <button key={lesson.id} onClick={() => go(`/lesson/${lesson.id}`)}>
          <span className={`lesson-number ${completedSet.has(lesson.id) ? 'complete' : ''}`}>
            {completedSet.has(lesson.id) ? <Check size={18} /> : String(index + 1).padStart(2, '0')}
          </span>
          <span className="lesson-title">
            <strong>{lesson.title}</strong>
            <small>{lessonIntros[lesson.id] ?? ''}</small>
          </span>
          <span className="lesson-duration">
            <Clock3 size={13} />
            {lesson.minutes} 分钟
          </span>
          <ChevronRight size={18} />
        </button>
      ))}
    </div>
  );
}

function CoursesPage({
  go,
  query,
  setQuery,
  course,
}: {
  go: Go;
  query: string;
  setQuery: (value: string) => void;
  course?: CourseMeta;
}) {
  const { completedSet } = useLearning();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useCatalogPage([query, filter]);
  if (course) {
    const graded = isGradedInstrument(course.id);
    const mainLine = course.id === 'theory' || course.id === 'ear';
    const completed = course.lessons.filter(lesson => completedSet.has(lesson.id)).length;
    const next = course.lessons.find(lesson => !completedSet.has(lesson.id)) ?? course.lessons[0];
    return (
      <>
        <button
          className="text-button back-button"
          onClick={() =>
            go(course.traditional ? '/traditional' : course.family !== 'foundation' ? '/world' : '/courses')
          }
        >
          <ArrowLeft size={15} />
          {course.traditional ? '返回中国传统乐器' : course.family !== 'foundation' ? '返回世界乐器' : '返回全部课程'}
        </button>
        <div className={`course-banner ${course.color}`}>
          <div>
            <span className="eyebrow">{course.english}</span>
            <h1>{course.title}</h1>
            <p>{course.description}</p>
            <div className="banner-meta">
              <span>
                <BookOpen size={15} />
                {course.lessons.length} 节
                {graded ? ' L0–L5 分级课' : mainLine ? ' L0–L5 主线课' : course.level ? '认识与启蒙课' : '入门课'}
              </span>
              <span>
                <Clock3 size={15} />约 {course.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)} 分钟
              </span>
              <span>
                <Check size={15} />
                已完成 {completed} 节
              </span>
            </div>
            <button
              className="button dark"
              onClick={() => go(graded ? `/path/${course.id}` : mainLine ? '/path/core' : `/lesson/${next.id}`)}
            >
              <Play size={15} />
              {graded || mainLine ? '打开分级学习路线' : completed ? '继续学习' : '开始这条路线'}
            </button>
          </div>
          <Suspense fallback={<CourseArt track={course.id} />}>
            <CourseVisual track={course.id} />
          </Suspense>
        </div>
        <InstrumentCharacter course={course} />
        {course.level && !graded && (
          <div className="gentle-tip">
            <BookOpen size={20} />
            <div>
              <strong>{course.level}</strong>
              <p>先学结构与发声，再做观察、慢练和听赏任务。实物指法、定弦与高级技法需结合具体形制继续学习。</p>
            </div>
          </div>
        )}
        <section className="section-block">
          <div className="section-title">
            <div>
              <h2>一步一步，慢慢来</h2>
              <p>建议按顺序学习，也可以选择你感兴趣的一课。</p>
            </div>
            <span className="pill">
              {completed} / {course.lessons.length} 已完成
            </span>
          </div>
          <Suspense fallback={loading}>
            <CourseLessonList course={course} completedSet={completedSet} go={go} />
          </Suspense>
        </section>
      </>
    );
  }
  const matches = filterCourses(query, filter);
  const pages = Math.max(1, Math.ceil(matches.length / 12));
  const current = Math.min(page, pages);
  return (
    <>
      <div className="page-intro">
        <div>
          <span className="eyebrow">A WORLD WAITING TO BE HEARD</span>
          <h1>从好奇，走向热爱。</h1>
          <p>
            {courses.length} 条学习路线 · {allLessons.length} 节基础与启蒙课，选一种你想靠近的声音。
          </p>
        </div>
        <label className="heritage-search">
          <Search size={17} />
          <input
            type="text"
            aria-label="筛选学习路线与乐器课程"
            placeholder="搜课程、乐器或英文名…"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
          {query && (
            <button type="button" className="icon-button" aria-label="清空课程搜索" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </label>
      </div>
      <div className="filter-bar">
        <div className="filter-tabs">
          {courseFamilies.map(item => (
            <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>
              {item.tag}
            </button>
          ))}
        </div>
        {query && (
          <button className="text-button" onClick={() => setQuery('')}>
            清除搜索
            <X size={13} />
          </button>
        )}
      </div>
      {query && (
        <p className="muted search-summary">
          “{query}” 的搜索结果 · {matches.length} 条学习路线
        </p>
      )}
      <div className="course-grid course-page-grid">
        {matches.slice((current - 1) * 12, current * 12).map(item => (
          <CourseCard key={item.id} course={item} onOpen={() => go(`/courses/${item.id}`)} />
        ))}
      </div>
      <CatalogPager
        page={current}
        pages={pages}
        onChange={value => {
          setPage(value);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />
      {!matches.length && (
        <div className="empty-state">
          <Search size={32} />
          <h3>还没有找到相关课程</h3>
          <p>试试“钢琴”“节奏”“和弦”或按 Ctrl + K 全局搜索具体课节。</p>
          <button
            className="button outline"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            查看全部课程
          </button>
        </div>
      )}
      <div className="gentle-tip">
        <CircleHelp size={20} />
        <div>
          <strong>不知道从哪里开始？</strong>
          <p>按“音乐素养主线 + 一件乐器”的学习路线走：从 L0 启蒙开始，学完一个阶段、通过测验再往上。</p>
        </div>
        <button className="text-button" onClick={() => go('/path')}>
          查看学习路线
          <ArrowRight size={15} />
        </button>
      </div>
    </>
  );
}

function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { progress, update } = useLearning();
  return (
    <Dialog title="你的学习节奏" onClose={onClose} className="settings-dialog">
      <div className="settings-symbol">
        <SlidersHorizontal size={27} />
      </div>
      <span className="eyebrow">MAKE IT YOUR OWN</span>
      <h2>找到舒服的学习节奏</h2>
      <p className="muted">少一点压力，多一点每天都想打开的期待。</p>
      <section>
        <h3>每天，留给音乐多久？</h3>
        <div className="goal-options">
          {[10, 15, 20, 30].map(value => (
            <button
              className={progress.dailyGoal === value ? 'selected' : ''}
              key={value}
              onClick={() => update(state => ({ ...state, dailyGoal: value }))}
            >
              {value}
              <small>分钟</small>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>参考音量</h3>
        <label className="volume-range">
          <Volume2 size={18} />
          <input
            aria-label="参考音量"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={progress.volume}
            onChange={event => update(state => ({ ...state, volume: Number(event.target.value) }))}
          />
          <span>{Math.round(progress.volume * 100)}%</span>
        </label>
      </section>
      <div className="settings-note">目标和音量会保存在这个浏览器中，可随时调整。</div>
      <button className="button primary" onClick={onClose}>
        就按这个节奏来
        <Check size={16} />
      </button>
    </Dialog>
  );
}

function Shell() {
  const { route, go: navigate } = useRoute();
  const { progress, update } = useLearning();
  const [query, setQuery] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const lesson = route.startsWith('/lesson/') ? findLesson(route.split('/')[2]) : undefined;
  const course = route.startsWith('/courses/')
    ? findCourse(route.split('/')[2])
    : lesson
      ? lessonCourse(lesson.id)
      : undefined;
  const base =
    lesson || course
      ? course?.traditional
        ? 'traditional'
        : course?.family !== 'foundation'
          ? 'world'
          : 'courses'
      : route.split('/')[1];
  const activePage = navItems.some(item => item.id === base) ? base : 'overview';
  const today = localDate();
  const todaySeconds = progress.days[today]?.seconds ?? 0;
  const dueReviews = reviewSchedule(progress).filter(entry => entry.due <= today).length;

  useEffect(() => {
    document.title = `${lesson?.title ?? navItems.find(item => item.id === activePage)?.title ?? '音序'} · 音序音乐学习`;
  }, [activePage, lesson]);

  useEffect(() => {
    const closeMenu = () => setMobileMenu(false);
    window.addEventListener('hashchange', closeMenu);
    return () => window.removeEventListener('hashchange', closeMenu);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(open => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const initialLastLesson = useRef(progress.lastLesson);
  useEffect(() => {
    // Warm up the chunk of the lesson the learner opened last (or the first main-line lesson).
    const timer = setTimeout(() => void preloadLesson(initialLastLesson.current ?? 'rh0-01'), 2000);
    return () => clearTimeout(timer);
  }, []);

  function go(path: string) {
    setMobileMenu(false);
    const nextBase = path.split('/')[1];
    if (nextBase && nextBase !== base) setQuery('');
    navigate(path);
  }

  // Full-screen Focus Mode when reading a lesson (no cramped modal dialog, full viewport + left-prose/right-widget split).
  if (lesson) {
    return (
      <>
        <LoadBoundary resetKey={lesson.id} className="lesson-opening">
          <LessonReader key={lesson.id} id={lesson.id} go={go} />
        </LoadBoundary>
        {paletteOpen && (
          <Suspense fallback={null}>
            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onSelect={go} />
          </Suspense>
        )}
      </>
    );
  }

  const date = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  return (
    <div className="app-layout">
      <a
        className="skip-link"
        href="#main-content"
        onClick={event => {
          event.preventDefault();
          const main = document.getElementById('main-content');
          main?.focus();
          main?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }}
      >
        跳到主要内容
      </a>
      {mobileMenu && <button className="mobile-backdrop" aria-label="关闭导航" onClick={() => setMobileMenu(false)} />}
      <aside className={`sidebar ${mobileMenu ? 'mobile-open' : ''}`}>
        <button className="brand" aria-label="音序首页" onClick={() => go('/overview')}>
          <span className="brand-icon">
            <BrandMark />
          </span>
          <span>
            音序<small>YINXU MUSIC</small>
          </span>
        </button>
        <nav aria-label="主导航">
          {navGroups.map(group => (
            <div className="sidebar-group" key={group.label}>
              <div className="sidebar-label">{group.label}</div>
              {group.items.map(item => (
                <button
                  key={item.id}
                  className={activePage === item.id ? 'active' : ''}
                  aria-current={activePage === item.id ? 'page' : undefined}
                  onClick={() => go(`/${item.id}`)}
                >
                  <item.icon size={19} strokeWidth={1.7} />
                  {item.title}
                  {item.id === 'review' && dueReviews > 0 && <span className="nav-badge">{dueReviews}</span>}
                  {activePage === item.id && <span className="nav-active-dot" />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-quote">
            <span>“</span>
            <p>
              音乐不必赶路，
              <br />
              每一拍都有进步。
            </p>
            <Music2 size={27} strokeWidth={1} />
          </div>
          <button className="sidebar-goal" onClick={() => setSettings(true)}>
            <GoalRing small percent={(todaySeconds / (progress.dailyGoal * 60)) * 100} />
            <span>
              <strong>每天一点音乐</strong>
              <small>
                今日 {Math.floor(todaySeconds / 60)} / {progress.dailyGoal} 分钟
              </small>
            </span>
            <ChevronRight size={14} />
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu-button"
              aria-label="展开导航"
              onClick={() => setMobileMenu(value => !value)}
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb-root">我的音乐空间</span>
            <ChevronRight size={12} />
            <strong>{navItems.find(item => item.id === activePage)?.title}</strong>
          </div>
          <div className="topbar-right">
            <button
              type="button"
              className="search-box search-trigger"
              aria-label="打开全局搜索（Ctrl+K）"
              onClick={() => setPaletteOpen(true)}
            >
              <Search size={16} />
              <span>搜课、乐器、曲目或工具…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <label className="quick-volume topbar-volume" aria-label="快捷参考音量">
              <button
                type="button"
                className="icon-button"
                aria-label={progress.volume === 0 ? '取消静音' : '静音'}
                onClick={() => update(state => ({ ...state, volume: state.volume === 0 ? 0.6 : 0 }))}
              >
                {progress.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                aria-label="参考音量"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={progress.volume}
                onChange={event => update(state => ({ ...state, volume: Number(event.target.value) }))}
              />
            </label>
            <button className="icon-button settings-button" aria-label="学习设置" onClick={() => setSettings(true)}>
              <Settings2 size={19} />
            </button>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          <LoadBoundary resetKey={route}>
            <div className="date-line">
              <span className="status-dot" />
              属于你的音乐时间<span>{date}</span>
            </div>
            {activePage === 'overview' ? (
              <Overview go={go} onSettings={() => setSettings(true)} />
            ) : activePage === 'path' ? (
              <PathPage go={go} route={route} />
            ) : activePage === 'courses' ? (
              <CoursesPage go={go} query={query} setQuery={setQuery} course={course} />
            ) : activePage === 'traditional' ? (
              course ? (
                <CoursesPage go={go} query={query} setQuery={setQuery} course={course} />
              ) : (
                <TraditionalPage go={go} query={query} setQuery={setQuery} />
              )
            ) : activePage === 'world' ? (
              course ? (
                <CoursesPage go={go} query={query} setQuery={setQuery} course={course} />
              ) : (
                <WorldPage go={go} query={query} setQuery={setQuery} />
              )
            ) : activePage === 'choose' ? (
              <InstrumentChooser go={go} query={query} setQuery={setQuery} />
            ) : activePage === 'practice' ? (
              <PracticePage go={go} tool={route.split('/')[2] ?? 'repertoire'} />
            ) : activePage === 'glossary' ? (
              <GlossaryPage go={go} focusId={route.split('/')[2]} />
            ) : activePage === 'review' ? (
              <ReviewPage go={go} />
            ) : (
              <ProgressPage go={go} />
            )}
          </LoadBoundary>
        </main>
      </div>
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onSelect={go} />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <LearningProvider>
      <Shell />
    </LearningProvider>
  );
}
