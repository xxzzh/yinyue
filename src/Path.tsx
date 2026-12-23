import { use, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleHelp,
  Flag,
  Lock,
  PenLine,
  RotateCcw,
  Route,
  Trophy,
} from 'lucide-react';
import { findLesson, loadLessonIntros } from './course-index';
import { Dialog } from './Dialog';
import { useLearning, useStudyClock } from './learning';
import { passStageTest, portfolioItemIds, recordPlacement } from './progress';
import type { PortfolioItem } from './progress';
import { stableHash } from './catalog-quiz';
import { findStageTest, instrumentPlans, passMark, stageTests } from './curriculum-content';
import { instrumentLessonPlans } from './instrument-lesson-plans';
import {
  corePortfolioPath,
  findLine,
  isPortfolioStage,
  lines,
  nextStep,
  plannedSize,
  publishedLessons,
  STAGES,
  stageLabel,
  stages,
  stageStatus,
  testFor,
  unitsOf,
  unlockHint,
} from './curriculum';
import type { LineId, Question, Stage, StageStatus, StageTest } from './curriculum';
import { isSecondBatchLine } from './second-batch-order';

type Go = (path: string) => void;

/** Working titles of an instrument stage's unwritten lessons; a count stands in for any that lack a title. */
function plannedTitles(line: LineId, stage: Stage, count = 0) {
  if (!count || line === 'core') return [];
  const titles = (instrumentLessonPlans[line]?.[stage] ?? []).slice(0, count);
  return titles.length < count ? [...titles, `另有 ${count - titles.length} 节课程规划中`] : titles;
}

const statusText: Record<StageStatus, string> = {
  passed: '已通过',
  placed: '定级通过',
  open: '学习中',
  locked: '未解锁',
};

export function PathPage({ go, route }: { go: Go; route: string }) {
  const { progress, update } = useLearning();
  const [, , section, detail] = route.split('/');
  const test = section === 'test' ? findStageTest(detail ?? '') : undefined;
  const placement = section === 'placement';
  const portfolio = route === corePortfolioPath;
  const line: LineId = test?.line ?? (placement ? 'core' : (findLine(section ?? '')?.id ?? 'core'));
  const info = findLine(line)!;
  const step = nextStep(progress, line);
  const fresh = !progress.placement && !progress.passedTests.length;
  return (
    <>
      <div className="page-intro">
        <div>
          <span className="eyebrow">FROM FIRST NOTE TO MASTERY</span>
          <h1>从第一个音，走到属于你的音乐。</h1>
          <p>沿音乐素养主线和所选乐器逐阶学习。主线 L5 用个人作品集结业。</p>
        </div>
      </div>
      {fresh && (
        <div className="gentle-tip path-placement-tip">
          <CircleHelp size={20} />
          <div>
            <strong>已经学过一些音乐？</strong>
            <p>做一次定级测验，答对就跳过已经会的阶段；完全零基础可以直接从 L0 开始。</p>
          </div>
          <button className="text-button" onClick={() => go('/path/placement')}>
            做定级测验
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      <div className="filter-bar">
        <div className="filter-tabs" role="tablist" aria-label="学习线">
          {lines.map(item => (
            <button
              key={item.id}
              role="tab"
              aria-selected={item.id === line}
              className={item.id === line ? 'active' : ''}
              onClick={() => go(`/path/${item.id}`)}
            >
              {item.id === 'core' ? '主线 · 音乐素养' : item.name}
              {progress.instrument === item.id && <span className="line-mine">我的乐器</span>}
            </button>
          ))}
        </div>
      </div>
      <section className="line-header">
        <div>
          <span className="eyebrow">{info.english}</span>
          <h2>{info.name}</h2>
          <p>{info.description}</p>
        </div>
        {line !== 'core' &&
          (progress.instrument === line ? (
            <span className="pill">
              <Check size={13} />
              我的乐器
            </span>
          ) : (
            <button className="button outline small" onClick={() => update(state => ({ ...state, instrument: line }))}>
              设为我的乐器
            </button>
          ))}
      </section>
      <div className="stage-list">
        {STAGES.map(stage => (
          <StageCard key={`${line}-${stage}`} line={line} stage={stage} current={step?.stage === stage} go={go} />
        ))}
      </div>
      <div className="gentle-tip">
        <Route size={20} />
        <div>
          <strong>学习路线与课程目录</strong>
          <p>
            学习路线按阶段推荐并解锁课程。“探索课程”和各乐器目录可随时查阅。L5 乐器关卡由学习者回听自己的录音后自评。
          </p>
        </div>
      </div>
      {test && <StageTestDialog key={test.id} test={test} go={go} />}
      {placement && <PlacementDialog go={go} />}
      {portfolio && <PortfolioDialog go={go} />}
    </>
  );
}

function StageCard({ line, stage, current, go }: { line: LineId; stage: Stage; current: boolean; go: Go }) {
  const { progress } = useLearning();
  const { lessonIntros } = use(loadLessonIntros());
  const info = stages[stage];
  const status = stageStatus(progress, line, stage);
  const published = publishedLessons(line, stage);
  const done = published.filter(id => progress.completed.includes(id)).length;
  const indexed = testFor(line, stage);
  const test = indexed && findStageTest(indexed.id);
  const plan = line === 'core' ? undefined : instrumentPlans[line][stage];
  const secondBatch = isSecondBatchLine(line);
  let number = 0;
  return (
    <details className={`stage-card ${status}${current ? ' current' : ''}`} open={current}>
      <summary>
        <span className="stage-badge">L{stage}</span>
        <span className="stage-heading">
          <strong>
            {info.name} · {info.title}
          </strong>
          <small>{plan ? plan.technique : info.goal}</small>
        </span>
        <span className={`stage-status ${status}`}>
          {status === 'locked' ? <Lock size={11} /> : status === 'open' ? null : <Check size={11} />}
          {current && status === 'open' ? '当前阶段' : statusText[status]}
        </span>
        <ChevronRight className="stage-chevron" size={16} />
      </summary>
      <div className="stage-body">
        <div className="stage-meta">
          <span>
            已上线 {published.length} / 规划 {plannedSize(line, stage)} 节
          </span>
          <span>已完成 {done} 节</span>
          {!secondBatch && <span>参考水平：{info.level}</span>}
          {!secondBatch && <span>建议：{info.duration}</span>}
        </div>
        {status === 'locked' && (
          <p className="stage-lock">
            <Lock size={13} />
            {unlockHint(line, stage)}
          </p>
        )}
        {plan && plan.repertoire !== '—' && <p className="stage-repertoire">曲目方向：{plan.repertoire}</p>}
        {unitsOf(line, stage).map(unit => (
          <div className="stage-unit" key={unit.id}>
            {line === 'core' && <h3>{unit.title}</h3>}
            <div className="lesson-list stage-lessons">
              {unit.items.map(item => {
                number++;
                const label = String(number).padStart(2, '0');
                if ('plan' in item)
                  return (
                    <div className="planned-row" key={item.plan}>
                      <span className="lesson-number">{label}</span>
                      <span className="lesson-title">
                        <strong>{item.plan}</strong>
                      </span>
                      <span className="planned-tag">
                        <PenLine size={11} />
                        编写中
                      </span>
                    </div>
                  );
                const lesson = findLesson(item.lesson)!;
                const complete = progress.completed.includes(lesson.id);
                return (
                  <button key={lesson.id} disabled={status === 'locked'} onClick={() => go(`/lesson/${lesson.id}`)}>
                    <span className={`lesson-number ${complete ? 'complete' : ''}`}>
                      {complete ? <Check size={18} /> : label}
                    </span>
                    <span className="lesson-title">
                      <strong>{lesson.title}</strong>
                      <small>{lessonIntros[lesson.id] ?? ''}</small>
                    </span>
                    {status === 'locked' ? <Lock size={16} /> : <ChevronRight size={18} />}
                  </button>
                );
              })}
              {plannedTitles(unit.line, unit.stage, unit.extraPlanned).map(title => {
                number++;
                return (
                  <div className="planned-row" key={title}>
                    <span className="lesson-number">{String(number).padStart(2, '0')}</span>
                    <span className="lesson-title">
                      <strong>{title}</strong>
                    </span>
                    <span className="planned-tag">
                      <PenLine size={11} />
                      编写中
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {isPortfolioStage(line, stage) ? (
          <div className="stage-test-row">
            <Flag size={18} />
            <span>
              <strong>{status === 'passed' ? '作品集已完成' : '结业作品集'}</strong>
              <small>学完 30 节课程，并自行核对独奏会录音、原创作品和作品分析。</small>
            </span>
            <button className="button dark small" disabled={status === 'locked'} onClick={() => go(corePortfolioPath)}>
              {status === 'passed' ? '查看作品集' : '作品集自评'}
            </button>
          </div>
        ) : test ? (
          <div className="stage-test-row">
            <Flag size={18} />
            <span>
              <strong>{progress.passedTests.includes(test.id) ? '已通过阶段测验' : '阶段测验'}</strong>
              <small>
                共 {test.questions.length} 题，答对 {passMark(test)} 题通过。可以随时参加，通过后解锁下一阶段。
              </small>
            </span>
            <button
              className="button dark small"
              disabled={status === 'locked'}
              onClick={() => go(`/path/test/${test.id}`)}
            >
              {progress.passedTests.includes(test.id) ? '重新测验' : '开始测验'}
            </button>
          </div>
        ) : (
          <p className="stage-note">
            {published.length === 0
              ? '本阶段的课程仍在编写中。'
              : stage === 0
                ? '学完本阶段全部课程即可通过。'
                : stage === 5
                  ? '学完本阶段全部课程，并在最后一课记录录音自评即可结业。'
                  : secondBatch
                    ? '学完本阶段全部课程，并在最后一课记录录音自评。'
                    : '本阶段最后一课是关卡，学完本阶段全部课程即可通过。'}
          </p>
        )}
      </div>
    </details>
  );
}

const portfolioItems: Record<PortfolioItem, { title: string; criteria: string }> = {
  recital: {
    title: '独奏会曲目录音',
    criteria: '整理曲目顺序，留存一次连贯演出或排练的录音，并回听曲目衔接和音量。',
  },
  composition: {
    title: '原创作品的乐谱与录音',
    criteria: '留存同一版本的乐谱和录音，检查段落、速度及编制能否与录音对应。',
  },
  analysis: {
    title: '作品分析',
    criteria: '写明分析对象和参考版本，引用具体小节或时间点来支持自己的判断。',
  },
};

function PortfolioDialog({ go }: { go: Go }) {
  const { progress, update } = useLearning();
  const status = stageStatus(progress, 'core', 5);
  const lessons = publishedLessons('core', 5);
  const done = lessons.filter(id => progress.completed.includes(id)).length;
  const back = () => go('/path/core');
  return (
    <Dialog title="L5 结业作品集" onClose={back} className="quiz-dialog">
      <h2>L5 结业作品集</h2>
      {status === 'locked' ? (
        <p className="muted">{unlockHint('core', 5)}</p>
      ) : (
        <>
          <p className="muted">请自行保留乐谱、录音和文章。本站在学习记录里保存你勾选的结果。</p>
          <fieldset className="portfolio-checklist">
            <legend>作品集自评</legend>
            {portfolioItemIds.map(id => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={progress.portfolio.includes(id)}
                  onChange={event => {
                    const checked = event.currentTarget.checked;
                    update(state => ({
                      ...state,
                      portfolio: portfolioItemIds.filter(item =>
                        item === id ? checked : state.portfolio.includes(item),
                      ),
                    }));
                  }}
                />
                <span>
                  <strong>{portfolioItems[id].title}</strong>
                  <small>{portfolioItems[id].criteria}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <p role="status" className="portfolio-status">
            {status === 'passed'
              ? '音乐素养主线 L5 已完成'
              : `课程已完成 ${done} / ${lessons.length} 节，作品已确认 ${progress.portfolio.length} / ${portfolioItemIds.length} 项。`}
          </p>
        </>
      )}
      <button className="button primary" onClick={back}>
        返回学习路线
      </button>
    </Dialog>
  );
}

/** Shows one question at a time with immediate feedback; option order changes on every attempt. */
function QuizRunner({
  questions,
  attempt,
  onDone,
}: {
  questions: Question[];
  attempt: number;
  onDone: (wrong: Question[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [wrong, setWrong] = useState<Question[]>([]);
  const question = questions[index];
  const order = question.options
    .map((_, i) => i)
    .sort((a, b) => stableHash(`${attempt}:${question.id}:${a}`) - stableHash(`${attempt}:${question.id}:${b}`));
  const answered = chosen !== null;
  const correct = chosen === question.answer;
  function choose(option: number) {
    if (answered) return;
    setChosen(option);
    if (option !== question.answer) setWrong(list => [...list, question]);
  }
  function next() {
    if (index === questions.length - 1) {
      onDone(wrong);
      return;
    }
    setIndex(index + 1);
    setChosen(null);
  }
  return (
    <div className="quiz-runner">
      <div className="quiz-progress" aria-hidden="true">
        <span style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>
      <span className="eyebrow">
        第 {index + 1} / {questions.length} 题
      </span>
      <h3>{question.prompt}</h3>
      <div className="quiz-options">
        {order.map((option, i) => (
          <button
            key={option}
            className={
              answered && option === question.answer ? 'correct' : answered && option === chosen ? 'incorrect' : ''
            }
            disabled={answered}
            onClick={() => choose(option)}
          >
            <span>{String.fromCharCode(65 + i)}</span>
            {question.options[option]}
            {answered && option === question.answer && <Check size={16} />}
          </button>
        ))}
      </div>
      {answered && (
        <div className={`quiz-feedback ${correct ? 'success' : 'retry'}`} role="status">
          <strong>{correct ? '答对了！' : '这题答错了，看看为什么：'}</strong>
          <p>{question.explanation}</p>
        </div>
      )}
      <div className="quiz-runner-actions">
        <button className="button primary" disabled={!answered} onClick={next}>
          {index === questions.length - 1 ? '查看结果' : '下一题'}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function WrongList({ wrong }: { wrong: Question[] }) {
  if (!wrong.length) return null;
  return (
    <div className="quiz-review">
      <h3>需要再看看的题</h3>
      {wrong.map(item => (
        <div key={item.id}>
          <strong>{item.prompt}</strong>
          <p>
            正确答案：{item.options[item.answer]}。{item.explanation}
          </p>
        </div>
      ))}
    </div>
  );
}

function StageTestDialog({ test, go }: { test: StageTest; go: Go }) {
  const { progress, update } = useLearning();
  const [attempt, setAttempt] = useState(0);
  const [wrong, setWrong] = useState<Question[] | null>(null);
  const back = () => go(`/path/${test.line}`);
  const status = stageStatus(progress, test.line, test.stage);
  useStudyClock(status !== 'locked' && wrong === null);
  const score = wrong ? test.questions.length - wrong.length : 0;
  const passed = wrong !== null && score >= passMark(test);
  const following = (test.stage + 1) as Stage;
  return (
    <Dialog title={test.title} onClose={back} className="quiz-dialog">
      <span className="eyebrow">STAGE CHECK</span>
      <h2>{test.title}</h2>
      {status === 'locked' ? (
        <>
          <p className="muted">这个阶段还没有解锁。{unlockHint(test.line, test.stage)}</p>
          <button className="button primary" onClick={back}>
            返回学习路线
          </button>
        </>
      ) : wrong === null ? (
        <>
          <p className="muted">
            共 {test.questions.length} 题，答对 {passMark(test)} 题通过。每题答完会立即看到解析。
          </p>
          <QuizRunner
            key={attempt}
            questions={test.questions}
            attempt={attempt}
            onDone={list => {
              setWrong(list);
              if (test.questions.length - list.length >= passMark(test)) update(state => passStageTest(state, test.id));
            }}
          />
        </>
      ) : (
        <div className="quiz-result">
          <div className={`quiz-score ${passed ? 'pass' : 'retry'}`}>
            {passed ? <Trophy size={26} /> : <RotateCcw size={26} />}
            <strong>
              {score} / {test.questions.length}
            </strong>
            <span>
              {passed ? `通过！${stageLabel(test.stage)} 已完成` : `还差 ${passMark(test) - score} 题，复习后再试`}
            </span>
          </div>
          <WrongList wrong={wrong} />
          <div className="quiz-runner-actions">
            <button
              className="text-button"
              onClick={() => {
                setWrong(null);
                setAttempt(value => value + 1);
              }}
            >
              <RotateCcw size={14} />
              再测一次
            </button>
            <button
              className="button primary"
              onClick={passed && following <= 5 ? () => go(`/path/${test.line}`) : back}
            >
              {passed && following <= 5 ? `去 ${stageLabel(following)}` : '返回学习路线'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

const placementTests = stageTests.filter(test => test.line === 'core').sort((a, b) => a.stage - b.stage);

function PlacementDialog({ go }: { go: Go }) {
  const { update } = useLearning();
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ placed: number; wrong: Question[] } | null>(null);
  useStudyClock(started && result === null);
  const back = () => go('/path/core');
  const test = placementTests[round];
  function finishRound(wrong: Question[]) {
    const passed = test.questions.length - wrong.length >= passMark(test);
    if (passed && round < placementTests.length - 1) {
      setRound(round + 1);
      return;
    }
    const placed = passed ? round + 1 : round;
    setResult({ placed, wrong });
    update(state => recordPlacement(state, Math.max(placed, state.placement?.stage ?? 0)));
  }
  return (
    <Dialog title="定级测验" onClose={back} className="quiz-dialog">
      <span className="eyebrow">PLACEMENT</span>
      <h2>定级测验</h2>
      {!started ? (
        <>
          <p className="muted">
            从 L0 开始出题，每个阶段答对 80% 才进入下一阶段的题目；某一阶段没通过就停在那里。目前最高可定级到 L
            {placementTests.length}。进入 L5 后，学完课程并完成作品集即可结业。
          </p>
          <p className="muted">定级只跳过已经会的阶段，不会把课程标记为“已学完”。可以随时重新定级。</p>
          <button className="button primary" onClick={() => setStarted(true)}>
            开始定级
            <ArrowRight size={16} />
          </button>
        </>
      ) : result === null ? (
        <>
          <p className="muted">
            正在测：{stageLabel(test.stage)}（{round + 1} / {placementTests.length} 组）
          </p>
          <QuizRunner key={test.id} questions={test.questions} attempt={0} onDone={finishRound} />
        </>
      ) : (
        <div className="quiz-result">
          <div className="quiz-score pass">
            <Flag size={26} />
            <strong>从 {stageLabel(Math.min(result.placed, 5) as Stage)} 开始</strong>
            <span>
              {result.placed === 0
                ? '建议从启蒙阶段学起，基础打牢后会走得更快。'
                : `已跳过 L0${result.placed > 1 ? `–L${result.placed - 1}` : ''}。之前的定级结果如果更高，会保留较高的那个。`}
            </span>
          </div>
          <WrongList wrong={result.wrong} />
          <div className="quiz-runner-actions">
            <span />
            <button className="button primary" onClick={back}>
              去学习路线
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
