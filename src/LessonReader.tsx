import { lazy, Suspense, use, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Clock3, Sparkles, Volume2 } from 'lucide-react';
import { findLesson, lessonCourse, loadLesson, loadSources } from './course-index';
import type { QuizItem } from './data';
import { localDate } from './progress';
import { recordMistake, reviewQuestionId } from './review';
import { CourseArt } from './Art';
import { InstrumentImage } from './InstrumentImage';
import { instrumentImages } from './instrument-images';
import { useLearning, useStudyClock } from './learning';
import { Dialog } from './Dialog';
import { LoadBoundary } from './LoadBoundary';
import {
  corePortfolioPath,
  findLine,
  lessonPlace,
  publishedLessons,
  stageLabel,
  stages,
  stageUnlocked,
  testFor,
} from './curriculum';

const PianoTool = lazy(() => import('./Tools').then(m => ({ default: m.PianoTool })));
const GuitarTool = lazy(() => import('./Tools').then(m => ({ default: m.GuitarTool })));
const EarTool = lazy(() => import('./Tools').then(m => ({ default: m.EarTool })));
const RhythmTool = lazy(() => import('./Tools').then(m => ({ default: m.RhythmTool })));
const TheoryPlayer = lazy(() => import('./Tools').then(m => ({ default: m.TheoryPlayer })));
const DrumTool = lazy(() => import('./InstrumentTools').then(m => ({ default: m.DrumTool })));
const DrumExamplePlayer = lazy(() => import('./InstrumentTools').then(m => ({ default: m.DrumExamplePlayer })));
const InstrumentTool = lazy(() => import('./InstrumentTools').then(m => ({ default: m.InstrumentTool })));
const DiscoveryActivity = lazy(() => import('./Traditional').then(m => ({ default: m.DiscoveryActivity })));
const InstrumentFigure = lazy(() => import('./InstrumentFigure').then(m => ({ default: m.InstrumentFigure })));
const JianpuWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.JianpuWidget })));
const ListenWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.ListenWidget })));
const QuestionSound = lazy(() => import('./LessonWidgets').then(m => ({ default: m.QuestionSound })));
const PlayCheck = lazy(() => import('./LessonWidgets').then(m => ({ default: m.PlayCheck })));
const SightReading = lazy(() => import('./LessonWidgets').then(m => ({ default: m.SightReading })));
const TabWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.TabWidget })));
const PitchWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.PitchWidget })));
const RecordWidget = lazy(() => import('./LessonWidgets').then(m => ({ default: m.RecordWidget })));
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

function QuizBlock({
  questions,
  answers,
  reviewEnabled,
  onChoose,
}: {
  questions: QuizItem[];
  answers: (number | null)[];
  reviewEnabled: boolean;
  onChoose: (question: number, option: number) => void;
}) {
  return (
    <section className="lesson-quiz">
      <span className="eyebrow">A LITTLE CHECK-IN</span>
      <h2>{questions.length > 1 ? `理解了吗？试着回答这 ${questions.length} 个问题` : '理解了吗？试着回答一下'}</h2>
      {questions.map((item, q) => {
        const answer = answers[q];
        const correct = answer === item.answer;
        return (
          <div className="quiz-item" key={item.question}>
            <p>
              {questions.length > 1 && <span className="quiz-number">{q + 1}</span>}
              {item.question}
            </p>
            {item.listen && <QuestionSound seq={item.listen} />}
            <div className="quiz-options">
              {item.options.map((option, i) => (
                <button
                  className={answer === i ? (correct ? 'correct' : 'incorrect') : ''}
                  key={option}
                  onClick={() => onChoose(q, i)}
                  disabled={correct}
                >
                  <span>{String.fromCharCode(65 + i)}</span>
                  {option}
                  {answer === i && correct && <Check size={16} />}
                </button>
              ))}
            </div>
            {answer !== null && (
              <div className={`quiz-feedback ${correct ? 'success' : 'retry'}`} role="status">
                <strong>{correct ? '答对了！' : '再想一想，可以重新选择。'}</strong>
                {correct && <p>{item.explanation}</p>}
                {!correct && reviewEnabled && <p>已加入错题复习，明天可以再练。</p>}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** Reading links of the lesson's course, from a small module loaded on demand. */
function LessonSources({ courseId }: { courseId: string }) {
  const list = use(loadSources()).courseSources[courseId];
  if (!list?.length) return null;
  return (
    <section className="lesson-sources" aria-label="延伸阅读">
      {list.map(source => (
        <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
          <BookOpen size={12} />
          {source.title}
          <span aria-hidden="true"> ↗</span>
        </a>
      ))}
    </section>
  );
}

export function LessonReader({ id, go }: { id: string; go: (path: string) => void }) {
  const { progress, complete, notify, update } = useLearning();
  const lesson = use(loadLesson(id));
  const questions = [lesson.quiz, ...(lesson.more ?? [])];
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [activityRecorded, setActivityRecorded] = useState(false);
  const solved = answers.every((value, i) => value === questions[i].answer);
  const course = lessonCourse(lesson.id)!;
  const place = lessonPlace(lesson.id);
  const core = place?.line === 'core' ? place : undefined;
  const graded = place;
  const gradedLine = graded ? findLine(graded.line)! : undefined;
  const reviewEnabled = place !== undefined;
  const sequence = graded
    ? publishedLessons(graded.line, graded.stage).map(lessonId => findLesson(lessonId)!)
    : course.lessons;
  const index = sequence.findIndex(item => item.id === lesson.id);
  const home = graded ? `/path/${graded.line}` : `/courses/${course.id}`;
  const stageTest = core && testFor('core', core.stage);
  const testPending = !!stageTest && !progress.passedTests.includes(stageTest.id);
  const portfolioAvailable = core?.stage === 5 && stageUnlocked(progress, 'core', 5);
  const activityPending = !!lesson.activity?.required && !activityRecorded && !progress.completed.includes(lesson.id);
  const instrumentGraduation = place?.stage === 5 && place.line !== 'core' && !!lesson.activity?.required;
  const activity = (
    <DiscoveryActivity
      lesson={lesson}
      onRecord={lesson.activity?.required ? () => setActivityRecorded(true) : undefined}
    />
  );
  useStudyClock(true);
  function choose(questionIndex: number, option: number) {
    const question = questions[questionIndex];
    setAnswers(previous => previous.map((value, index) => (index === questionIndex ? option : value)));
    if (reviewEnabled && option !== question.answer) {
      const questionId = reviewQuestionId(lesson.id, question);
      const now = new Date();
      update(current => {
        const review = recordMistake(current.review, questionId, localDate(now), now.toISOString());
        return review === current.review ? current : { ...current, review };
      });
    }
  }
  function finish() {
    complete(lesson.id);
    notify('这一小步，已经记在你的音乐旅程里。');
    const next = sequence[index + 1];
    if (next) go(`/lesson/${next.id}`);
    else if (stageTest && testPending) go(`/path/test/${stageTest.id}`);
    else if (portfolioAvailable) go(corePortfolioPath);
    else if (instrumentGraduation) go(`/path/${place.line}`);
    else go(home);
  }
  return (
    <Dialog title={lesson.title} onClose={() => go(home)} className="lesson-dialog">
      <aside className={`reader-sidebar ${course.color}`}>
        <span className="eyebrow">{graded ? `${gradedLine!.english} · L${graded.stage}` : course.english}</span>
        <h3>
          {graded
            ? `${core ? '' : `${gradedLine!.name} · `}${stages[graded.stage].name} · ${stages[graded.stage].title}`
            : course.title}
        </h3>
        <CourseArt track={course.id} />
        <div className="reader-lesson-nav">
          {sequence.map((item, i) => (
            <button
              key={item.id}
              className={item.id === lesson.id ? 'current' : ''}
              onClick={() => go(`/lesson/${item.id}`)}
            >
              <span>{progress.completed.includes(item.id) ? <Check size={14} /> : String(i + 1).padStart(2, '0')}</span>
              {item.title}
            </button>
          ))}
        </div>
        <span className="reader-sidebar-foot">一步一步，就会听见不同。</span>
      </aside>
      <article className="lesson-article">
        <LoadBoundary resetKey={lesson.id}>
          <div className="reader-breadcrumb">
            {graded ? `${core ? '主线' : gradedLine!.name} · ${stageLabel(graded.stage)}` : course.tag}
            <ChevronRight size={12} />第 {index + 1} / {sequence.length} 课
          </div>
          <h1>{lesson.title}</h1>
          <div className="article-meta">
            <span>
              <Clock3 size={14} />
              建议 {lesson.minutes} 分钟
            </span>
            {place && (
              <span>
                {findLine(place.line)!.name} · {stageLabel(place.stage)}
              </span>
            )}
            <span>
              {progress.completed.includes(lesson.id) ? '已完成 · 复习中' : place ? '学习路线课程' : '零基础入门'}
            </span>
          </div>
          <p className="lesson-intro">{lesson.intro}</p>
          {instrumentImages[course.id] && (
            <Suspense fallback={<InstrumentImage track={course.id} />}>
              <InstrumentFigure track={course.id} />
            </Suspense>
          )}
          {lesson.sections.map(section => (
            <section className="article-section" key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}
          <section className="lesson-interactive">
            <div className="interactive-label">
              <Volume2 size={15} />
              现在，亲手试一试
            </div>
            {lesson.drum && <DrumExamplePlayer example={lesson.drum} />}
            {lesson.ukuleleChords && <UkuleleDiagramWidget chords={lesson.ukuleleChords} compact />}
            {lesson.kalimbaNotes && <KalimbaWidget highlight={lesson.kalimbaNotes} compact />}
            {lesson.recorderNotes && <RecorderFingeringWidget notes={lesson.recorderNotes} compact />}
            {lesson.widget === 'discovery' ? (
              activity
            ) : lesson.widget === 'jianpu' ? (
              <JianpuWidget examples={lesson.jianpu ?? []} />
            ) : lesson.widget === 'listen' ? (
              <ListenWidget clips={lesson.listen ?? []} />
            ) : lesson.widget === 'play' ? (
              <PlayCheck targets={lesson.play ?? []} />
            ) : lesson.widget === 'sight' ? (
              <SightReading options={lesson.sight} />
            ) : lesson.widget === 'tab' ? (
              <TabWidget examples={lesson.tab ?? []} />
            ) : lesson.widget === 'progression' ? (
              <ProgressionWidget task={lesson.progression ?? {}} />
            ) : lesson.widget === 'chorale' ? (
              <ChoraleWidget task={lesson.chorale!} />
            ) : lesson.widget === 'circle' ? (
              <CircleOfFifthsWidget />
            ) : lesson.widget === 'dictation' ? (
              <DictationWidget task={lesson.dictation ?? { kind: 'rhythm' }} />
            ) : lesson.widget === 'pitch' ? (
              <PitchWidget task={lesson.pitch ?? { title: '音准' }} />
            ) : lesson.widget === 'record' ? (
              <RecordWidget task={lesson.record ?? { title: '录音回放', prompt: '录下来，再听一遍。' }} />
            ) : lesson.widget === 'piano' ? (
              <PianoTool compact />
            ) : lesson.widget === 'guitar' ? (
              <GuitarTool compact chords={lesson.chords} />
            ) : lesson.widget === 'interval' ? (
              <EarTool compact pool={lesson.intervals} mixed={lesson.intervalsMixed} />
            ) : lesson.widget === 'rhythm' ? (
              <RhythmTool compact meter={lesson.meter} />
            ) : lesson.widget === 'drums' ? (
              lesson.drum ? null : (
                <DrumTool />
              )
            ) : lesson.widget === 'instrument' ? (
              <InstrumentTool track={course.id} />
            ) : (
              <TheoryPlayer type={lesson.widget} />
            )}
            {lesson.pitch && lesson.widget !== 'pitch' && <PitchWidget task={lesson.pitch} />}
            {lesson.activity && lesson.widget !== 'discovery' && activity}
          </section>
          <div className="takeaway">
            <Sparkles size={18} />
            <div>
              <strong>带走这一个小知识</strong>
              <p>{lesson.takeaway}</p>
            </div>
          </div>
          <Suspense fallback={null}>
            <LessonSources courseId={course.id} />
          </Suspense>
          <QuizBlock questions={questions} answers={answers} reviewEnabled={reviewEnabled} onChoose={choose} />
          <div className="lesson-actions">
            <button className="text-button" onClick={() => go(index > 0 ? `/lesson/${sequence[index - 1].id}` : home)}>
              <ArrowLeft size={15} />
              {index > 0 ? '上一课' : graded ? '学习路线' : '课程目录'}
            </button>
            <button className="button primary" disabled={!solved || activityPending} onClick={finish}>
              {index < sequence.length - 1
                ? '完成本课，继续下一课'
                : testPending
                  ? '完成本课，去做阶段测验'
                  : portfolioAvailable
                    ? '完成本课，查看作品集'
                    : instrumentGraduation
                      ? '完成结业关卡，回到学习路线'
                      : graded
                        ? '完成本课，回到学习路线'
                        : '完成这条入门路线'}
              <ArrowRight size={16} />
            </button>
          </div>
          {!solved && (
            <p className="quiz-hint">
              {lesson.more?.length ? '答对上方全部问题后，就可以完成这一课。' : '答对上方小问题后，就可以完成这一课。'}
            </p>
          )}
          {activityPending && <p className="quiz-hint">请在上方勾选并记录录音自评。</p>}
        </LoadBoundary>
      </article>
    </Dialog>
  );
}
