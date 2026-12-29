// Plain-language interactive music glossary for complete beginners.
// Pure data + deterministic search/matching helpers (zero external dependencies).
import type { Voice } from './audio.ts';

export type GlossaryCategory = 'rhythm' | 'pitch' | 'scale' | 'harmony' | 'playing' | 'expression';

export interface GlossaryDemo {
  label: string;
  seq: string;
  tempo?: number;
  voice?: Voice;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  english: string;
  category: GlossaryCategory;
  /** One-sentence plain-Chinese explanation with zero jargon. */
  plain: string;
  /** Concrete everyday example or analogy. */
  example: string;
  /** Extra search terms or abbreviations beginners type. */
  aliases?: string[];
  /** Optional one-click audio illustration played by native Web Audio. */
  demo?: GlossaryDemo;
  /** Direct jump to a related lesson or practice tool. */
  path?: string;
  pathLabel?: string;
  /** Highlighted in "新手最常查" quick chips. */
  popular?: boolean;
}

export const glossaryCategories: { id: GlossaryCategory; label: string; desc: string }[] = [
  { id: 'rhythm', label: '节奏与拍子', desc: '拍号、快慢、附点、切分与三连音' },
  { id: 'pitch', label: '音高与记谱', desc: '简谱、五线谱、谱号、八度与升降号' },
  { id: 'scale', label: '音阶与调性', desc: '大调小调、调号、五度圈与五声音阶' },
  { id: 'harmony', label: '和弦与和声', desc: '音程、三和弦、和弦进行与四部和声' },
  { id: 'playing', label: '乐器与演奏', desc: '六线谱、横按、扫弦、摇指与呼吸' },
  { id: 'expression', label: '表情与练习', desc: '力度、连断奏、曲式、视奏与 MusicXML' },
];

export const glossaryTerms: GlossaryTerm[] = [
  // --- 节奏与拍子 ---
  {
    id: 'beat',
    term: '拍子（稳拍）',
    english: 'Beat / Pulse',
    category: 'rhythm',
    plain: '音乐里像心跳或脚步一样均匀跳动的基本时间单位。',
    example: '听歌时你不自觉点脚的那个点，每点一下就是一拍。',
    aliases: ['节拍', '心跳', '稳拍', 'pulse'],
    demo: { label: '听 4 拍均匀稳拍', seq: 'C5:1 G4:1 G4:1 G4:1', tempo: 92, voice: 'piano' },
    path: '/lesson/rh0-01',
    pathLabel: '去上节奏入门课',
    popular: true,
  },
  {
    id: 'bar',
    term: '小节与小节线',
    english: 'Bar / Measure',
    category: 'rhythm',
    plain: '把固定数量的拍子打包成一格一格的“时间盒子”，方便看谱和数拍。',
    example: '4/4 拍里每 4 拍画一条竖线（小节线）隔开，每一格就是一个小节。',
    aliases: ['measure', '竖线', '小节线'],
    path: '/practice/repertoire',
    pathLabel: '在曲目慢练里看小节循环',
  },
  {
    id: 'time-signature',
    term: '拍号（4/4、3/4、6/8）',
    english: 'Time Signature',
    category: 'rhythm',
    plain: '谱子开头像分数一样的两个数字：下面说“谁算一拍”，上面说“每小节有几拍”。',
    example: '4/4 拍是“四分音符为一拍、每小节 4 拍”（流行歌最常见）；3/4 拍像圆舞曲“嘭恰恰”。',
    aliases: ['节拍号', '四四拍', '三四拍', '六八拍'],
    demo: { label: '听 3/4 拍强弱弱', seq: 'C4:1 E4:1 G4:1 C4:1 E4:1 G4:1', tempo: 112, voice: 'piano' },
    path: '/practice/rhythm',
    pathLabel: '去节拍器听不同拍号',
    popular: true,
  },
  {
    id: 'bpm',
    term: 'BPM / 速度',
    english: 'Beats Per Minute',
    category: 'rhythm',
    plain: '每分钟有多少拍；数字越小越慢、越适合新手慢练，数字越大越快。',
    example: '60 BPM 刚好每秒 1 拍；练新曲先从 60–75 BPM 开始，稳了再慢慢加速。',
    aliases: ['拍速', '速度', 'tempo'],
    path: '/practice/rhythm',
    pathLabel: '去节拍器测拍速',
  },
  {
    id: 'dotted-note',
    term: '附点音符',
    english: 'Dotted Note',
    category: 'rhythm',
    plain: '音符右边多一个小黑点，意思是把原来的时长再拉长一半（变成 1.5 倍）。',
    example: '四分音符原本 1 拍，加了附点（如 3.）就变成 1.5 拍；二分音符 2 拍加附点变 3 拍。',
    aliases: ['附点', '1.5拍', 'dot'],
    demo: { label: '听附点一长一短律动', seq: 'C4:1.5 D4:0.5 E4:1.5 D4:0.5 C4:2', tempo: 92, voice: 'piano' },
    path: '/lesson/rh1-05',
    pathLabel: '去学附点与延音线',
    popular: true,
  },
  {
    id: 'tie',
    term: '延音线',
    english: 'Tie',
    category: 'rhythm',
    plain: '一条弧线把两个“相同音高”的音连起来，只弹第一个音，但时值把两个加在一起。',
    example: '如果两个 5 用弧线连着，第二个 5 不重新按键，而是让第一个 5 继续响下去。',
    aliases: ['连音线', '同音连线'],
    demo: { label: '听延音持续效果', seq: 'E4:2 E4:1 G4:3', tempo: 96, voice: 'piano' },
    path: '/lesson/rh1-05',
    pathLabel: '去学延音线',
  },
  {
    id: 'rest',
    term: '休止符',
    english: 'Rest',
    category: 'rhythm',
    plain: '“先别出声，但心里照样数拍”的静音记号；在简谱里写成数字 0。',
    example: '休止符不是偷懒停顿，恰恰是让旋律有呼吸感和律动的关键留白。',
    aliases: ['静音', '简谱0', '空拍'],
    demo: { label: '听带休止的节奏呼吸', seq: 'C4:1 r:1 E4:1 r:1 G4:2', tempo: 100, voice: 'piano' },
  },
  {
    id: 'syncopation',
    term: '切分音',
    english: 'Syncopation',
    category: 'rhythm',
    plain: '故意把原本轻的弱拍或后半拍弹重并拉长，制造“踩空又弹回来”的摇摆推进感。',
    example: '正常 4/4 拍重音在 1、3 拍；切分节奏常出现“短—长—短”（半拍+一拍+半拍）的跳动感。',
    aliases: ['切分', '反拍', '切分节奏'],
    demo: { label: '听典型切分短-长-短', seq: 'C4:0.5 E4:1 G4:0.5 E4:0.5 G4:1 C5:0.5', tempo: 96, voice: 'piano' },
    path: '/practice/dictation',
    pathLabel: '去节奏听写练切分',
    popular: true,
  },
  {
    id: 'triplet',
    term: '三连音',
    english: 'Triplet',
    category: 'rhythm',
    plain: '把本来装 2 个音的一拍，均匀塞进 3 个等长的音，听起来像“哒哒哒”滚过去。',
    example: '一拍里念“葡-萄-干”三个字一样均匀，简谱和五线谱上方会标一个数字 3。',
    aliases: ['三连', '3连音'],
    demo: {
      label: '听均匀三连音',
      seq: 'C4:1/3 D4:1/3 E4:1/3 G4:1 C5:1/3 B4:1/3 A4:1/3 G4:1',
      tempo: 84,
      voice: 'piano',
    },
    path: '/practice/dictation',
    pathLabel: '去听写里试三连音',
  },
  {
    id: 'anacrusis',
    term: '弱起小节',
    english: 'Anacrusis / Pickup Bar',
    category: 'rhythm',
    plain: '乐曲开头第一小节不满整小节，先在弱拍起个头，把重音留给下一小节第一拍。',
    example: '《祝你生日快乐》开头的“祝你”就是弱起，真正重拍落在“生”字上。',
    aliases: ['不完全小节', '弱拍起'],
  },
  {
    id: 'repeat-sign',
    term: '反复记号',
    english: 'Repeat Sign',
    category: 'rhythm',
    plain: '双竖线旁加两个小圆点 `|:` 和 `:|`，意思是把中间这一段再完整演奏一遍。',
    example: '既能省去抄两遍谱子的麻烦，也能在慢练时直接看清段落循环范围。',
    aliases: ['重复记号', '循环'],
  },

  // --- 音高与记谱 ---
  {
    id: 'pitch-solfege',
    term: '音名与唱名（CDEFGAB / do re mi）',
    english: 'Pitch Name & Solfège',
    category: 'pitch',
    plain: '音名（C D E F G A B）是琴键的固定身份证号；唱名（do re mi fa sol la si）是按调子唱出来的相对位置。',
    example: '在 C 大调里，C 键就唱 do；但换到 G 大调时，G 键变成新的 do（1=G）。',
    aliases: ['音名', '唱名', 'do re mi', 'cdefgab'],
    demo: {
      label: '听 C 大调 1–7 音阶',
      seq: 'C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:1',
      tempo: 100,
      voice: 'piano',
    },
    path: '/practice/sing',
    pathLabel: '去跟唱音阶',
    popular: true,
  },
  {
    id: 'jianpu',
    term: '简谱（数字谱）',
    english: 'Numbered Musical Notation',
    category: 'pitch',
    plain: '用数字 1–7 表示音高、上下加点表示高低八度、加下划线缩短时值、加横线拉长时值的直观记谱法。',
    example: '1 2 3 4 5 6 7 对应 do re mi fa sol la si；0 是休止；下方一条横线（如 5_）表示半拍。',
    aliases: ['数字谱', '减时线', '增时线'],
    path: '/practice/compose',
    pathLabel: '去简谱写谱台动手试',
    popular: true,
  },
  {
    id: 'staff',
    term: '五线谱',
    english: 'Staff / Stave',
    category: 'pitch',
    plain: '用五条平行横线和四个线间表示音高的国际通用乐谱：音符画得越高，声音就越高。',
    example: '就像一把竖着的梯子，音符在线和间之间每上一格，音高就往高走一个台阶。',
    aliases: ['线谱', '识谱', '五线'],
    path: '/practice/sight',
    pathLabel: '去视奏练习识谱',
  },
  {
    id: 'clef',
    term: '谱号（高音 / 低音 / 中音谱号）',
    english: 'Clef (Treble / Bass / Alto)',
    category: 'pitch',
    plain: '画在五线谱最左边的“坐标锚点”，用来规定五条线具体对应哪几个音高。',
    example: '高音谱号适合右手、女声、吉他和笛子；低音谱号适合钢琴左手、贝斯和大提琴。',
    aliases: ['高音谱号', '低音谱号', '中音谱号', 'G谱号', 'F谱号'],
    path: '/practice/repertoire',
    pathLabel: '在双手谱里对照高低音谱号',
  },
  {
    id: 'grand-staff',
    term: '大谱表',
    english: 'Grand Staff',
    category: 'pitch',
    plain: '把高音谱表（上）和低音谱表（下）用大括号绑在一起，最常用来记钢琴双手谱。',
    example: '上面一行右手弹旋律，下面一行左手弹低音伴奏，上下对齐的音要同时按下。',
    aliases: ['双手谱', '钢琴谱'],
    path: '/practice/repertoire',
    pathLabel: '看《小星星》双手大谱表',
  },
  {
    id: 'octave',
    term: '八度',
    english: 'Octave',
    category: 'pitch',
    plain: '两个同名但一高一低的音（如中音 1 和高音 1̇），高频正好是低频的两倍，听起来像“同一个音的高矮双胞胎”。',
    example: '简谱数字上方加一点（1̇）就高一个八度，下方加一点（5̣）就低一个八度。',
    aliases: ['高八度', '低八度', '纯八度'],
    demo: { label: '听 C4 与高八度 C5', seq: 'C4:1 C5:1 C4+C5:2', tempo: 84, voice: 'piano' },
  },
  {
    id: 'semitone-tone',
    term: '半音与全音',
    english: 'Semitone & Whole Tone',
    category: 'pitch',
    plain: '钢琴上紧挨着的两个键（不论黑白）距离叫半音；中间隔着一个键的距离叫全音（= 2 个半音）。',
    example: '吉他指板上相邻两品正好是一个半音；3 到 4、7 到高音 1 之间没有黑键，天生是半音。',
    aliases: ['半音', '全音', '小二度', '大二度'],
    demo: { label: '先听半音(E-F)再听全音(C-D)', seq: 'E4:1 F4:1 r:0.5 C4:1 D4:1', tempo: 88, voice: 'piano' },
    path: '/practice/piano',
    pathLabel: '在虚拟钢琴上对照黑白键',
  },
  {
    id: 'accidental',
    term: '升号 ♯ / 降号 ♭ / 还原号 ♮',
    english: 'Accidentals',
    category: 'pitch',
    plain: '临时微调音高的三个符号：升号高半音、降号低半音、还原号取消之前的升降恢复原音。',
    example: 'C 键往右紧挨着的黑键既可以叫 ♯C（升 C），也可以叫 ♭D（降 D），同一个琴键两个名字。',
    aliases: ['变音记号', '升号', '降号', '还原号', '黑键'],
    demo: { label: '听 C → ♯C → D 的半音爬升', seq: 'C4:1 C#4:1 D4:1.5', tempo: 84, voice: 'piano' },
  },
  {
    id: 'ledger-line',
    term: '加线',
    english: 'Ledger Line',
    category: 'pitch',
    plain: '当音符太高或太低、跑出五条线之外时，临时给这个音符画的短横线。',
    example: '钢琴最常用的中央 C（C4），在高音谱号里正好坐落在下加一线上。',
    aliases: ['下加一线', '上加一线'],
  },

  // --- 音阶与调性 ---
  {
    id: 'major-minor',
    term: '大调与小调',
    english: 'Major & Minor',
    category: 'scale',
    plain: '最常见的两种“情绪调色板”：大调通常明亮开朗，小调通常温柔、深情或带点忧郁。',
    example: '《小星星》《欢乐颂》都是明亮的大调；许多抒情民谣和古风曲偏爱小调。',
    aliases: ['大调', '小调', '自然大调', '自然小调'],
    demo: {
      label: '对比 C 大调与 C 小调起步',
      seq: 'C4:0.5 D4:0.5 E4:0.5 G4:1 r:0.5 C4:0.5 D4:0.5 Eb4:0.5 G4:1',
      tempo: 92,
      voice: 'piano',
    },
    popular: true,
  },
  {
    id: 'key-signature',
    term: '调号（1=C、1=G）',
    english: 'Key Signature',
    category: 'scale',
    plain: '写在每行五线谱谱号旁边的固定升号或降号，告诉你整首曲子以哪个音做“家”（主音 do）。',
    example: 'G 大调调号有 1 个升号（♯F），所以整首曲子里的 F 都要默认升半音，不用每小节重复写。',
    aliases: ['调性', '升降号', '1=C', '1=G'],
    path: '/practice/dictation',
    pathLabel: '用五度圈查全部 12 调调号',
  },
  {
    id: 'circle-of-fifths',
    term: '五度圈',
    english: 'Circle of Fifths',
    category: 'scale',
    plain: '把 12 个调按“顺时针每次加 1 个升号、逆时针每次加 1 个降号”排成的钟表盘速查图。',
    example: '忘了 D 大调有几个升号？在五度圈里顺时针数 2 格（C→G→D），立刻知道是 2 个升号！',
    aliases: ['五度循环', '调号表'],
    path: '/practice/dictation',
    pathLabel: '打开互动五度圈',
    popular: true,
  },
  {
    id: 'pentatonic',
    term: '五声音阶',
    english: 'Pentatonic Scale',
    category: 'scale',
    plain: '只用 1 2 3 5 6（宫商角徵羽）五个音组成的音阶，去掉容易刺耳的半音，怎么组合都好听。',
    example: '《茉莉花》和大量中国传统器乐、民歌与摇滚即兴都用五声音阶，是最适合新手即兴写旋律的工具。',
    aliases: ['宫商角徵羽', '五声', '中国五声'],
    demo: {
      label: '听中国五声音阶 1 2 3 5 6 1̇',
      seq: 'C4:0.5 D4:0.5 E4:0.5 G4:0.5 A4:0.5 C5:1.5',
      tempo: 96,
      voice: 'piano',
    },
    path: '/practice/compose',
    pathLabel: '去写谱台玩五声模板',
  },
  {
    id: 'tonic-leading',
    term: '主音与导音',
    english: 'Tonic & Leading Tone',
    category: 'scale',
    plain: '主音（1 / do）是整首曲子最有“回家安定感”的音；导音（7 / si）紧挨着主音，听起来悬在半空，强烈想回到主音。',
    example: '试着唱 1 2 3 4 5 6 7 然后突然停住，心里是不是特别难受、想补上最后一个高音 1？那就是导音的拉力。',
    aliases: ['主音', '导音', '归属感'],
    demo: { label: '听 7 → 1̇ 的解决感', seq: 'G4:1 A4:1 B4:1.5 C5:2', tempo: 88, voice: 'piano' },
  },
  {
    id: 'transposition',
    term: '移调',
    english: 'Transposition',
    category: 'scale',
    plain: '保持旋律的相对高低不变，把整首歌整体搬高或搬低到更适合嗓音或乐器的音区。',
    example: 'KTV 里的“降两个 Key”就是移调；简谱只要改开头的 1=C 为 1=G，数字本身完全不用变。',
    aliases: ['转调', '升降key', '移调乐器'],
  },
  {
    id: 'relative-minor',
    term: '关系大小调',
    english: 'Relative Major & Minor',
    category: 'scale',
    plain: '共享完全相同调号（同一套黑白键）、但主音不同的一对大调和小调。',
    example: 'C 大调（以 1 为中心）和 a 小调（以 6 为中心）都完全不带升降号，是一对关系大小调。',
    aliases: ['平行大小调', '关系小调'],
    path: '/practice/dictation',
    pathLabel: '在五度圈内外圈对照看',
  },

  // --- 和弦与和声 ---
  {
    id: 'interval',
    term: '音程',
    english: 'Interval',
    category: 'harmony',
    plain: '两个音之间的音高距离，按包含几个音级叫二度、三度、五度、八度等。',
    example: '从 1 到 5 数了 1-2-3-4-5 共五个字，所以叫纯五度；听音训练的核心就是记住每种音程的“味道”。',
    aliases: ['度数', '大三度', '纯五度', '听音'],
    demo: { label: '听大三度(1-3)与纯五度(1-5)', seq: 'C4:0.8 E4:1 r:0.5 C4:0.8 G4:1.2', tempo: 92, voice: 'piano' },
    path: '/practice/ear',
    pathLabel: '去音程听辨练耳朵',
  },
  {
    id: 'triad',
    term: '三和弦（大三 / 小三和弦）',
    english: 'Triad',
    category: 'harmony',
    plain: '三个音叠在一起同时发声的最基础和弦：大三和弦阳光稳重（1-3-5），小三和弦柔和忧郁（6-1-3）。',
    example: '吉他弹唱里最先学的 C、G、Am、Em 全都是三和弦。',
    aliases: ['和弦', '大三和弦', '小三和弦', 'C和弦', 'Am和弦'],
    demo: { label: '对比 C 大三和弦与 Am 小三和弦', seq: 'C4+E4+G4:2 r:0.5 A3+C4+E4:2', tempo: 84, voice: 'piano' },
    path: '/practice/guitar',
    pathLabel: '在吉他指板看和弦按法',
    popular: true,
  },
  {
    id: 'seventh-chord',
    term: '七和弦',
    english: 'Seventh Chord',
    category: 'harmony',
    plain: '在三和弦上面再多叠一个音（总共 4 个音），色彩更丰富、更有爵士或流行抒情味道。',
    example: '像 G7（5-7-2-4）自带明显的张力，听完特别想稳稳落回到 C 和弦（1-3-5）。',
    aliases: ['属七和弦', 'G7', '大七和弦'],
    demo: { label: '听 G7 解决到 C 和弦', seq: 'G3+B3+D4+F4:2 C4+E4+G4:2', tempo: 84, voice: 'piano' },
  },
  {
    id: 'progression',
    term: '和弦进行与级数（I–IV–V–I）',
    english: 'Chord Progression',
    category: 'harmony',
    plain: '一串按顺序接力推进的和弦套路；用罗马数字 I、IV、V、vi 表示，方便在任何调上套用。',
    example: '经典的 1-6-4-5（I–vi–IV–V）套路支撑了成千上万首流行歌；简谱写谱台的低音伴奏就是按它选的。',
    aliases: ['级数', '和弦套路', '1645', '卡农进行'],
    demo: {
      label: '听 I–vi–IV–V–I 进行',
      seq: 'C3+E4+G4:1.5 A2+C4+E4:1.5 F3+A4+C5:1.5 G2+B3+D4:1.5 C3+E4+G4:2',
      tempo: 92,
      voice: 'piano',
    },
    path: '/practice/dictation',
    pathLabel: '去听辨和弦进行',
  },
  {
    id: 'inversion',
    term: '和弦转位',
    english: 'Inversion',
    category: 'harmony',
    plain: '把和弦里的那几个音换一下上下顺序（比如不用 1 在最底，改用 3 或 5 垫底），让低音线条更丝滑。',
    example: 'C 和弦原位是 1-3-5，把 1 挪到最上面变成 3-5-1̇ 就是第一转位，听感更轻盈流动。',
    aliases: ['转位', '第一转位', '低音线条'],
  },
  {
    id: 'arpeggio',
    term: '分解和弦 / 琶音',
    english: 'Arpeggio / Broken Chord',
    category: 'harmony',
    plain: '不把和弦里的音同时砸下去，而是像流水一样一个接一个依次弹出来。',
    example: '抒情钢琴伴奏和吉他指弹里最常用的手法，能让原本僵硬的和弦立刻变得温柔有流动性。',
    aliases: ['琶音', '分解', '柱式和弦'],
    demo: {
      label: '听 C 和弦琶音流动感',
      seq: 'C4:0.5 E4:0.5 G4:0.5 C5:0.5 G4:0.5 E4:0.5 C4:1',
      tempo: 108,
      voice: 'guitar',
    },
  },
  {
    id: 'four-part-harmony',
    term: '四部和声与平行五八度',
    english: 'Four-Part Harmony (SATB)',
    category: 'harmony',
    plain:
      '把音乐分成女高、女低、男高、男低四个声部合唱式的古典和声写法；进阶乐理里常避免两声部同时平行移动五度或八度以保持声部独立。',
    example: '零基础可以先跳过它，等学到 L4–L5 编配和声时再用练习室的检查器练手。',
    aliases: ['四部和声', 'SATB', '平行五度', '平行八度', '声部进行'],
    path: '/practice/chorale',
    pathLabel: '打开四部和声检查器',
  },

  // --- 乐器与演奏 ---
  {
    id: 'tablature',
    term: '六线谱（TAB）',
    english: 'Tablature',
    category: 'playing',
    plain: '吉他等弹拨乐器专用的“指板地图”：六条横线代表六根弦，线上的数字告诉你左手按第几品。',
    example: '最上面那条线是 1 弦（最细、音最高），写着 0 表示空弦不按，写着 3 表示按第 3 品。',
    aliases: ['tab', '吉他谱', '品位'],
    path: '/practice/guitar',
    pathLabel: '去吉他指板对照看',
  },
  {
    id: 'barre-chord',
    term: '大横按 / 小横按',
    english: 'Barre Chord',
    category: 'playing',
    plain: '吉他或尤克里里上，用左手食指像“夹子”一样同时压住同一品的全部或部分琴弦。',
    example: '最出名的 F 和弦就是大横按第一关：诀窍是用食指偏外侧硬边贴近品丝发力，别死抠指肚。',
    aliases: ['横按', 'F和弦', '大横按', '封闭和弦'],
    path: '/practice/guitar',
    pathLabel: '去看吉他指板与和弦图',
  },
  {
    id: 'strumming',
    term: '扫弦',
    english: 'Strumming',
    category: 'playing',
    plain: '吉他或尤克里里右手顺着琴弦自上而下或自下而上一次扫过几根弦，形成节奏感强的伴奏。',
    example: '箭头向下（↓）是从低音弦扫到高音弦，箭头向上（↑）相反，放松手腕像甩水珠一样自然。',
    aliases: ['下扫', '上扫', '节奏型'],
    path: '/practice/ukulele',
    pathLabel: '去尤克里里试听扫弦',
  },
  {
    id: 'harmonic',
    term: '泛音',
    english: 'Harmonic',
    category: 'playing',
    plain: '手指轻轻虚点琴弦特定等分点而不压实，发出的空灵、像风铃般清透的高音。',
    example: '古琴、古筝、吉他第 12 品与小提琴都很常用泛音来制造清澈的尾音。',
    aliases: ['自然泛音', '人工泛音'],
  },
  {
    id: 'yaozhi',
    term: '摇指与轮指',
    english: 'Tremolo (Yaozhi / Lunzhi)',
    category: 'playing',
    plain: '民族弹拨乐器通过快速连续拨弦，把原本“叮”一下就消散的颗粒音连成长线条歌唱感。',
    example: '古筝靠大指快速来回托劈叫“摇指”，琵琶五指依次轮流弹出叫“轮指”。',
    aliases: ['摇指', '轮指', '长音'],
    path: '/courses/guzheng',
    pathLabel: '去古筝课程了解',
  },
  {
    id: 'glissando',
    term: '滑音 / 揉弦',
    english: 'Slide / Vibrato',
    category: 'playing',
    plain: '滑音让音高顺滑地从一个音“滑”到另一个音；揉弦让长音微微波动，像人声歌唱一样有温度。',
    example: '二胡、古筝的韵味一大半来自按滑音和揉弦，吉他上则常叫滑弦与推弦。',
    aliases: ['滑音', '揉弦', '推弦', '韵味'],
  },
  {
    id: 'breath-support',
    term: '气息支撑（腹式呼吸）',
    english: 'Breath Support',
    category: 'playing',
    plain: '唱歌或吹奏竖笛、长笛、萨克斯、口笛时，吸气沉到腰腹四周、呼气稳定均匀送出，而不是耸肩硬憋喉咙。',
    example: '试着像闻花香一样吸气，再像吹灭远处的蜡烛一样细长呼气，声音立刻稳得多。',
    aliases: ['腹式呼吸', '气息', '换气', '共鸣'],
    path: '/courses/voice',
    pathLabel: '去声乐气息课练习',
  },
  {
    id: 'fingering-position',
    term: '指法与把位',
    english: 'Fingering & Position',
    category: 'playing',
    plain: '提前约定好哪根手指按哪个音、手掌停留在琴颈或琴键的哪个区域，避免弹着弹着“手指打架”。',
    example: '钢琴常用数字 1–5 代表大拇指到小指；学会穿指和跨指就能流畅弹出超过五个音的音阶。',
    aliases: ['指法', '把位', '穿指', '跨指'],
    path: '/lesson/piano-1',
    pathLabel: '看钢琴手型与指法课',
  },

  // --- 表情与练习 ---
  {
    id: 'dynamics',
    term: '力度记号（p / mf / f）',
    english: 'Dynamics',
    category: 'expression',
    plain: '控制声音轻重的标记：p 表示轻（piano），mf 表示中强，f 表示强（forte）。',
    example: '同一句旋律轻弹一次、强弹一次，立刻有了讲故事般的层次，不再像机器人平铺直叙。',
    aliases: ['强弱', '力度', '渐强', '渐弱', 'crescendo'],
  },
  {
    id: 'legato-staccato',
    term: '连奏与断奏',
    english: 'Legato & Staccato',
    category: 'expression',
    plain: '连奏是前一个音顺滑接到后一个音不留缝隙；断奏（音符上下加圆点）则是短促轻巧弹跳。',
    example: '连奏像在冰面上滑行，断奏像小雨滴轻轻弹起。',
    aliases: ['连奏', '断奏', '跳音', '顿音'],
  },
  {
    id: 'phrase-form',
    term: '乐句与曲式（A–B–A′）',
    english: 'Phrase & Musical Form',
    category: 'expression',
    plain: '乐句是音乐里的“一句话”；把几段乐句按重复与对比拼起来的结构就叫曲式（如三段体 A–B–A′）。',
    example: '《小星星》就是标准 A–B–A′：学会前 4 小节（A）和中间 4 小节（B），整首 12 小节你就全会了！',
    aliases: ['乐句', '曲式', '三段体', 'ABA', '排练记号'],
    path: '/practice/repertoire',
    pathLabel: '在《小星星》里看 A–B–A′ 分段',
  },
  {
    id: 'ear-training',
    term: '视唱练耳',
    english: 'Sight-Singing & Ear Training',
    category: 'expression',
    plain: '“视唱”是看着谱就能唱准音高节奏，“练耳”是听到声音就能分辨是什么音程、节奏或和弦。',
    example: '每天花 3 分钟在练习室猜 5 道音程题，坚持两周就能明显听出旋律走向。',
    aliases: ['练耳', '视唱', '听辨', '音感'],
    path: '/practice/ear',
    pathLabel: '去音程听辨试 3 分钟',
  },
  {
    id: 'sight-reading',
    term: '视奏',
    english: 'Sight-Reading',
    category: 'expression',
    plain: '拿到一份没练过的新谱，直接看着谱慢速、不停顿地演奏出来的能力。',
    example: '诀窍是“慢而不断、眼睛提前看半小节”，不怕偶尔弹错，就怕停下来重来。',
    aliases: ['视读', '读谱'],
    path: '/practice/sight',
    pathLabel: '去视奏练习抽一条新旋律',
  },
  {
    id: 'musicxml',
    term: 'MusicXML 乐谱文件',
    english: 'MusicXML',
    category: 'expression',
    plain: '跨软件通用的电子乐谱标准格式，就像文字里的 Word / PDF。',
    example:
      '你在本站简谱写谱台写完旋律后导出 .musicxml，可以直接拖进 MuseScore、GarageBand 或 Sibelius 继续排版打印。',
    aliases: ['xml', '导出乐谱', '打谱软件', 'musescore'],
    path: '/practice/compose',
    pathLabel: '去写谱台导出 .musicxml',
  },
];

const termById = new Map(glossaryTerms.map(item => [item.id, item]));

export function findGlossaryTerm(id: string): GlossaryTerm | undefined {
  return termById.get(id);
}

/** Filters glossary terms by search query and optional category. */
export function searchGlossary(query: string, category: GlossaryCategory | 'all' = 'all'): GlossaryTerm[] {
  const clean = query.trim().toLowerCase();
  return glossaryTerms.filter(item => {
    if (category !== 'all' && item.category !== category) return false;
    if (!clean) return true;
    const haystack = [item.term, item.english, item.plain, item.example, ...(item.aliases ?? [])]
      .join(' ')
      .toLowerCase();
    return clean.split(/\s+/).every(token => haystack.includes(token));
  });
}

/** Automatically detects music glossary terms mentioned in a lesson's text for instant in-lesson lookup. */
export function detectLessonTerms(text: string, limit = 8): GlossaryTerm[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const scored: { item: GlossaryTerm; score: number }[] = [];
  for (const item of glossaryTerms) {
    // Strip parenthetical explanations to match the core Chinese term cleanly.
    const core = item.term.replace(/（[^）]*）/g, '').trim();
    const parts = core
      .split(/[/、\s]+/)
      .map(s => s.trim())
      .filter(s => s.length >= 2);
    let score = 0;
    for (const part of parts) {
      if (lower.includes(part.toLowerCase())) score += 3;
    }
    for (const alias of item.aliases ?? []) {
      if (alias.length >= 2 && lower.includes(alias.toLowerCase())) score += 2;
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(entry => entry.item);
}

export type GlossarySegment = { kind: 'text'; text: string } | { kind: 'term'; text: string; term: GlossaryTerm };

// Build a deterministic longest-first regex of unambiguous music terms (>= 2 chars) for inline prose tooltips.
const inlineLookup = new Map<string, GlossaryTerm>();
for (const item of glossaryTerms) {
  const core = item.term.replace(/（[^）]*）/g, '').trim();
  const candidates = [
    ...core.split(/[/、\s]+/).map(s => s.trim()),
    ...(item.aliases ?? []).filter(
      a =>
        ![
          '速度',
          '循环',
          '静音',
          '度数',
          '力度',
          '强弱',
          '呼吸',
          '换气',
          '共鸣',
          '分解',
          '黑键',
          '韵味',
          '长音',
          '读谱',
          '听音',
          '听辨',
          '练耳',
          '和弦',
        ].includes(a),
    ),
  ].filter(word => word.length >= 2 && !/^[0-9=.+-]+$/.test(word));
  for (const word of candidates) {
    const key = word.toLowerCase();
    if (!inlineLookup.has(key)) inlineLookup.set(key, item);
  }
}
const inlineKeywords = [...inlineLookup.keys()].sort((a, b) => b.length - a.length);
const inlineRegex = new RegExp(
  `(${inlineKeywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'gi',
);

/** Splits prose into plain text and first-occurrence clickable glossary terms (non-noisy). */
export function annotateGlossaryTerms(text: string, seen: Set<string> = new Set()): GlossarySegment[] {
  if (!text) return [];
  const segments: GlossarySegment[] = [];
  let cursor = 0;
  inlineRegex.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = inlineRegex.exec(text)) !== null) {
    const matchedText = match[0];
    const term = inlineLookup.get(matchedText.toLowerCase());
    if (!term || seen.has(term.id)) continue;
    if (match.index > cursor) segments.push({ kind: 'text', text: text.slice(cursor, match.index) });
    segments.push({ kind: 'term', text: matchedText, term });
    seen.add(term.id);
    cursor = match.index + matchedText.length;
  }
  if (cursor < text.length) segments.push({ kind: 'text', text: text.slice(cursor) });
  return segments;
}
