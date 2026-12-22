/** One visual element on the lesson stage. */
export type StageItem =
  | { type: "heading"; text: string; sub?: string }
  | { type: "point"; text: string }
  | { type: "formula"; parts?: FormulaPart[] }
  | { type: "verbs"; rows: string[][]; headers?: string[]; highlight?: number }
  | { type: "wrong"; text: string }
  | { type: "timeline"; mode: TimelineMode }
  | { type: "example"; mark: string; zh: string; label?: string };

/** One piece of a sentence formula. `aux` is green, `verb` is orange, `time` is red. */
export interface FormulaPart {
  text: string;
  role?: "plain" | "aux" | "verb" | "time";
}

/** The scenes a timeline diagram can illustrate. */
export type TimelineMode =
  | "past"
  | "perfect"
  | "experience"
  | "duration"
  | "conflict"
  | "habit"
  | "fact"
  | "progressive"
  | "temporary"
  | "sequence"
  | "willNow"
  | "goingTo"
  | "future"
  | "pastProgressive"
  | "interrupted";

/** One narrated line of the script. */
export interface ScriptLine {
  voice: "zh" | "en";
  /** Chinese narration text. English lines derive their speech from `mark`. */
  say?: string;
  /** English sentence with markup: [[have]], {{participle}}, ((past time)). */
  mark?: string;
  zh?: string;
  label?: string;
  show?: StageItem;
  /** Clears the stage before this line's item appears. */
  clear?: boolean;
  /** Seconds of silence after the line so the learner can answer aloud. */
  pause?: number;
}

/** One chapter of a lesson video. */
export interface ScriptScene {
  id: string;
  title: string;
  lines: ScriptLine[];
}

/** A complete lesson script. */
export interface LessonScript {
  id: string;
  title: string;
  subtitle: string;
  lesson: string;
  scenes: ScriptScene[];
}

/** Generated narration for one line. */
export interface NarrationClip {
  file: string;
  seconds: number;
}
