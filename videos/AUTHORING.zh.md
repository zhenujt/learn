[English version](AUTHORING.md) · [视频工具说明](README.zh.md)

# 用便宜的模型做新的讲解视频

**可以用便宜的模型。** 代码框架已经固定：做新的一课，只需要写一份 `script.json`，再在 `src/lessons.ts` 里登记一行；配音、画面、渲染、合成都是固定命令，照着运行就行。

真正考验能力的只有写脚本：讲得清不清楚，例句是否地道，「为什么」有没有讲透。便宜模型能写出能用的脚本，但质量起伏更大。建议用下面的检查清单自查；最好再请一次强一点的模型或你自己审读。

## 哪一步用什么模型

| 步骤 | 便宜模型能做吗 | 说明 |
| --- | --- | --- |
| 1. 写 `script.json` | 能，但要审读 | 最关键的一步。按下面的提示词和检查清单写 |
| 2. 登记课程、生成配音、检查类型 | 能 | 都是固定命令 |
| 3. 抽几帧检查画面 | 能看图片的模型可以 | 看文字有没有超出版面、有没有被遮挡 |
| 4. 分段渲染、合成 | 能 | 固定命令，每条约 2 分钟 |
| 5. 新增一种时间轴动画或卡片样式 | 不建议 | 要改 React 代码，用强模型或请我来做 |

**一个限制：** 时间轴动画只能从下面「时间轴模式」表里选，已经覆盖一般现在时、现在进行时、一般过去时、现在完成时、将来表达和过去进行时。别的语法如果需要新图，就要改代码（第 5 步）；不画时间轴、只用卡片讲，便宜模型也能完成。

## 完整步骤

1. 新建 `src/<课程 id>/script.json`，课程 id 用英文小写加连字符，例如 `past-continuous`。
2. 在 `src/lessons.ts` 里仿照 `present-perfect` 加两行 `import` 和一条登记。`composition` 用驼峰命名，例如 `PastContinuous`。
3. 运行 `npm run narration -- <课程 id>`，生成配音和 `narration.json`。
4. 运行 `npm run typecheck`，确认没有报错。
5. 抽查画面：`npx remotion still src/index.ts <Composition> out/check.png --frame=<帧号> --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --chrome-mode=chrome-for-testing`。至少看每章内容最多的那一刻；`npm run studio` 也可以在浏览器里拖动查看。
6. 渲染：AI 助手每条命令最多运行 3 分钟，所以从 0 开始依次运行 `npm run render:part -- <Composition> <序号>`，直到提示 `done`，再运行 `npm run finish -- <Composition>`。在终端里也可以一次运行 `npm run render:all -- <Composition>`。如果报错 `Timed out ... while trying to connect to the browser`，说明本机 Chrome 启动卡住了（常见于 Chrome 已下载更新、还没重启），可以先重启 Chrome，或者设置 `REMOTION_BROWSER` 换一个 Chrome/Chromium，例如 Playwright 自带的：`REMOTION_BROWSER=~/Library/Caches/ms-playwright/chromium-1015/chrome-mac/Chromium.app/Contents/MacOS/Chromium npm run render:part -- <Composition> 0`。
7. `finish` 会核对帧数，并输出 `out/<课程 id>.mp4` 和章节时间表。

## 脚本格式

最外层：`id`、`title`（视频标题）、`subtitle`（片头副标题）、`lesson`（配套课程，例如 `G09 将来表达`）、`scenes`（章节）。每个章节有 `id`、`title` 和 `lines`。

每一句（line）：

| 字段 | 用于 | 说明 |
| --- | --- | --- |
| `voice` | 必填 | `"zh"` 中文讲解，`"en"` 英文例句 |
| `say` | 中文句 | 读出来并显示为字幕的中文 |
| `mark` | 英文句 | 英文例句。`[[...]]` 标助动词（绿色），`{{...}}` 标动词变化（橙色），`((...))` 标时间（红底）。读音时会去掉这些符号 |
| `zh` | 英文句 | 例句的中文翻译，显示在卡片上 |
| `label` | 英文句，可选 | 卡片左上角的小标签，例如 `"① 结果"`、`"✓ 正确"`、`"问题 1"` |
| `show` | 可选 | 在画面上加一个元素，见下表。英文句不写 `show` 时，自动显示例句卡片 |
| `clear` | 可选 | `true` 表示先清空画面 |
| `pause` | 可选 | 读完后静音几秒，让学习者自己开口，例如 `5` |

画面元素（`show`）：

| `type` | 例子 | 用途 |
| --- | --- | --- |
| `heading` | `{ "type": "heading", "text": "现在 · 完成时", "sub": "重点是“现在”" }` | 章节开头的大标题 |
| `point` | `{ "type": "point", "text": "for + 一段时间　since + 起点" }` | 一条要点 |
| `formula` | `{ "type": "formula", "parts": [{ "text": "主语" }, { "text": "am / is / are", "role": "aux" }, { "text": "动词-ing", "role": "verb" }] }` | 句子公式，各部分之间自动加「+」。`role`：`aux` 绿色，`verb` 橙色，`time` 红色，不写就是黑色。不写 `parts` 时显示「主语 + have / has + 过去分词」 |
| `verbs` | `{ "type": "verbs", "headers": ["原形", "过去式"], "highlight": 1, "rows": [["do", "did"]] }` | 动词变化表，新表会替换旧表。`headers` 是表头，列数随意，默认是「原形 / 过去式 / 过去分词」；`highlight` 是要标橙色的列，从 0 开始，默认最后一列 |
| `wrong` | `{ "type": "wrong", "text": "I have finished it yesterday." }` | 红色划掉的错误句，只显示，不朗读 |
| `timeline` | `{ "type": "timeline", "mode": "perfect" }` | 时间轴动画，新的替换旧的。`mode` 见下表 |

画面最多同时显示 1 张时间轴加 2 张卡片，或者 3 张卡片；更早的卡片会自动移出。内容太高时整体按比例缩小。

时间轴模式（`mode`）：

| 模式 | 画面 | 适合 |
| --- | --- | --- |
| `past` | 过去一个点，框住「那时候」，现在变灰 | 一般过去时 |
| `sequence` | 过去三个点：① 先 ② 然后 ③ 最后 | 一般过去时讲经过 |
| `perfect` | 过去一个点，弧线指向「现在的结果」 | 现在完成时：结果 |
| `experience` | 从以前到现在的范围里有几个点 | 现在完成时：经历 |
| `duration` | 从起点一直延续到现在，标出 for / since | 现在完成时：持续 |
| `conflict` | have 看着现在，yesterday 拉回过去 | 现在完成时不能和过去时间连用 |
| `habit` | 过去、现在、将来都有重复的点 | 一般现在时：习惯、频率 |
| `fact` | 一条横贯整条轴的长条 | 一般现在时：事实、流程、观点 |
| `progressive` | 围绕「现在」的一小段，已经开始、还没结束 | 现在进行时：此刻正在做 |
| `temporary` | 包住「现在」的一个虚线框 | 现在进行时：这阵子在做 |
| `willNow` | 现在 ⚡ 当场决定，箭头指向将来 | will：当场决定、承诺 |
| `goingTo` | 过去 💡 已经打算，箭头穿过现在指向将来 | be going to：早有计划 |
| `future` | 从现在看向将来的一个点 | 将来表达总体、预测 |
| `pastProgressive` | 过去的一段长条，中间一条红线标出某个时刻 | 过去进行时：那一刻正在做 |
| `interrupted` | 过去的一段长条，被一个红点 ⚡ 打断 | 过去进行时 + 一般过去时：背景和突发事件 |

## 写作检查清单

1. **先讲为什么，再讲规则。** 每课都要有一个能讲透「为什么这样用」的比喻或画面，比如「站在现在，回头看」。
2. **章节顺序：** 引出问题 → 核心概念 → 结构 → 用法 → 和容易混的语法对比 → 常见错误 → 站会练习（带 `pause`）→ 总结和作业。一般 8–10 章、80–90 句，成片 8–10 分钟。
3. **一句只讲一件事。** 中文 `say` 控制在 60 字以内；`point` 在 40 字以内，保证一行放得下。
4. **英文例句必须地道正确**，控制在 80 个字符以内，场景尽量来自站会、PR、Bug、发布。
5. **绝不让配音读错误的英文。** 错误句用 `wrong` 只显示，紧接着用英文句读出正确说法。
6. **讲解里少夹英文。** 中文配音读零散的英文单词没问题，但别在中文句子里读整句英文；整句英文单独写成英文句。
7. **术语和分类与对应的 G 课一致**，例如 G08 把用法分成结果、经历、持续。
8. **每个英文句都写 `zh` 翻译。** 练习题的问题加 `pause`，参考回答紧跟在后面。

## 给便宜模型的提示词

把下面这段复制给模型，替换尖括号里的内容：

```text
你在 /Users/czheng1/Desktop/learn/videos 里制作一个语法讲解视频。
学习者是中国的成年软件工程师，英语初学者，每天参加带字幕的英文站会。
目标：看完能彻底理解 <语法点>，知道为什么这样用，并能在站会上说出正确的句子。

先阅读：
- videos/AUTHORING.zh.md（脚本格式和写作检查清单，必须遵守）
- videos/src/present-perfect/script.json（参考范例）
- dev-meeting-english/grammar/<对应课程文件>.zh.md（术语、分类和例句要与它一致）

然后：
1. 写 videos/src/<课程 id>/script.json，结构参照范例，逐条对照检查清单自查。
2. 在 videos/src/lessons.ts 里登记，composition 名为 <驼峰名>。
3. 运行 npm run narration -- <课程 id> 和 npm run typecheck，修好所有报错。
4. 每章渲染一张内容最多时的静帧并查看，有超出、遮挡就调整脚本。
5. 依次运行 npm run render:part -- <驼峰名> <序号>，序号从 0 开始，直到输出 done；再运行 npm run finish -- <驼峰名>。
每条命令最多运行 3 分钟。不要修改 src/lesson/ 里的代码；如果现有画面元素不够用，停下来告诉我。
不要提交、推送或部署。最后报告成品路径、时长和章节时间。
```

## 交给强模型或自己把关的地方

- 讲解是否真的说清了「为什么」，而不只是罗列规则。
- 例句是否自然；中文翻译是否准确。
- 练习题是否只考本课内容，参考回答是否地道。
- 整片看一遍，听有没有读错的地方，例如中文里的英文单词。
