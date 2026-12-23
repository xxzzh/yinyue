import { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  AudioLines,
  BookOpen,
  ChevronRight,
  Clock3,
  Flame,
  Guitar,
  Headphones,
  Music2,
  Piano,
  Sparkles,
  Target,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { allLessons, courses, findLesson } from './course-index';
import type { Track } from './data';
import { findLine, isGradedInstrument, recommendedSkillFocus, skillProgress } from './curriculum';
import { localDate, mergeProgress, streak, validateProgress } from './progress';
import { useLearning } from './learning';
import { CatalogPager } from './CatalogPager';
import { useCatalogPage } from './useCatalogPage';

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

export function ProgressPage({ go }: { go: (path: string) => void }) {
  const { progress, update, notify } = useLearning();
  const fileInput = useRef<HTMLInputElement>(null);
  const [routeScope, setRouteScope] = useState<'active' | 'all'>('active');
  const [routePage, setRoutePage] = useCatalogPage([routeScope]);
  const total = Object.values(progress.days).reduce(
    (sum, day) => ({ seconds: sum.seconds + day.seconds, exercises: sum.exercises + day.exercises }),
    { seconds: 0, exercises: 0 },
  );
  const skills = skillProgress(progress);
  const focus = recommendedSkillFocus(progress);
  const completedSet = new Set(progress.completed);
  const activeCourses = courses.filter(
    course =>
      course.id === 'theory' ||
      course.id === 'ear' ||
      isGradedInstrument(course.id) ||
      course.lessons.some(lesson => completedSet.has(lesson.id)),
  );
  const visibleCourses = routeScope === 'active' ? activeCourses : courses;
  const routePages = Math.max(1, Math.ceil(visibleCourses.length / 18));
  const currentRoutePage = Math.min(routePage, routePages);
  const pagedCourses =
    routeScope === 'active' ? visibleCourses : visibleCourses.slice((currentRoutePage - 1) * 18, currentRoutePage * 18);
  const dates = Array.from({ length: 35 }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - 34 + index);
    return localDate(date);
  });
  const active = dates.filter(date => {
    const day = progress.days[date];
    return day && (day.seconds > 0 || day.lessons > 0 || day.exercises > 0);
  }).length;
  function exportProgress() {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `音序学习记录-${localDate()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('学习记录已导出。换设备时可以在这里导入。');
  }
  async function importProgress(file?: File) {
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw new Error('请选择小于 1 MB 的学习记录文件。');
      const imported = validateProgress(JSON.parse(await file.text()));
      update(current => mergeProgress(current, imported, id => !!findLesson(id)));
      notify('备份已合并，现有记录已保留。');
    } catch (error) {
      notify(error instanceof Error ? error.message : '无法读取这份记录，请选择音序导出的 JSON 文件。');
    }
    if (fileInput.current) fileInput.current.value = '';
  }
  return (
    <>
      <div className="page-intro">
        <div>
          <span className="eyebrow">EVERY LITTLE STEP COUNTS</span>
          <h1>音乐，记得你的每一步。</h1>
          <p>进步不必很大，只要比昨天更靠近一点。</p>
        </div>
        <div className="export-actions">
          <button className="button subtle small" onClick={() => fileInput.current?.click()}>
            <ArrowUpFromLine size={15} />
            导入备份
          </button>
          <button className="button outline small" onClick={exportProgress}>
            <ArrowDownToLine size={15} />
            导出记录
          </button>
          <input
            className="sr-only"
            ref={fileInput}
            aria-label="导入学习记录文件"
            type="file"
            accept="application/json,.json"
            onChange={event => importProgress(event.target.files?.[0])}
          />
        </div>
      </div>
      <div className="stats-grid">
        {[
          {
            title: '已完成课程',
            value: `${progress.completed.filter(id => !!findLesson(id)).length}`,
            unit: `/ ${allLessons.length} 节`,
            icon: BookOpen,
          },
          { title: '累计学习时间', value: (total.seconds / 60).toFixed(1), unit: '分钟', icon: Clock3 },
          { title: '已完成练习', value: `${total.exercises}`, unit: '次', icon: Target },
          { title: '连续学习', value: `${streak(progress)}`, unit: '天', icon: Flame },
        ].map(item => (
          <section className="stat-card" key={item.title}>
            <span>
              <item.icon size={18} />
              {item.title}
            </span>
            <strong>
              {item.value}
              <small>{item.unit}</small>
            </strong>
          </section>
        ))}
      </div>
      <section className="progress-section">
        <div className="section-title">
          <div>
            <h2>把热爱，留在日常里</h2>
            <p>最近 35 天，你有 {active} 天与音乐相伴。</p>
          </div>
          <span className="pill">学习足迹</span>
        </div>
        <div className="heatmap">
          {dates.map(date => {
            const log = progress.days[date];
            const amount = log ? log.seconds + (log.lessons + log.exercises) * 15 : 0;
            return (
              <div
                key={date}
                className={`heat-day level-${amount === 0 ? 0 : amount < 120 ? 1 : amount < 600 ? 2 : 3}`}
                title={`${date}：${((log?.seconds ?? 0) / 60).toFixed(1)} 分钟，${log?.lessons ?? 0} 节课，${log?.exercises ?? 0} 次练习`}
              >
                <span>{Number(date.slice(-2))}</span>
              </div>
            );
          })}
        </div>
        <div className="heatmap-labels">
          <span>
            {dates[0]} — {dates[34]}
          </span>
          <span>
            少<i className="level-0" />
            <i className="level-1" />
            <i className="level-2" />
            <i className="level-3" />多
          </span>
        </div>
      </section>
      <section className="section-block">
        <div className="section-title">
          <div>
            <h2>七条能力轴进度</h2>
            <p>
              统计音乐素养主线各能力模块完成度
              {progress.instrument && isGradedInstrument(progress.instrument)
                ? `，“演奏”已计入你的乐器（${findLine(progress.instrument)!.name}）`
                : '；在学习路线设好“我的乐器”后，“演奏”将一并计入该乐器线'}
              。
            </p>
          </div>
          <button className="text-button" onClick={() => go('/path')}>
            查看学习路线
            <ArrowRight size={15} />
          </button>
        </div>
        <div className="skill-grid">
          {skills.map(item => {
            const percent = item.total ? Math.round((item.done / item.total) * 100) : 0;
            const isFocus = focus?.skill === item.skill;
            return (
              <div className={`skill-card${isFocus ? ' focus' : ''}`} key={item.skill}>
                <div className="skill-card-head">
                  <strong>{item.name}</strong>
                  <span>
                    {item.done} / {item.total} 节 · {percent}%
                  </span>
                </div>
                <span className="course-progress">
                  <span style={{ width: `${percent}%` }} />
                </span>
              </div>
            );
          })}
        </div>
        {focus && (
          <div className="gentle-tip skill-focus-tip">
            <Sparkles size={19} />
            <div>
              <strong>建议优先补强：{focus.name}</strong>
              <p>
                当前已解锁阶段中，{focus.name}完成了 {focus.done} / {focus.total} 节
                {focus.nextLesson ? `，下一课是「${findLesson(focus.nextLesson)?.title ?? ''}」` : ''}。
              </p>
            </div>
            <div className="skill-focus-actions">
              <button className="button outline small" onClick={() => go(focus.practicePath)}>
                去练习室
              </button>
              <button className="button primary small" onClick={() => go(focus.actionPath)}>
                开始补强
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>
      <section className="section-block">
        <div className="section-title">
          <div>
            <h2>你的学习路线</h2>
            <p>每完成一课，都为下一段旋律铺好路。</p>
          </div>
          <div className="segmented" role="group" aria-label="路线显示范围">
            <button className={routeScope === 'active' ? 'selected' : ''} onClick={() => setRouteScope('active')}>
              分级与已学 ({activeCourses.length})
            </button>
            <button className={routeScope === 'all' ? 'selected' : ''} onClick={() => setRouteScope('all')}>
              全部路线 ({courses.length})
            </button>
          </div>
        </div>
        <div className="route-progress-list">
          {pagedCourses.map(course => {
            const count = course.lessons.filter(lesson => completedSet.has(lesson.id)).length;
            const Icon = trackIcons[course.id] ?? Music2;
            const graded = isGradedInstrument(course.id);
            return (
              <button key={course.id} onClick={() => go(graded ? `/path/${course.id}` : `/courses/${course.id}`)}>
                <span className={`tool-icon ${course.color}`}>
                  <Icon size={22} />
                </span>
                <span className="route-progress-copy">
                  <strong>{course.title}</strong>
                  <span className="course-progress">
                    <span style={{ width: `${Math.round((count / course.lessons.length) * 100)}%` }} />
                  </span>
                </span>
                <span>
                  {count} / {course.lessons.length} 节
                </span>
                <ChevronRight size={18} />
              </button>
            );
          })}
        </div>
        {routeScope === 'all' && (
          <CatalogPager
            page={currentRoutePage}
            pages={routePages}
            onChange={value => {
              setRoutePage(value);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          />
        )}
      </section>
      <div className="gentle-tip">
        <ArrowDownToLine size={21} />
        <div>
          <strong>让学习记录，跟着你走</strong>
          <p>当前进度保存在这个浏览器中。清理浏览器数据或换设备之前，记得导出备份；导入会合并现有记录。</p>
        </div>
      </div>
    </>
  );
}
