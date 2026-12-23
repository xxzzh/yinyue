// 30-second beginner instrument recommendation wizard.
// Scores the nine L0–L5 graded instrument lines from three plain-language lifestyle answers.
import type { InstrumentLine } from './instrument-order.ts';

export type WizardNoise = 'quiet' | 'moderate' | 'any';
export type WizardGoal = 'accompany' | 'melody' | 'rhythm' | 'explore';
export type WizardSetup = 'zero' | 'portable' | 'home';

export interface WizardAnswers {
  noise: WizardNoise;
  goal: WizardGoal;
  setup: WizardSetup;
}

export interface WizardRecommendation {
  id: InstrumentLine;
  name: string;
  tagline: string;
  reasons: string[];
  /** Sample sequence for instant preview (clearly labelled as synthesized reference when no real audio exists). */
  previewSeq: string;
  previewInstrument: 'piano' | 'guitar' | 'wind';
  firstLessonId: string;
}

interface Candidate {
  id: InstrumentLine;
  name: string;
  tagline: string;
  noise: Record<WizardNoise, number>;
  goal: Record<WizardGoal, number>;
  setup: Record<WizardSetup, number>;
  reasonNoise: Partial<Record<WizardNoise, string>>;
  reasonGoal: Partial<Record<WizardGoal, string>>;
  reasonSetup: Partial<Record<WizardSetup, string>>;
  previewSeq: string;
  previewInstrument: 'piano' | 'guitar' | 'wind';
  firstLessonId: string;
}

const candidates: Candidate[] = [
  {
    id: 'piano',
    name: '钢琴 / 电钢琴',
    tagline: '音高直观、伴奏独奏全能，学乐理最顺手',
    noise: { quiet: 3, moderate: 3, any: 3 },
    goal: { accompany: 3, melody: 3, rhythm: 1, explore: 3 },
    setup: { zero: 2, portable: 0, home: 3 },
    reasonNoise: { quiet: '电钢琴支持戴耳机，晚上练习也不扰民' },
    reasonGoal: {
      accompany: '左右手能同时弹旋律与和弦，自弹自唱很全面',
      melody: '音域最广，独奏曲目最丰富',
      explore: '琴键排布和乐理完全对应，零基础最容易看懂音高',
    },
    reasonSetup: { home: '适合放在家里固定练习，配合网页键盘/MIDI 即可跟弹', zero: '先用网页屏幕键盘就能起步' },
    previewSeq: 'C4:0.5 E4:0.5 G4:0.5 C5:0.5 C4+E4+G4+C5:2',
    previewInstrument: 'piano',
    firstLessonId: 'piano-1',
  },
  {
    id: 'ukulele',
    name: '尤克里里',
    tagline: '四根尼龙弦不疼手，十分钟就能扫出第一段伴奏',
    noise: { quiet: 3, moderate: 3, any: 2 },
    goal: { accompany: 3, melody: 1, rhythm: 2, explore: 3 },
    setup: { zero: 0, portable: 3, home: 2 },
    reasonNoise: { quiet: '原声音量温和，轻扫适合室内日常练习' },
    reasonGoal: {
      accompany: '只按 1–2 根手指就能弹出 C、Am、F、G7 伴奏',
      explore: '第一课只需 10 分钟就能完整扫出两小节伴奏',
    },
    reasonSetup: { portable: '小巧轻便，预算友好，放书桌边随手拿起来就能练' },
    previewSeq: 'G4+C4+E4+C5:1 ^G4+C4+E4+C5:0.5 G4+C4+E4+C5:0.5 A4+C4+E4+A4:2',
    previewInstrument: 'guitar',
    firstLessonId: 'ukulele-l0-01',
  },
  {
    id: 'kalimba',
    name: '卡林巴（拇指琴）',
    tagline: '像八音盒般清澈，不用按弦、拨一下就有好听的音',
    noise: { quiet: 3, moderate: 2, any: 1 },
    goal: { accompany: 1, melody: 3, rhythm: 1, explore: 3 },
    setup: { zero: 0, portable: 3, home: 2 },
    reasonNoise: { quiet: '音量轻柔不刺耳，深夜在房间练也没压力' },
    reasonGoal: {
      melody: 'C 调 17 键无黑键干扰，很快就能拨出抒情短曲',
      explore: '单手拇指拨响即成音，零基础挫败感最低',
    },
    reasonSetup: { portable: '巴掌大小、放包里随时带走，入门花费低' },
    previewSeq: 'C4:0.5 E4:0.5 G4:0.5 C5:0.5 E5:1 G4:1',
    previewInstrument: 'piano',
    firstLessonId: 'kalimba-l0-01',
  },
  {
    id: 'voice',
    name: '声乐（唱歌）',
    tagline: '不需要买任何乐器，随时用自己的声音练乐感',
    noise: { quiet: 2, moderate: 3, any: 3 },
    goal: { accompany: 1, melody: 3, rhythm: 1, explore: 3 },
    setup: { zero: 3, portable: 3, home: 2 },
    reasonNoise: { quiet: '轻声哼鸣与中音量发声即可练习，配合音准表实时看偏差' },
    reasonGoal: { melody: '人声是最直接的旋律乐器，对培养音准和乐感帮助极大', explore: '零器材门槛，现在就能开口练' },
    reasonSetup: { zero: '完全零成本、不用买乐器，带个耳机或麦克风就能练', portable: '随时随地都能练呼吸和哼鸣' },
    previewSeq: 'C4:1 D4:1 E4:1 G4:1 E4:1 C4:2',
    previewInstrument: 'wind',
    firstLessonId: 'voice-l0-01',
  },
  {
    id: 'guitar',
    name: '吉他',
    tagline: '弹唱与指弹双栖，风格覆盖民谣、流行、摇滚与古典',
    noise: { quiet: 2, moderate: 3, any: 3 },
    goal: { accompany: 3, melody: 2, rhythm: 3, explore: 2 },
    setup: { zero: 0, portable: 2, home: 3 },
    reasonNoise: { moderate: '木吉他适合白天正常练，电吉他不插音箱或插耳机也足够安静' },
    reasonGoal: {
      accompany: '弹唱曲库最庞大，和弦扫弦与分解伴奏表现力极强',
      rhythm: '扫弦、切音、闷音本身就是很强的律动训练',
    },
    reasonSetup: { home: '适合作为长期主力乐器系统进阶', portable: '背琴包即可外出合奏' },
    previewSeq: 'E2+B2+E3+G3+B3+E4:1 A2+E3+A3+C4+E4:1 C3+E3+G3+C4+E4:2',
    previewInstrument: 'guitar',
    firstLessonId: 'guitar-1',
  },
  {
    id: 'drums',
    name: '架子鼓 / 练习垫',
    tagline: '用网页鼓机或一块哑音垫起步，把节奏感刻进身体',
    noise: { quiet: 2, moderate: 2, any: 3 },
    goal: { accompany: 2, melody: 0, rhythm: 3, explore: 2 },
    setup: { zero: 3, portable: 2, home: 3 },
    reasonNoise: { quiet: '入门用哑音练习垫或网页鼓机几乎无噪音，进阶可选电鼓戴耳机' },
    reasonGoal: { rhythm: '最纯粹的律动与协调训练，也是乐队合奏的核心引擎' },
    reasonSetup: { zero: '不用先买整套鼓，网页鼓机和一副鼓棒即可开启 L0–L1' },
    previewSeq: 'C2:0.5 C5:0.5 G2:0.5 C5:0.5 C2:0.5 C5:0.5 G2:0.5 C5:0.5',
    previewInstrument: 'piano',
    firstLessonId: 'drums-l0-01',
  },
  {
    id: 'recorder',
    name: '竖笛（英式高音）',
    tagline: '最亲民的吹管入门，直接建立气息、吐音与读谱能力',
    noise: { quiet: 1, moderate: 3, any: 2 },
    goal: { accompany: 0, melody: 3, rhythm: 1, explore: 2 },
    setup: { zero: 0, portable: 3, home: 2 },
    reasonNoise: { moderate: '清晰明亮的木管音色，适合白天独立吹奏短曲' },
    reasonGoal: { melody: '单音线条清晰，配合本站指孔图和麦克风音准表很快吹稳旋律' },
    reasonSetup: { portable: '几十元即可买到音准可靠的英式高音竖笛，极易携带' },
    previewSeq: 'G5:1 A5:1 B5:1 A5:1 G5:2',
    previewInstrument: 'wind',
    firstLessonId: 'recorder-l0-01',
  },
  {
    id: 'guzheng',
    name: '古筝',
    tagline: 'D 调五声定弦自带国风美感，左手按滑揉颤极具韵味',
    noise: { quiet: 1, moderate: 3, any: 3 },
    goal: { accompany: 1, melody: 3, rhythm: 1, explore: 2 },
    setup: { zero: 0, portable: 0, home: 3 },
    reasonNoise: { any: '共鸣丰满大气，适合有固定家庭空间的沉浸练习' },
    reasonGoal: { melody: '按五声音阶定弦，入门即能拨出流畅优美的中国风旋律' },
    reasonSetup: { home: '需要家里留出约 1.7 米的固定摆琴位置，适合长期深耕国乐' },
    previewSeq: 'D4:0.5 E4:0.5 F#4:0.5 A4:0.5 B4:0.5 D5:1.5',
    previewInstrument: 'guitar',
    firstLessonId: 'guzheng-1',
  },
  {
    id: 'koudi',
    name: '口笛',
    tagline: '袖珍明亮的中国吹管乐器，随身练气息与民间音调',
    noise: { quiet: 1, moderate: 2, any: 3 },
    goal: { accompany: 0, melody: 3, rhythm: 1, explore: 1 },
    setup: { zero: 0, portable: 3, home: 1 },
    reasonNoise: { any: '音色高亢清亮，适合空旷环境或白天短时练习（注意控制音量）' },
    reasonGoal: { melody: '擅长五声民歌与灵动装饰音，练到的气息与吐音也能迁移到竹笛' },
    reasonSetup: { portable: '只有手指长短，放口袋里就能随身携带' },
    previewSeq: 'G5:0.5 A5:0.5 C6:0.5 D6:0.5 E6:2',
    previewInstrument: 'wind',
    firstLessonId: 'koudi-1',
  },
];

export function recommendInstruments(answers: WizardAnswers, limit = 3): WizardRecommendation[] {
  return [...candidates]
    .map(item => {
      const score = item.noise[answers.noise] * 2 + item.goal[answers.goal] * 3 + item.setup[answers.setup] * 2;
      const reasons = [
        item.reasonGoal[answers.goal],
        item.reasonSetup[answers.setup],
        item.reasonNoise[answers.noise],
      ].filter((text): text is string => Boolean(text));
      if (!reasons.length) reasons.push(item.tagline);
      return { item, score, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item, reasons }) => ({
      id: item.id,
      name: item.name,
      tagline: item.tagline,
      reasons,
      previewSeq: item.previewSeq,
      previewInstrument: item.previewInstrument,
      firstLessonId: item.firstLessonId,
    }));
}
