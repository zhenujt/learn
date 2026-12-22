// Turns rendered parts into the finished video: builds the narration track, joins the silent
// parts, adds the audio, and checks the result. The audio is cut to the exact sample, so the
// video stream decides the length and no frame is lost.
// Usage: node scripts/finish-video.mjs PresentPerfect
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadTimeline, root } from "./timeline.mjs";

const PART_FRAMES = 1200;
const compositionId = process.argv[2];
if (!compositionId) throw new Error("Usage: node scripts/finish-video.mjs <CompositionId>");
const timeline = loadTimeline(compositionId);
const partsDirectory = path.join(root, "out", "parts");
const toolDirectory = path.join(root, "node_modules/@remotion/compositor-darwin-arm64");

/**
 * Runs the bundled FFmpeg tools from their own directory: they load their libraries from the
 * current directory, and macOS drops DYLD_LIBRARY_PATH for many launchers.
 */
function tool(name, args) {
  const result = spawnSync(path.join(toolDirectory, name), args, { cwd: toolDirectory, encoding: "utf8", timeout: 150_000 });
  if (result.status !== 0) throw new Error(`${name} failed: ${result.stderr || result.error}`);
  return result.stdout;
}

const partCount = Math.ceil(timeline.total / PART_FRAMES);
const parts = Array.from({ length: partCount }, (_, index) => path.join(partsDirectory, `${compositionId}-${String(index).padStart(2, "0")}.mp4`));
const missing = parts.filter((part) => !existsSync(part)).map((part) => path.basename(part));
if (missing.length) throw new Error(`Render these parts first with scripts/render-part.sh: ${missing.join(", ")}`);

mkdirSync(partsDirectory, { recursive: true });
const audio = path.join(partsDirectory, `${compositionId}-audio.wav`);
const delays = timeline.clips.map((clip, index) => `[${index}:a]aresample=48000,adelay=${Math.round((clip.frame / timeline.fps) * 1000)}:all=1[a${index}]`);
const mix = `${timeline.clips.map((_, index) => `[a${index}]`).join("")}amix=inputs=${timeline.clips.length}:normalize=0,apad,atrim=end_sample=${Math.round((timeline.total / timeline.fps) * 48000)}[out]`;
tool("ffmpeg", [
  "-y", "-v", "error", ...timeline.clips.flatMap((clip) => ["-i", path.join(root, "public", clip.file)]),
  "-filter_complex", [...delays, mix].join(";"), "-map", "[out]", "-ac", "2", "-c:a", "pcm_s16le", audio,
]);

const list = path.join(partsDirectory, `${compositionId}-parts.txt`);
writeFileSync(list, parts.map((part) => `file '${part}'`).join("\n") + "\n");
const output = path.join(root, "out", `${timeline.output}.mp4`);
tool("ffmpeg", [
  "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", audio,
  "-map", "0:v", "-map", "1:a", "-metadata", `title=${timeline.title}`,
  "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", output,
]);

const frames = Number.parseInt(tool("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", output]), 10);
if (frames !== timeline.total) throw new Error(`Expected ${timeline.total} frames but the video has ${frames}. Re-render the parts.`);

const stamp = (frame) => {
  const seconds = Math.floor(frame / timeline.fps);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const chapters = timeline.chapters.map((chapter, index) => `${stamp(index === 0 ? 0 : chapter.start)} ${chapter.title}`).join("\n");
writeFileSync(path.join(root, "out", `${timeline.output}-chapters.txt`), chapters + "\n");
rmSync(partsDirectory, { recursive: true, force: true });
console.log(`${path.relative(root, output)}: ${frames} frames, ${stamp(timeline.total)}\n${chapters}`);
