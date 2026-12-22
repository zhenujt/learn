import type { LessonScript, NarrationClip, ScriptLine, StageItem } from "./types";

/** Timing of one narrated line, in frames relative to its scene. */
export interface TimedLine {
  line: ScriptLine;
  clip: NarrationClip;
  from: number;
  /** Frames of speech plus the gap that follows it. */
  speechFrames: number;
  /** Frames reserved for the learner to answer. */
  pauseFrames: number;
  duration: number;
}

/** Timing of one chapter. */
export interface TimedScene {
  index: number;
  id: string;
  title: string;
  lines: TimedLine[];
  duration: number;
}

/** An item on stage, remembering the line that introduced it. */
export interface PlacedItem {
  item: StageItem;
  step: number;
}

/**
 * Converts a script and its measured narration into frame timings.
 * Every visual follows the audio, so editing the script only requires regenerating narration.
 */
export class LessonPlan {
  public static readonly fps = 30;
  public static readonly titleFrames = 90;
  private static readonly leadIn = 24;
  private static readonly tail = 18;
  private static readonly gap = { zh: 0.45, en: 0.8 };

  public readonly scenes: TimedScene[];

  /**
   * @param script Lesson script.
   * @param narration Measured clips, one list per scene in script order.
   * @throws Error when the narration does not match the script.
   */
  public constructor(public readonly script: LessonScript, narration: NarrationClip[][]) {
    if (narration.length !== script.scenes.length) throw new Error("Narration does not match the script; regenerate it.");
    this.scenes = script.scenes.map((scene, index) => {
      if (narration[index].length !== scene.lines.length) throw new Error(`Narration for "${scene.id}" is out of date.`);
      let from = LessonPlan.leadIn;
      const lines = scene.lines.map((line, lineIndex) => {
        const clip = narration[index][lineIndex];
        const speechFrames = Math.ceil((clip.seconds + LessonPlan.gap[line.voice]) * LessonPlan.fps);
        const pauseFrames = Math.round((line.pause ?? 0) * LessonPlan.fps);
        const timed = { line, clip, from, speechFrames, pauseFrames, duration: speechFrames + pauseFrames };
        from += timed.duration;
        return timed;
      });
      return { index, id: scene.id, title: scene.title, lines, duration: from + LessonPlan.tail };
    });
  }

  /** @returns Frames for the whole video, including the title card. */
  public get totalFrames(): number {
    return LessonPlan.titleFrames + this.scenes.reduce((sum, scene) => sum + scene.duration, 0);
  }

  /**
   * Finds the line being narrated at a frame.
   * @param scene Chapter timing.
   * @param frame Frame relative to the chapter.
   * @returns Index of the current line, or -1 during the lead-in.
   */
  public static stepAt(scene: TimedScene, frame: number): number {
    let step = -1;
    scene.lines.forEach((timed, index) => {
      if (frame >= timed.from) step = index;
    });
    return step;
  }

  /**
   * Rebuilds the stage as it looks after a line has started.
   * A timeline or verb table replaces the previous one; `clear` empties the stage first.
   * @param scene Chapter timing.
   * @param step Current line index.
   * @returns Items in display order.
   */
  public static stageAt(scene: TimedScene, step: number): PlacedItem[] {
    let items: PlacedItem[] = [];
    for (let index = 0; index <= step; index += 1) {
      const { line } = scene.lines[index];
      if (line.clear) items = [];
      const item = line.show ?? (line.voice === "en" && line.mark
        ? { type: "example" as const, mark: line.mark, zh: line.zh ?? "", label: line.label }
        : undefined);
      if (!item) continue;
      // A new diagram or verb table replaces the previous one of the same kind.
      if (item.type === "timeline" || item.type === "verbs") {
        const existing = items.findIndex((placed) => placed.item.type === item.type);
        if (existing >= 0) {
          items[existing] = { item, step: index };
          continue;
        }
      }
      items.push({ item, step: index });
    }
    const timeline = items.filter((placed) => placed.item.type === "timeline");
    const rest = items.filter((placed) => placed.item.type !== "timeline");
    return [...timeline, ...rest.slice(-(timeline.length ? 2 : 3))];
  }
}
