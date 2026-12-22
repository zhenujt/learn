[English version](README.md) · [用便宜模型做新视频](AUTHORING.zh.md)

# 语法讲解视频

把语法讲解做成带配音、动画和字幕的视频。第一课是现在完成时（`src/present-perfect/`），配合课程 [G08](../dev-meeting-english/grammar/08-past-simple-and-present-perfect.zh.md) 使用，成品在 `out/present-perfect.mp4`（8 分 55 秒，1080p，约 28 MB）。

## 用到了哪些东西

| 环节 | 工具 | 版本 | 费用 | 做什么 |
| --- | --- | --- | --- | --- |
| 写讲解脚本 | AI 模型 | 第一课用 Claude Opus 5.5 | 按模型计费 | 写 `script.json`：讲什么、怎么讲、用哪些例句。整个流程里只有这一步需要「思考」 |
| 配音 | [edge-tts](https://github.com/rany2/edge-tts)（Python） | 7.4.2 | 免费，需要联网 | 调用微软 Edge 的在线朗读，中文用 Xiaoxiao，英文用 Michelle |
| 画面 | [Remotion](https://www.remotion.dev/) + React + TypeScript | 4.0.550 / 19.2 / 5.9 | 个人免费 | 用代码描述每一帧画面：卡片、颜色标注、时间轴动画、字幕 |
| 逐帧截图 | 本机 Google Chrome | 159 | 免费 | Remotion 在浏览器里打开画面，逐帧截图。用的是已安装的 Chrome，不另外下载 |
| 测时长、合成视频 | FFmpeg / ffprobe（Remotion 自带） | 7.1 | 免费 | 测每句配音的长度，拼接分段画面，按时间把配音混成一条音轨 |
| 读取时间计划 | esbuild（Remotion 的依赖） | 0.28 | 免费 | 让渲染脚本直接复用视频代码里的时间计算，画面和声音用同一套数字 |
| 字体 | 苹方（PingFang SC）、Avenir Next | 系统自带 | 免费 | 中文和英文字体 |
| 运行环境 | Node.js、Python | 24 / 3.9（项目 `.venv`） | 免费 | 运行上面的脚本 |

**费用：** 除了写脚本时调用 AI 模型，其余都免费。Remotion 对个人和不超过三名员工的公司免费，更大的公司需要购买公司授权。

**要注意：** edge-tts 调用的是微软 Edge 的非官方接口，可能随时变化。2026 年 12 月，旧版 7.2.8 就被服务端拒绝（返回 403），升级到 7.4.2 后才恢复。

## 视频是怎么生成的

```text
script.json（讲解脚本）
  → npm run narration：每句合成配音，测出时长，写进 narration.json
  → src/lesson/plan.ts：按时长算出每句在第几帧开始、画面何时出现
  → Remotion：按时间计划逐帧画出画面（无声，分段渲染）
  → finish-video.mjs：按同一套时间把配音混成音轨，拼接分段，配上音轨
  → out/<课程>.mp4
```

**为什么画面不会和声音错位：** 画面里的所有时间点都从配音的实际时长算出来，合成音轨时也读取同一份时间计划。改了脚本，只要重新生成配音，画面会自动跟着调整。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `src/<课程>/script.json` | 讲解脚本，写法见 [AUTHORING.zh.md](AUTHORING.zh.md) |
| `src/<课程>/narration.json` | 自动生成：每句配音的文件名和时长，不要手改 |
| `public/narration/<课程>/` | 自动生成：每句的配音 MP3 |
| `src/lessons.ts` | 课程清单。新增一课，在这里登记一行 |
| `src/lesson/` | 所有课程共用的画面代码：时间计划、卡片、时间轴、字幕 |
| `scripts/generate_narration.py` | 合成配音并测时长 |
| `scripts/render-part.sh` | 渲染一段无声画面（1,200 帧，约 2 分钟） |
| `scripts/finish-video.mjs` | 混合音轨、拼接分段、核对帧数，输出成品和章节时间 |
| `scripts/render-all.sh` | 在终端里一次渲染完整视频 |

## 常用命令

在 `videos/` 目录里运行：

```sh
npm install                                    # 第一次使用时安装
npm run narration -- present-perfect           # 合成配音（只合成改过的句子）
npm run studio                                 # 在浏览器里预览，可拖动到任意时刻
npm run render:all -- PresentPerfect           # 在终端里渲染完整视频，约 30 分钟
```

AI 助手每条命令最多运行 3 分钟，所以要分段执行：从 0 开始依次运行 `npm run render:part -- PresentPerfect <序号>`，每次约 2 分钟，直到提示 `done`；最后运行 `npm run finish -- PresentPerfect`。

只渲染一章也可以，把 `PresentPerfect` 换成章节名，例如 `PresentPerfect-06-versus-past`。`npx remotion compositions src/index.ts --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --chrome-mode=chrome-for-testing` 会列出所有名字。

成品和中间文件都放在 `out/`，不会提交。
