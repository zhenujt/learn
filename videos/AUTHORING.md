[中文版](AUTHORING.zh.md) · [Video tooling](README.md)

# Making new explainer videos with a cheaper model

**A cheaper model can do it.** The code is fixed: a new lesson needs only a `script.json` and one entry in `src/lessons.ts`. Narration, picture, rendering, and assembly are fixed commands.

The only demanding step is writing the script: is it clear, are the examples natural, and does it explain *why*? A cheaper model can produce a usable script, but quality varies more. Have it follow the checklist below, and have a stronger model or yourself review the script once.

## Which model for which step

| Step | Cheaper model? | Notes |
| --- | --- | --- |
| 1. Write `script.json` | Yes, with review | The most important step. Use the prompt and checklist below |
| 2. Register the lesson, generate narration, type-check | Yes | Fixed commands |
| 3. Check a few frames | Yes, if it can read images | Look for overflowing or covered text |
| 4. Render and assemble | Yes | Fixed commands, about two minutes each |
| 5. Add a new timeline animation or card style | Not recommended | Requires React changes; use a stronger model or ask me |

**One limitation:** timelines must use a mode from the "Timeline modes" table below. They cover the present simple, present continuous, past simple, present perfect, future forms, and past continuous. Another grammar point that needs a new diagram is a code change (step 5). Lessons that use cards without a timeline need no code changes.

## Steps

1. Create `src/<lesson-id>/script.json`, using a lowercase, hyphenated ID such as `past-continuous`.
2. In `src/lessons.ts`, copy the `present-perfect` imports and entry. Use a PascalCase `composition`, such as `PastContinuous`.
3. Run `npm run narration -- <lesson-id>` to create the narration and `narration.json`.
4. Run `npm run typecheck`.
5. Check frames: `npx remotion still src/index.ts <Composition> out/check.png --frame=<frame> --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --chrome-mode=chrome-for-testing`. Check at least the busiest moment of each chapter, or scrub with `npm run studio`.
6. Render: AI assistants are limited to three minutes per command, so run `npm run render:part -- <Composition> <index>` from 0 upward until it prints `done`, then `npm run finish -- <Composition>`. From a terminal, `npm run render:all -- <Composition>` does everything. If rendering fails with `Timed out ... while trying to connect to the browser`, the installed Chrome is hanging at startup (often after it downloads an update and has not been restarted). Restart Chrome, or point `REMOTION_BROWSER` at another Chrome or Chromium, such as Playwright's: `REMOTION_BROWSER=~/Library/Caches/ms-playwright/chromium-1015/chrome-mac/Chromium.app/Contents/MacOS/Chromium npm run render:part -- <Composition> 0`.
7. `finish` checks the frame count and writes `out/<lesson-id>.mp4` and a chapter list.

## Script format

Top level: `id`, `title` (video title), `subtitle` (title card), `lesson` (matching lesson, such as `G09 Future`), and `scenes` (chapters). Each scene has `id`, `title`, and `lines`.

Each line:

| Field | For | Meaning |
| --- | --- | --- |
| `voice` | Required | `"zh"` for Chinese explanation, `"en"` for an English example |
| `say` | Chinese lines | Narration, also shown as the caption |
| `mark` | English lines | The example. `[[...]]` marks an auxiliary (green), `{{...}}` a verb form (orange), `((...))` a time expression (red). Markers are removed before speech |
| `zh` | English lines | Chinese translation shown on the card |
| `label` | English lines, optional | Small tag such as `"① 结果"`, `"✓ 正确"`, or `"问题 1"` |
| `show` | Optional | Adds a stage item; English lines without `show` get an example card |
| `clear` | Optional | `true` empties the stage first |
| `pause` | Optional | Seconds of silence after the line so the learner can answer, such as `5` |

Stage items (`show`):

| `type` | Example | Use |
| --- | --- | --- |
| `heading` | `{ "type": "heading", "text": "现在 · 完成时", "sub": "重点是“现在”" }` | Large heading at the start of a chapter |
| `point` | `{ "type": "point", "text": "for + 一段时间　since + 起点" }` | One key point |
| `formula` | `{ "type": "formula", "parts": [{ "text": "主语" }, { "text": "am / is / are", "role": "aux" }, { "text": "动词-ing", "role": "verb" }] }` | A sentence formula; "+" signs are added between parts. `role`: `aux` green, `verb` orange, `time` red, otherwise black. Without `parts` it shows "subject + have / has + past participle" |
| `verbs` | `{ "type": "verbs", "headers": ["原形", "过去式"], "highlight": 1, "rows": [["do", "did"]] }` | Verb forms; a new table replaces the old one. `headers` sets any number of columns (default: base / past / past participle); `highlight` is the zero-based column shown in orange (default: last) |
| `wrong` | `{ "type": "wrong", "text": "I have finished it yesterday." }` | A struck-out error, shown but never spoken |
| `timeline` | `{ "type": "timeline", "mode": "perfect" }` | Timeline animation; a new one replaces the old one. See the modes below |

The stage shows at most one timeline and two cards, or three cards; older cards move off. Crowded stages are scaled down to fit.

Timeline modes (`mode`):

| Mode | Picture | Use |
| --- | --- | --- |
| `past` | One past point framed as "that time"; now is grayed out | Past simple |
| `sequence` | Three past points: first, then, finally | Past simple for telling what happened |
| `perfect` | A past point with an arc to "the result now" | Present perfect: result |
| `experience` | Several points within a range from before until now | Present perfect: experience |
| `duration` | A bar from a starting point up to now, marked for / since | Present perfect: duration |
| `conflict` | have looks at now; yesterday pulls back to the past | Present perfect cannot take a past time |
| `habit` | Repeated points in the past, present, and future | Present simple: habits, frequency |
| `fact` | One bar across the whole axis | Present simple: facts, processes, opinions |
| `progressive` | A short span around now: started, not finished | Present continuous: right now |
| `temporary` | A dashed box around now | Present continuous: these days |
| `willNow` | ⚡ decided now, with an arrow to the future | will: deciding on the spot, promises |
| `goingTo` | 💡 planned in the past, with an arrow through now to the future | be going to: existing plans |
| `future` | One future point seen from now | Future forms in general, predictions |
| `pastProgressive` | A past bar with a red line at one moment | Past continuous: in progress at that moment |
| `interrupted` | A past bar interrupted by a red ⚡ point | Past continuous + past simple: background and sudden event |

## Writing checklist

1. **Explain why before the rule.** Each lesson needs one image or metaphor that explains the reason, such as "stand in the present and look back".
2. **Chapter order:** opening question → core idea → form → uses → contrast with a confusable structure → common mistakes → stand-up practice with `pause` → summary and homework. Usually 8–10 chapters, 80–90 lines, and 8–10 minutes.
3. **One idea per line.** Keep `say` within 60 Chinese characters and `point` within 40 so it fits on one line.
4. **English examples must be natural and correct**, within 80 characters, and drawn from stand-ups, PRs, bugs, or releases.
5. **Never have the narrator speak incorrect English.** Show errors with `wrong`, then speak the correct sentence as an English line.
6. **Keep English out of Chinese narration** except single words; put whole English sentences on English lines.
7. **Match the terms and categories of the matching G lesson**; for example, G08 calls the uses result, experience, and duration.
8. **Every English line needs `zh`.** Practice questions get `pause`, followed by a model answer.

## Prompt for a cheaper model

Copy this to the model and replace the angle brackets:

```text
You are making a grammar explainer video in /Users/czheng1/Desktop/learn/videos.
The learner is an adult software engineer in China, a beginner in English, who attends English stand-ups with subtitles.
Goal: after watching, the learner fully understands <grammar topic>, knows why it is used that way, and can say correct sentences in a stand-up.

Read first:
- videos/AUTHORING.md (script format and writing checklist; follow it)
- videos/src/present-perfect/script.json (reference example)
- dev-meeting-english/grammar/<matching lesson>.zh.md (match its terms, categories, and examples)

Then:
1. Write videos/src/<lesson-id>/script.json following the example, and check it against every checklist item.
2. Register it in videos/src/lessons.ts with composition <PascalName>.
3. Run npm run narration -- <lesson-id> and npm run typecheck, and fix every error.
4. Render one still at the busiest moment of each chapter and look at it; adjust the script if text overflows or is covered.
5. Run npm run render:part -- <PascalName> <index> from 0 upward until it prints done, then npm run finish -- <PascalName>.
Each command may run for at most three minutes. Do not change code in src/lesson/; if the existing stage items are not enough, stop and tell me.
Do not commit, push, or deploy. Finally, report the video path, its length, and the chapter times.
```

## What a stronger model or you should review

- Does the lesson explain *why*, not just list rules?
- Are the examples natural and the translations accurate?
- Do practice questions test only this lesson, with natural model answers?
- Watch the whole video once and listen for mispronunciations, such as English words inside Chinese narration.
