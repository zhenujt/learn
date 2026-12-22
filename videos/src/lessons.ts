import { LessonPlan, type TimedScene } from "./lesson/plan";
import type { LessonScript, NarrationClip } from "./lesson/types";
import presentPerfectNarration from "./present-perfect/narration.json";
import presentPerfectScript from "./present-perfect/script.json";
import presentSimpleNarration from "./present-simple/narration.json";
import presentSimpleScript from "./present-simple/script.json";
import presentContinuousNarration from "./present-continuous/narration.json";
import presentContinuousScript from "./present-continuous/script.json";
import pastSimpleNarration from "./past-simple/narration.json";
import pastSimpleScript from "./past-simple/script.json";
import futureWillGoingToNarration from "./future-will-going-to/narration.json";
import futureWillGoingToScript from "./future-will-going-to/script.json";
import pastContinuousNarration from "./past-continuous/narration.json";
import pastContinuousScript from "./past-continuous/script.json";

/** One lesson video and the composition name it is rendered under. */
export interface LessonEntry {
  id: string;
  composition: string;
  plan: LessonPlan;
}

/** Narration timing and chapters of one composition, used to build its audio track. */
export interface CompositionTimeline {
  /** File name, without extension, for the finished video in out/. */
  output: string;
  title: string;
  fps: number;
  total: number;
  clips: { file: string; frame: number }[];
  chapters: { title: string; start: number; end: number }[];
}

/**
 * Every lesson video. To add a lesson, import its script and narration and add one entry.
 */
export const lessons: LessonEntry[] = [
  {
    id: "present-perfect",
    composition: "PresentPerfect",
    plan: new LessonPlan(presentPerfectScript as LessonScript, presentPerfectNarration as NarrationClip[][]),
  },
  {
    id: "present-simple",
    composition: "PresentSimple",
    plan: new LessonPlan(presentSimpleScript as LessonScript, presentSimpleNarration as NarrationClip[][]),
  },
  {
    id: "present-continuous",
    composition: "PresentContinuous",
    plan: new LessonPlan(presentContinuousScript as LessonScript, presentContinuousNarration as NarrationClip[][]),
  },
  {
    id: "past-simple",
    composition: "PastSimple",
    plan: new LessonPlan(pastSimpleScript as LessonScript, pastSimpleNarration as NarrationClip[][]),
  },
  {
    id: "future-will-going-to",
    composition: "FutureWillGoingTo",
    plan: new LessonPlan(futureWillGoingToScript as LessonScript, futureWillGoingToNarration as NarrationClip[][]),
  },
  {
    id: "past-continuous",
    composition: "PastContinuous",
    plan: new LessonPlan(pastContinuousScript as LessonScript, pastContinuousNarration as NarrationClip[][]),
  },
];

/** Names compositions and computes their timelines for rendering scripts. */
export class LessonCatalog {
  /**
   * @param entry Lesson.
   * @param scene Chapter of that lesson.
   * @returns Composition ID of the chapter, such as PresentPerfect-01-hook.
   */
  public static chapterId(entry: LessonEntry, scene: TimedScene): string {
    return `${entry.composition}-${String(scene.index + 1).padStart(2, "0")}-${scene.id}`;
  }

  /**
   * Finds a full-lesson or chapter composition and lists where each narration clip starts.
   * @param compositionId Composition ID.
   * @returns The composition's timeline.
   * @throws Error when no lesson defines the composition.
   */
  public static timeline(compositionId: string): CompositionTimeline {
    for (const entry of lessons) {
      const { plan } = entry;
      const scenes = compositionId === entry.composition
        ? plan.scenes
        : plan.scenes.filter((scene) => this.chapterId(entry, scene) === compositionId);
      if (scenes.length === 0) continue;
      const full = scenes.length === plan.scenes.length;
      let offset = full ? LessonPlan.titleFrames : 0;
      const clips: CompositionTimeline["clips"] = [];
      const chapters: CompositionTimeline["chapters"] = [];
      for (const scene of scenes) {
        chapters.push({ title: `${String(scene.index + 1).padStart(2, "0")} ${scene.title}`, start: offset, end: offset + scene.duration });
        for (const timed of scene.lines) clips.push({ file: timed.clip.file, frame: offset + timed.from });
        offset += scene.duration;
      }
      return {
        output: full ? entry.id : `${entry.id}-${compositionId.slice(entry.composition.length + 1)}`,
        title: full ? plan.script.title : `${plan.script.title} · ${scenes[0].title}`,
        fps: LessonPlan.fps,
        total: offset,
        clips,
        chapters,
      };
    }
    throw new Error(`Unknown composition "${compositionId}". Register the lesson in src/lessons.ts.`);
  }
}
