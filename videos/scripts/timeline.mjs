// Reads a composition's timing from the same TypeScript plan the video uses.
// CLI: node scripts/timeline.mjs PresentPerfect [field]   (prints JSON, or one field such as "total")
import { buildSync } from "esbuild";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * @param {string} compositionId Full-lesson or chapter composition ID.
 * @returns {import("../src/lessons").CompositionTimeline} Narration clips, chapters, and frame count.
 */
export function loadTimeline(compositionId) {
  const bundle = buildSync({
    stdin: { contents: 'export { LessonCatalog } from "./src/lessons";', resolveDir: root, loader: "ts" },
    bundle: true,
    platform: "node",
    format: "cjs",
    write: false,
    logLevel: "silent",
  });
  const module = { exports: {} };
  new Function("module", "exports", "require", bundle.outputFiles[0].text)(module, module.exports, createRequire(import.meta.url));
  return module.exports.LessonCatalog.timeline(compositionId);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [compositionId, field] = process.argv.slice(2);
  const timeline = loadTimeline(compositionId);
  console.log(field ? timeline[field] : JSON.stringify(timeline, null, 1));
}
