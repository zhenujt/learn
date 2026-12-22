[中文版](README.zh.md) · [Making new videos with a cheaper model](AUTHORING.md)

# Grammar explainer videos

Narrated, animated grammar lessons with subtitles. The first lesson covers the present perfect (`src/present-perfect/`) and accompanies [G08](../dev-meeting-english/grammar/08-past-simple-and-present-perfect.md). The finished file is `out/present-perfect.mp4` (8 min 55 s, 1080p, about 28 MB).

## What it uses

| Stage | Tool | Version | Cost | Role |
| --- | --- | --- | --- | --- |
| Lesson script | An AI model | Claude Opus 5.5 for the first lesson | Per model usage | Writes `script.json`: what to teach, how, and with which examples. This is the only step that needs judgment |
| Narration | [edge-tts](https://github.com/rany2/edge-tts) (Python) | 7.4.2 | Free, needs a network | Uses Microsoft Edge's online read-aloud voices: Xiaoxiao for Chinese, Michelle for English |
| Picture | [Remotion](https://www.remotion.dev/) + React + TypeScript | 4.0.550 / 19.2 / 5.9 | Free for individuals | Describes every frame in code: cards, color marking, timeline animations, captions |
| Frame capture | Installed Google Chrome | 159 | Free | Remotion opens each frame in the browser and captures it; no extra browser download |
| Durations and assembly | FFmpeg / ffprobe bundled with Remotion | 7.1 | Free | Measures each narration clip, joins the rendered parts, and mixes the narration track |
| Timing for scripts | esbuild (a Remotion dependency) | 0.28 | Free | Lets the rendering scripts reuse the video's own timing code, so picture and sound share one set of numbers |
| Fonts | PingFang SC, Avenir Next | System fonts | Free | Chinese and English text |
| Runtime | Node.js, Python | 24 / 3.9 (the project `.venv`) | Free | Runs the scripts |

**Cost:** everything except the AI model is free. Remotion is free for individuals and companies with up to three employees; larger companies need a company license.

**Note:** edge-tts uses an unofficial Microsoft Edge endpoint that can change without notice. In December 2026 the service rejected version 7.2.8 with HTTP 403; upgrading to 7.4.2 fixed it.

## How a video is produced

```text
script.json (lesson script)
  → npm run narration: synthesizes each line, measures it, and writes narration.json
  → src/lesson/plan.ts: turns the durations into the frame where each line and visual starts
  → Remotion: draws every frame from that plan (silent, rendered in parts)
  → finish-video.mjs: mixes the narration with the same timing, joins the parts, adds the audio
  → out/<lesson>.mp4
```

**Why picture and sound stay in sync:** every on-screen timing comes from the measured narration, and the audio track is built from the same plan. After editing the script, regenerate the narration and the picture adjusts automatically.

## Files

| File | Role |
| --- | --- |
| `src/<lesson>/script.json` | The lesson script; see [AUTHORING.md](AUTHORING.md) |
| `src/<lesson>/narration.json` | Generated: each clip's file and duration. Do not edit |
| `public/narration/<lesson>/` | Generated: one MP3 per line |
| `src/lessons.ts` | Lesson registry. Add one entry per lesson |
| `src/lesson/` | Shared picture code: timing plan, cards, timelines, captions |
| `scripts/generate_narration.py` | Synthesizes and measures narration |
| `scripts/render-part.sh` | Renders one silent part (1,200 frames, about two minutes) |
| `scripts/finish-video.mjs` | Mixes the audio, joins the parts, checks the frame count, and writes the video and chapter times |
| `scripts/render-all.sh` | Renders a full video in one go from a terminal |

## Commands

Run these in `videos/`:

```sh
npm install                                    # first time only
npm run narration -- present-perfect           # synthesizes only changed lines
npm run studio                                 # preview and scrub in a browser
npm run render:all -- PresentPerfect           # full render from a terminal, about 30 minutes
```

AI assistants are limited to three minutes per command, so they render in parts: run `npm run render:part -- PresentPerfect <index>` from 0 upward, about two minutes each, until it prints `done`, then run `npm run finish -- PresentPerfect`.

A single chapter can be rendered the same way by using its composition, such as `PresentPerfect-06-versus-past`. List them with `npx remotion compositions src/index.ts --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --chrome-mode=chrome-for-testing`.

Finished videos and intermediate files go to `out/`, which is not committed.
