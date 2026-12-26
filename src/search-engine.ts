// Unified instant search across all 1,534 lessons, 203 courses/instruments, 16 practice tools, and full repertoire.
// Supports Chinese music synonyms and direct lesson jump (no 85-lesson manual scrolling).
import { allLessons, courses, lessonCourse } from './course-index.ts';
import { isGradedInstrument, lessonPlace, stageLabel } from './curriculum.ts';
import { glossaryTerms } from './glossary.ts';
import { repertoirePieces } from './repertoire.ts';

export interface SearchHit {
  id: string;
  kind: 'tool' | 'repertoire' | 'glossary' | 'lesson' | 'course';
  title: string;
  subtitle: string;
  path: string;
  score: number;
}

export const practiceCatalog: { id: string; title: string; subtitle: string; keywords: string; path: string }[] = [
  {
    id: 'tool-repertoire',
    title: '完整曲目慢练',
    subtitle: '练习室 · 6 首公版入门曲 + A–B 循环',
    keywords: '曲库 完整曲目 慢练 循环 复读 曲目 小星星 欢乐颂 茉莉花 送别 小步舞曲',
    path: '/practice/repertoire',
  },
  {
    id: 'tool-compose',
    title: '简谱写谱台',
    subtitle: '练习室 · 点选音符生成五线谱与 MusicXML',
    keywords: '写谱 作曲 编曲 制谱 简谱 五线谱 musicxml 旋律 创作',
    path: '/practice/compose',
  },
  {
    id: 'tool-piano',
    title: '虚拟钢琴',
    subtitle: '练习室 · 屏幕键盘、找音、MIDI 跟弹',
    keywords: '钢琴 键盘 midi 弹琴 找音',
    path: '/practice/piano',
  },
  {
    id: 'tool-guitar',
    title: '吉他指板',
    subtitle: '练习室 · 前五品指板与开放和弦图',
    keywords: '吉他 指板 和弦 大横按 小横按',
    path: '/practice/guitar',
  },
  {
    id: 'tool-ukulele',
    title: '尤克里里和弦',
    subtitle: '练习室 · 四弦高 G 和弦图与扫弦试听',
    keywords: '尤克里里 ukulele 四弦 和弦 扫弦',
    path: '/practice/ukulele',
  },
  {
    id: 'tool-kalimba',
    title: '卡林巴键位',
    subtitle: '练习室 · 17 键 C 调互动拇指琴',
    keywords: '卡林巴 拇指琴 kalimba 17键 簧片',
    path: '/practice/kalimba',
  },
  {
    id: 'tool-recorder',
    title: '竖笛指法',
    subtitle: '练习室 · 英式高音竖笛指孔图',
    keywords: '竖笛 高音竖笛 recorder 指法 指孔 半孔',
    path: '/practice/recorder',
  },
  {
    id: 'tool-drums',
    title: '八步鼓机',
    subtitle: '练习室 · 底鼓/军鼓/踩镲节奏编排',
    keywords: '鼓机 架子鼓 节奏 节拍 律动 打鼓',
    path: '/practice/drums',
  },
  {
    id: 'tool-ear',
    title: '音程听辨',
    subtitle: '练习室 · 听辨两个音的距离',
    keywords: '练耳 听音 音程 听辨 耳朵',
    path: '/practice/ear',
  },
  {
    id: 'tool-rhythm',
    title: '节拍器与拍速',
    subtitle: '练习室 · 40–180 BPM、2/4 3/4 4/4',
    keywords: '节拍器 bpm 拍子 拍速 测速',
    path: '/practice/rhythm',
  },
  {
    id: 'tool-sing',
    title: '跟唱音阶',
    subtitle: '练习室 · C 大调参考音视唱',
    keywords: '视唱 跟唱 声乐 音阶 唱名 do re mi',
    path: '/practice/sing',
  },
  {
    id: 'tool-sight',
    title: '视奏练习',
    subtitle: '练习室 · 随机生成短旋律五线谱视读',
    keywords: '视奏 读谱 五线谱 识谱',
    path: '/practice/sight',
  },
  {
    id: 'tool-tuner',
    title: '音准与调音',
    subtitle: '练习室 · 麦克风实时音高检测与调音器',
    keywords: '调音 调音器 音准 麦克风 音分 校音',
    path: '/practice/tuner',
  },
  {
    id: 'tool-dictation',
    title: '听写练习与五度圈',
    subtitle: '练习室 · 节奏听写、旋律听写、和弦进行、五度圈',
    keywords: '听写 节奏听写 旋律听写 和弦进行 五度圈 调号 关系小调',
    path: '/practice/dictation',
  },
  {
    id: 'tool-chorale',
    title: '四部和声检查器',
    subtitle: '练习室 · 自动检查平行五八度与声部进行',
    keywords: '四部和声 和声 声部 平行五度 平行八度 对位',
    path: '/practice/chorale',
  },
  {
    id: 'tool-instruments',
    title: '乐器参考音',
    subtitle: '练习室 · 贝斯、小提琴、长笛、萨克斯、古筝、二胡',
    keywords: '参考音 定弦 贝斯 小提琴 长笛 萨克斯 古筝 二胡',
    path: '/practice/instruments',
  },
  {
    id: 'tool-wizard',
    title: '30 秒新手选乐器',
    subtitle: '选适合的乐器 · 答 3 题智能推荐 + 并排比较',
    keywords: '选乐器 选琴 推荐 新手 零基础 比较 买什么乐器',
    path: '/choose',
  },
  {
    id: 'tool-glossary',
    title: '音乐术语大白话词典',
    subtitle: '随时查阅 48 个核心音乐术语 + 一键声音示范',
    keywords: '术语 术语表 词典 概念 乐理词典 什么意思 附点 切分 拍号 和弦',
    path: '/glossary',
  },
];

const synonyms: Record<string, string[]> = {
  切分音: ['切分'],
  大横按: ['横按', 'f和弦'],
  小横按: ['横按'],
  调音器: ['调音', '音准'],
  和弦进行: ['进行', '级数', 'i–iv–v'],
  五度圈: ['调号', '五度'],
  视唱练耳: ['视唱', '听辨', '练耳'],
  五声音阶: ['五声', '宫商角徵羽'],
  简谱: ['数字', '减时线', '增时线'],
  五线谱: ['谱号', '大谱表', '加线'],
  摇指: ['古筝', '摇指'],
  换气: ['呼吸', '气息'],
  作曲: ['写谱', '创作', '旋律'],
  新手: ['零基础', '启蒙', '选乐器'],
};

function expandTerms(raw: string): string[] {
  const base = raw.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const expanded = new Set<string>(base);
  for (const term of base) {
    for (const [key, list] of Object.entries(synonyms)) {
      if (term === key || key.includes(term) || term.includes(key)) {
        for (const alt of list) expanded.add(alt);
      }
    }
  }
  return [...expanded];
}

/** Searches tools, repertoire, lessons, and courses in one pass (< 3 ms). */
export function unifiedSearch(query: string, limit = 24): SearchHit[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const rawTerms = clean.split(/\s+/).filter(Boolean);
  const expanded = expandTerms(clean);
  const hits: SearchHit[] = [];

  const matchScore = (primary: string, secondary: string) => {
    const p = primary.toLowerCase();
    const s = secondary.toLowerCase();
    if (p === clean) return 100;
    if (p.startsWith(clean)) return 85;
    if (p.includes(clean)) return 70;
    if (rawTerms.every(t => p.includes(t) || s.includes(t))) return 55;
    // Fallback to synonym expansion for single-concept beginner queries (e.g. "切分音" -> "切分").
    if (expanded.some(t => t !== clean && (p.includes(t) || s.includes(t)))) return 42;
    return 0;
  };

  for (const tool of practiceCatalog) {
    const score = matchScore(tool.title, `${tool.subtitle} ${tool.keywords}`);
    if (score > 0)
      hits.push({
        id: tool.id,
        kind: 'tool',
        title: tool.title,
        subtitle: tool.subtitle,
        path: tool.path,
        score: score + 8,
      });
  }

  for (const piece of repertoirePieces) {
    const score = matchScore(piece.title, `${piece.instruments} ${piece.description} ${piece.stage}`);
    if (score > 0)
      hits.push({
        id: `rep-${piece.id}`,
        kind: 'repertoire',
        title: piece.title,
        subtitle: `完整入门曲 · ${piece.stage} · ${piece.instruments}`,
        path: '/practice/repertoire',
        score: score + 6,
      });
  }

  for (const term of glossaryTerms) {
    const score = matchScore(term.term, `${term.english} ${term.plain} ${(term.aliases ?? []).join(' ')}`);
    if (score > 0)
      hits.push({
        id: `term-${term.id}`,
        kind: 'glossary',
        title: `${term.term} (${term.english})`,
        subtitle: term.plain,
        path: `/glossary/${term.id}`,
        score: score + 7,
      });
  }

  for (const course of courses) {
    const extra = `${course.tag} ${course.english} ${course.aliases?.join(' ') ?? ''} ${course.tradition ?? ''} ${course.description}`;
    const score = matchScore(course.tag, `${course.title} ${extra}`) || matchScore(course.title, extra);
    if (score > 0) {
      const graded = isGradedInstrument(course.id);
      hits.push({
        id: `course-${course.id}`,
        kind: 'course',
        title: `${course.tag} · ${course.title}`,
        subtitle: `${course.lessons.length} 节 · ${graded ? 'L0–L5 分级路线' : course.traditional ? '中国传统乐器' : course.family === 'foundation' ? '音乐素养主线' : '世界乐器'}`,
        path: graded ? `/path/${course.id}` : `/courses/${course.id}`,
        score: score + (graded ? 4 : 0),
      });
    }
  }

  for (const lesson of allLessons) {
    const course = lessonCourse(lesson.id);
    const place = lessonPlace(lesson.id);
    const score = matchScore(lesson.title, `${course?.tag ?? ''}`);
    if (score > 0) {
      hits.push({
        id: `lesson-${lesson.id}`,
        kind: 'lesson',
        title: lesson.title,
        subtitle: place
          ? `${place.line === 'core' ? '主线' : (course?.tag ?? place.line)} · ${stageLabel(place.stage)} · ${lesson.minutes} 分钟`
          : `${course?.tag ?? '课程'} · ${lesson.minutes} 分钟`,
        path: `/lesson/${lesson.id}`,
        score: score + (place ? 3 : 0),
      });
    }
  }

  hits.sort((a, b) => b.score - a.score || a.title.length - b.title.length);
  return hits.slice(0, limit);
}
