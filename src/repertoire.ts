// Complete public-domain / traditional starter repertoire pieces for full-piece slow & A–B loop practice.
import type { JianpuExample, TabExample } from './data.ts';

export interface RepertoirePiece {
  id: string;
  title: string;
  stage: 'L1' | 'L2';
  instruments: string;
  description: string;
  kind: 'jianpu' | 'tab';
  jianpu?: JianpuExample;
  tab?: TabExample;
}

export const repertoirePieces: RepertoirePiece[] = [
  {
    id: 'twinkle-full',
    title: '小星星（完整三段 · 双手版）',
    stage: 'L1',
    instruments: '钢琴 / 通用',
    description: '完整的 A–B–A′ 三段结构（12 小节），左手用简化的低音长音托底。建议先循环第 5–8 小节练熟中段。',
    kind: 'jianpu',
    jianpu: {
      title: '小星星（完整三段）',
      score:
        '1=C 4/4 | 1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - | 5 5 4 4 | 3 3 2 - | 5 5 4 4 | 3 3 2 - | 1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - ||',
      left: '1, - 3, - | 4, - 3, - | 4, - 1, - | 5,, - 1, - | 3, - 4, - | 1, - 5,, - | 3, - 4, - | 1, - 5,, - | 1, - 3, - | 4, - 3, - | 4, - 1, - | 5,, - 1, - ||',
      marks: [
        { bar: 1, label: 'A' },
        { bar: 5, label: 'B' },
        { bar: 9, label: 'A′' },
      ],
      view: 'both',
      tempo: 84,
      note: '公有领域传统旋律。开“循环”可单独反复练习 B 段（第 5–8 小节）。',
    },
  },
  {
    id: 'ode-to-joy-full',
    title: '欢乐颂主题（完整 16 小节）',
    stage: 'L1',
    instruments: '钢琴 / 竖笛 / 卡林巴 / 声乐',
    description: '贝多芬第九交响曲主题（公有领域），几乎全为级进，适合零基础建立“连贯演奏一整段名曲”的信心。',
    kind: 'jianpu',
    jianpu: {
      title: '欢乐颂主题',
      score:
        '1=C 4/4 | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2_ 2 - | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1_ 1 - | 2 2 3 1 | 2 3_ 4_ 3 1 | 2 3_ 4_ 3 2 | 1 2 5, - | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1_ 1 - ||',
      left: '1, - - - | 5,, - - - | 1, - 5,, - | 5,, - - - | 1, - - - | 5,, - - - | 1, - 5,, - | 5,, - 1, - | 5,, - 1, - | 5,, - 1, - | 5,, - 5,, - | 1, - 5,, - | 1, - - - | 5,, - - - | 1, - 5,, - | 5,, - 1, - ||',
      marks: [
        { bar: 1, label: 'A' },
        { bar: 5, label: 'A′' },
        { bar: 9, label: 'B' },
        { bar: 13, label: 'A′' },
      ],
      view: 'both',
      tempo: 92,
      note: '留意第 4、8、16 小节的附点四分音符，以及第 10–11 小节的八分音符。',
    },
  },
  {
    id: 'jasmine-flower',
    title: '茉莉花（传统民歌旋律）',
    stage: 'L1',
    instruments: '古筝 / 声乐 / 口笛 / 卡林巴 / 钢琴',
    description: '经典五声音阶民歌（12 小节），八分音符流畅起伏，非常适合练习气息、连音与五声调式乐感。',
    kind: 'jianpu',
    jianpu: {
      title: '茉莉花',
      score:
        "1=C 4/4 | 3 3_ 5_ 6_ 1'_ 1'_ 6_ | 5 5_ 6_ 5 - | 3 3_ 5_ 6_ 1'_ 1'_ 6_ | 5 5_ 6_ 5 - | 5 5 5 3_ 5_ | 6 6 5 - | 3 2_ 3_ 5 3_ 2_ | 1 1_ 2_ 1 - | 3_ 2_ 1_ 2_ 3 5 | 6_ 1'_ 6_ 5_ 5 - | 2 3_ 5_ 2_ 3_ 1_ 6,_ | 5, - - - ||",
      marks: [
        { bar: 1, label: '起' },
        { bar: 5, label: '承' },
        { bar: 9, label: '转合' },
      ],
      view: 'both',
      tempo: 76,
      note: '传统民歌五声旋律。先用 75% 慢速把第 9–11 小节连贯唱顺或弹顺。',
    },
  },
  {
    id: 'farewell-song',
    title: '送别（完整 16 小节）',
    stage: 'L2',
    instruments: '钢琴 / 声乐 / 竖笛 / 古筝',
    description: 'John P. Ordway 1868 年公有领域旋律，乐句舒展，含附点与连贯八分音符，适合练歌唱性与长线条。',
    kind: 'jianpu',
    jianpu: {
      title: '送别',
      score:
        "1=C 4/4 | 5 3_ 5_ 1' - | 6 1' 5 - | 5 1_ 2_ 3 2_ 1_ | 2 - - - | 5 3_ 5_ 1'. 7_ | 6 1' 5 - | 5 2_ 3_ 4 7, | 1 - - - | 6 1' 1' - | 7 6_ 7_ 1' - | 6_ 7_ 1'_ 6_ 6_ 5_ 3_ 1_ | 2 - - - | 5 3_ 5_ 1'. 7_ | 6 1' 5 - | 5 2_ 3_ 4 7, | 1 - - - ||",
      left: '1, - 3, - | 4, - 1, - | 1, - 1, - | 5,, - - - | 1, - 3, - | 4, - 1, - | 2, - 5,, - | 1, - - - | 4, - 4, - | 5,, - 1, - | 4, - 1, - | 5,, - - - | 1, - 3, - | 4, - 1, - | 2, - 5,, - | 1, - - - ||',
      marks: [
        { bar: 1, label: 'A' },
        { bar: 5, label: 'A′' },
        { bar: 9, label: 'B' },
        { bar: 13, label: 'A′' },
      ],
      view: 'both',
      tempo: 72,
      note: '建议用第 9–12 小节循环练好中段八分音符的均匀过渡。',
    },
  },
  {
    id: 'minuet-in-g',
    title: 'G 大调小步舞曲（A 段 16 小节）',
    stage: 'L2',
    instruments: '钢琴',
    description:
      '《安娜·玛格达莱娜·巴赫笔记本》经典三拍子名曲（Christian Petzold，公有领域），练 G 大调 F♯ 与 3/4 律动。',
    kind: 'jianpu',
    jianpu: {
      title: 'G 大调小步舞曲（A 段）',
      score:
        "1=G 3/4 | 5 1_ 2_ 3_ 4_ | 5 1 1 | 6 4_ 5_ 6_ 7_ | 1' 1 1 | 4 5_ 4_ 3_ 2_ | 3 4_ 3_ 2_ 1_ | 7, 1_ 2_ 3_ 1_ | 2 - - | 5 1_ 2_ 3_ 4_ | 5 1 1 | 6 4_ 5_ 6_ 7_ | 1' 1 1 | 4 5_ 4_ 3_ 2_ | 3 4_ 3_ 2_ 1_ | 2 3_ 2_ 1_ 7,_ | 1 - - ||",
      left: '1, - 3, | 2, - - | 4, - - | 3, - - | 2, - - | 1, - - | 5,, - 3, | 5,, 4, 3, | 2, - 3, | 2, - - | 4, - - | 3, - - | 2, - - | 1, - 4, | 5,, - 5,, | 1, - - ||',
      marks: [
        { bar: 1, label: '前 8 小节' },
        { bar: 9, label: '后 8 小节' },
      ],
      view: 'both',
      tempo: 96,
      note: 'G 大调调号含 F♯。先用 55% 超慢速练清双手对位，再逐步提速。',
    },
  },
  {
    id: 'twinkle-guitar-tab',
    title: '小星星（吉他第一把位单音完整版）',
    stage: 'L1',
    instruments: '吉他',
    description: '在 C 大调第一把位用六线谱完整弹下 12 小节旋律，练清 3、4、5 弦跨弦与指序。',
    kind: 'tab',
    tab: {
      title: '小星星 · 吉他六线谱',
      score:
        '4/4 5/3 5/3 3/0 3/0 | 3/2 3/2 3/0:2 | 4/3 4/3 4/2 4/2 | 4/0 4/0 5/3:2 | 3/0 3/0 4/3 4/3 | 4/2 4/2 4/0:2 | 3/0 3/0 4/3 4/3 | 4/2 4/2 4/0:2 | 5/3 5/3 3/0 3/0 | 3/2 3/2 3/0:2 | 4/3 4/3 4/2 4/2 | 4/0 4/0 5/3:2 ||',
      tempo: 78,
      note: '左手食指负责 1 品、中指负责 2 品、无名指负责 3 品；可开 A–B 循环逐段练熟。',
    },
  },
];
