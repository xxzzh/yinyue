# 结构与扩展

## 当前结构

- `src/data.ts`：课程、知识段落、互动类型、题目与解释。
- `src/music.ts`：Tonal 音高计算、吉他指板与和弦、音程题、拍速计算、MusicXML 谱例。
- `src/audio.ts`：零依赖原生 Web Audio 合成器与前瞻调度器（取代原 333 kB Tone.js），在用户手势同步触发时立即解锁 `AudioContext`，内置钢琴、拨弦、管乐、卡林巴、节拍器与鼓组音色，并提供 `noteToFreq` 纯函数。
- `src/staff-layout.ts` 与 `src/StaffSvg.tsx`：基于简谱 AST 的纯 SVG 五线谱排版与渲染器（取代原 1.37 MB OpenSheetMusicDisplay），支持高低中音谱号、双手大谱表、12 调调号、加线、连音线、三连音、八分/十六分音符自动连杠（♫）、排练记号、播放实时同步高亮、A–B 小节循环底色与点音试听。
- `src/progress.ts`：无 UI 的进度模型、日期、活动、去重完成、连续天数与导入校验。
- `src/state.tsx`：本地持久化、统一活跃计时与提示信息；学习秒数采用 30 秒节流聚合（并在暂停、`visibilitychange`/`pagehide` 时立即落盘），并拆分 `LearningActionsContext` 与 `LearningContext`，避免纯交互工具随计时每秒重渲染。
- `src/learning.ts`：稳定的 React Context 与 hooks（`useLearning` / `useLearningActions`），和组件导出分离以支持开发热更新。
- `src/search-engine.ts` 与 `src/CommandPalette.tsx`：全局 `Ctrl+K` 瞬时聚合搜索，覆盖 1,534 节课程、203 门课程/乐器、48 条音乐术语、18 项练习工具与 6 首完整入门曲目，支持常见中文乐理同义词直达。
- `src/glossary.ts`、`src/GlossaryPage.tsx`、`src/GlossaryDrawer.tsx` 与 `src/GlossaryText.tsx`：面向零基础的大白话音乐术语词典（48 条，分 6 类，部分附原生 Web Audio 一键声音示范），支持独立词典页、`Ctrl+K` 直查、课内顶栏“术语速查”抽屉自动识别本课术语，以及课内正文首次出现术语的**原地点击浮窗解释与试听**。
- `src/wav-export.ts` 与 `src/ComposerWidget.tsx`：简谱写谱台支持多首本地作品集管理、零依赖纯前端 16-bit PCM `.wav` 音频导出、2× 高清五线谱 `.png` 图片导出以及 `.musicxml` 导出。
- `src/repertoire.ts` 与 `src/RepertoireWidget.tsx`：20 首完整公版/传统入门曲库（覆盖钢琴、吉他、葫芦丝、古筝、卡林巴、竖笛与声乐），支持按难度/乐器筛选、A–B 小节慢速循环以及**“弹对才前进”跟弹模式**（屏幕键盘 / 电脑键盘 / Web MIDI / 本地麦克风收音与移调乐器适配）。
- `src/StarterPlayCard.tsx`：首次进入首页时的 10 秒可发声弹奏引导条（直接点击或敲 1–7 键弹出《小星星》第一句），学完第 1 课后自动切回日常复习视图。
- `src/Tools.tsx`：钢琴、吉他、听音、节拍器、视唱、乐谱等工具。
- `src/midi.ts`：可独立测试的 MIDI 连接生命周期；合并等待中的权限请求，卸载后忽略返回结果，按设备状态增删本页事件监听，不覆盖其他监听者。
- `src/App.tsx`：分组式外壳导航（带到期复习提醒徽章）、顶栏全局搜索与快捷音量/静音滑块、学习概览、课程目录搜索与个人学习设置；重型页面、配图组件与阅读器分别拆分为 `src/PracticePage.tsx`、`src/ProgressPage.tsx`、`src/LessonReader.tsx`（全屏沉浸式“左文右器”双栏专注模式）、`src/CourseVisual.tsx`、`src/CommandPalette.tsx` 按需加载。
- `src/SecondBatchWidgets.tsx` 与 `src/second-batch-guides.ts`：尤克里里四弦和弦图、17 键卡林巴互动键位图与英式高音竖笛指孔图（纯 SVG + 合成参考音，按需加载），用于第二批乐器课程与练习室。
- `public/manifest.webmanifest` 与 `public/sw.js`：轻量 PWA 离线缓存（导航网络优先、哈希静态资源与媒体缓存优先），兼容 GitHub Pages 子路径与本地静态服务。
- `src/Art.tsx`：原创 SVG 音乐插画；有配图的乐器课程改用 `InstrumentImage` 显示真实照片。
- `src/instrument-guides.ts`：每件乐器的使用说明与演奏指南链接，及排序去重规则 `playingGuides`。
- `src/curriculum.ts`：分级学习路线（[大纲](curriculum-outline.md)）：阶段、能力轴、主线与乐器线单元、解锁规则和下一步推荐。用 `lesson.id` 引用现有课程，规划中的课程只存标题。
- `src/curriculum-content.ts`：阶段测验题与乐器线各阶段的技术、曲目方向；只由学习路线页加载。
- `src/Path.tsx`：学习路线页、阶段测验、定级测验和 L5 结业作品集自评（按需加载）。
- `src/core-lessons.ts`：主线 L0、L1 的课程正文与题目，以及原有 8 节主线课的追加题目；`src/core-l2-lessons.ts` 至 `src/core-l5-lessons.ts` 分别包含 40、40、35、30 节。乐理、视唱练耳两门课程按路线顺序排列这些课（节奏与练耳课归视唱练耳，其余归乐理）。
- `src/dictation.ts`：节奏听写与旋律听写的出题（纯函数，按种子生成）。节奏以“一拍”为单位（`BeatCell`），延长只跟在四分音符或延长之后，最后一拍不是休止；旋律听写复用 `sightReading` 的级进旋律。测试检查每题小节拍数与起止音。节奏积木含三连音与小切分；旋律听写可开启四、五度跳进。
- `src/voice-leading.ts`：四部和声检查（纯函数）：音域、相邻上方声部不超过八度、交叉与超越、平行五八度（错误）、反向五八度与外声部隐伏五八度（提示）、超过八度的跳进与增二度、增四度进行，以及和弦名称（含转位和省略五音）。课程中的四部和声练习都附参考答案，测试用检查器逐一核对。
- `src/lesson-kit.ts`：写课程用的 `q`、`lesson` 小工具（M4 起的课程文件使用）。`lesson` 会按课程编号把每题的选项循环移位，让正确答案的位置在 A–D 间分布，作者写题时不必刻意安排。
- `src/catalog-content.ts`：目录课程与它们原有的课（乐理、练耳与各乐器的入门课、中国与世界乐器），并补上 `src/core-extras.ts` 中八节原有主线课的追加题。`src/data.ts` 在它之上加入主线与五条乐器线的课程并按路线排序，是测试和索引脚本使用的完整数据。
- `src/harmony.ts`：和弦进行听辨的出题（以 I 开头、相邻和弦不同，按种子生成）与 C 大调的和弦排列，以及五度圈数据（调号、关系小调、F♯/G♭ 等音调）。纯函数，测试检查五度关系与调号。
- `src/jianpu.ts`：简谱文本格式的解析、播放事件与 MusicXML 转换，以及听辨示例的简短音序格式。三连音写作 `{1_ 2_ 3_}`；简谱示例可带段落标记 `marks`，在五线谱上写成排练记号；有三连音时 MusicXML 改用十二分之一拍为单位并加三连音括号；支持高音、低音与中音谱号；音序长度可写分数（如 `C4:1/3`）。均为纯函数，课程里的每段简谱都由测试检查小节拍数。
- `src/piano-lessons.ts`、`src/guitar-lessons.ts`、`src/voice-lessons.ts`、`src/guzheng-lessons.ts`、`src/koudi-lessons.ts`：五条乐器线 L0–L2 的课程；`src/piano-l3-lessons.ts` 等五个 `*-l3-lessons.ts` 与五个 `*-l4-lessons.ts`：各线 L3、L4 各 20 节；`src/pitch.ts`：单音音高检测（YIN）与音名换算，纯函数，用合成音测试；`src/tab.ts`：六线谱文本格式的解析与播放事件（纯函数，测试检查每小节拍数）；`src/instrument-lesson-plans.ts`：各乐器线尚未编写课程的逐节工作标题（只随学习路线页加载）；`src/instrument-order.ts`：各乐器线每阶段已上线课程的 ID 顺序（只含 ID，供首屏的学习路线使用，`data.ts` 也按它排列乐器课程）。
- `src/LessonWidgets.tsx`：简谱卡片（播放高亮、慢速、五线谱对照、左右手大谱表）、听辨示例列表、题目试听按钮、跟弹关卡（按音域加宽的键盘，屏幕与 MIDI 输入，逐音核对音高并计算节奏比例吻合度）与视奏练习、麦克风音准表、录音回放、节奏与旋律听写、和弦进行听辨、五度圈、四部和声练习（按需加载；麦克风声音只在页面内处理，录音不上传）。视奏旋律由 `jianpu.ts` 的 `sightReading` 按种子生成，同一编号总是同一条旋律。
- `src/catalog-quiz.ts`：中国与世界乐器认识课的测验生成：错误选项按乐器分别挑选、来自其他演奏类别、隐去乐器自身名称，解析说明每个错误选项对应的乐器。
- `src/Dialog.tsx`：共用的原生模态窗口。
- `src/CatalogPager.tsx`：各目录共用的分页器。
- `src/course-index.ts`、`src/course-meta.ts`、`src/lesson-index.ts`（生成）、`src/lesson-intros.ts`（生成）：首屏用的轻量课程目录索引、按需加载的课程一句话简介与共用搜索规则，见下文“按需加载”。
- `src/InstrumentFigure.tsx`：带图注、署名和放大查看的配图（按需加载）；`src/InstrumentImage.tsx` 只显示图片本身。
- `src/useCatalogPage.ts`：共用分页状态；搜索或筛选条件变化时，在渲染结果前条件式重置页码，保留筛选与比较清单等其他状态。也覆盖顶部共享搜索框传入的查询变化。

## 按需加载

`App.tsx` 用 `React.lazy` 按需加载中国乐器、世界乐器、选乐器页面、全局搜索面板、乐器配图区块，以及钢琴、吉他、练耳、节拍器、五线谱等工具。音频合成（原生 Web Audio）与五线谱排版（纯 SVG `StaffSvg`）均无重型外部运行库依赖。新增页面或重型组件时沿用按需加载方式，避免重新并入主包。

首屏只包含外壳、课程目录索引和轻量配图信息：

- **课程目录索引** `src/lesson-index.ts` 与 `src/lesson-intros.ts`：`lesson-index.ts` 用紧凑元组保存每条路线及每节课的编号、标题与时长，供首屏列表、搜索、概览与学习路线使用；1,534 节课的简介单独生成在 `src/lesson-intros.ts` 中，打开单门课程页或学习路线页时由 `loadLessonIntros()` 按需加载。三份生成文件（`lesson-index.ts`、`lesson-intros.ts`、`course-sources.ts`）均由 `scripts/build-lesson-index.mjs` 生成（`npm run index`，`npm run build` 会先运行它）。搜索规则与完整数据共用 `src/course-meta.ts` 的 `courseMatches`。改了课程后若忘记重新生成，`tests/lesson-index.test.ts` 会失败。
- **课程正文**按块按需加载：打开课程时由 `src/course-index.ts` 的 `loadLesson` 导入对应块。主线和各乐器线的 L5 分别单独加载，其余按路线或目录课程（`catalog-content.ts`）加载。每块只加载一次，失败时下次打开会重试并显示刷新提示；首屏空闲约 2 秒后会预取上次所学课程所在的块。课程的延伸阅读链接在生成的 `src/course-sources.ts` 中，阅读时按需加载。首屏模块不得静态导入 `data.ts`、乐器目录或图片署名；中国乐器、世界乐器、选乐器页只用轻量索引（选乐器页的演奏指南链接来自 `course-sources.ts`），除测试与索引脚本外任何模块都不在运行时导入 `data.ts`，测试会检查，并逐节核对每块加载出的课程与完整数据一致。
- **配图**：`public/instruments/` 中位图优先采用 WebP 压缩（保留矢量 SVG 示意图与完整署名溯源）；`src/instrument-images.ts` 只含文件、尺寸、名称、类型与替代文字，随 `CourseVisual` 与图鉴页按需加载；图注与署名在 `src/instrument-credits.ts`，随 `src/InstrumentFigure.tsx` 按需加载。两者都由 `scripts/sync-instrument-images.mjs` 生成。

## 代码规范

- ESLint（`npm run lint`）与 Prettier（`npm run format:check`，行宽120）在 GitHub Pages 构建中执行；`npm run format` 自动排版。生成文件 `src/instrument-images.ts`、`src/audio-samples.ts` 不参与排版。
- `react-hooks/set-state-in-effect` 与 `react-hooks/refs` 均为错误，lint 不允许警告。页码草稿和图片失败状态通过局部组件的 `key` 重建；节拍器与鼓机在操作时重置显示，并忽略已取消的异步回调；MIDI 按钮使用独立渲染状态。不要在渲染中读取 ref 来决定文案。
- `useCatalogPage` 只在条件标识变化时调整自身状态，遵循 [React 的局部状态调整模式](https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)。不要用 effect 重置分页，也不要给整个筛选页面加查询 key，避免清空比较清单或其他筛选项。
- 浏览器外设权限属于异步操作：组件卸载后不得继续注册监听或更新页面；权限等待期间禁用重复连接。MIDI 模拟回归测试不替代实体设备验收。真实录音播放器在音量或素材变化时同步媒体元素音量，避免只在首次播放时设置。

## 数据契约

每节课使用稳定的 `lesson.id`。更换内容来源时保留这些标识，避免已有完成记录失效。课程详情需要保存标题、分组、段落、互动类型及测验；由适配层将后台内容转换为 Course／Lesson 数据。现有构建直接使用本地类型化内容，未接入外部 API。

进度 `version: 2` 包含完成列表、目标、音量、按本地日期的实际学习秒数／完成数／练习数，以及阶段测验通过记录 `passedTests`、定级结果 `placement` 和“我的乐器” `instrument`。存储键沿用 `yinxu.progress.v1`，读取 v1 记录时就地升级。导入备份时合并完成列表与测验通过记录，定级取较高者；同一天的计数取最大值，以避免同一份备份重复导入后膨胀。

主线 L5 的 `portfolio` 保存三项作品的自评标识，随 v2 备份导出，导入时合并。缺少字段的旧备份默认为空。通过 L4 或定级到 L5 后，学完 L5 全部课程并勾选三项作品即可在学习路线显示已通过。

乐器 L5 的关卡课使用 `activity.required`，提交本课前需要记录自评并答对课内题。学习进度沿用现有课程 ID 和完成列表，备份以关卡课程的完成标识记录结业。

后续账号与云同步需要一个独立服务：以已认证用户为主体保存进度，定义多设备合并与版本迁移规则，再替换本地保存层。不要把用户识别信息直接放进 URL 或前端密钥。

## 扩展顺序

1. 持续补齐与校审中文入门课程，以及实体乐器示范视频。
2. 完成 Educandu 验证后，再接内容编辑和发布流程。
3. 加入账号与云端记录，再考虑教师后台或班级。
4. 为实际 MIDI 设备做浏览器、踏板、音域与重复音验收。
5. 麦克风识别另设技术验证：单音音准、节奏、和弦属于不同问题，不能把普通音高检测直接称为完整演奏评分。

本版没有虚构登录、排行榜、学员人数、评分或已上线的教学视频。
