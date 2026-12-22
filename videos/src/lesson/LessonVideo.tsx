import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, Series, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { StageItemView, StageLayout } from "./items";
import { LessonPlan, type TimedScene } from "./plan";
import { theme } from "./theme";

const MARKUP = /\[\[|\]\]|\{\{|\}\}|\(\(|\)\)/g;

function Header({ plan, scene }: { plan: LessonPlan; scene: TimedScene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "34px 80px 0", fontFamily: theme.chinese }}>
      <div style={{ display: "flex", gap: 8 }}>
        {plan.scenes.map((item) => (
          <div key={item.id} style={{ flex: 1, height: 8, borderRadius: 4, background: item.index < scene.index ? theme.accent : item.index === scene.index ? theme.participle : theme.line }} />
        ))}
      </div>
      <div style={{ marginTop: 22, display: "flex", alignItems: "baseline", justifyContent: "space-between", opacity: enter, transform: `translateX(${(1 - enter) * -30}px)` }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
          <span style={{ fontSize: 32, fontWeight: 700, color: theme.participle }}>{String(scene.index + 1).padStart(2, "0")}</span>
          <span style={{ fontSize: 44, fontWeight: 800, color: theme.ink }}>{scene.title}</span>
        </div>
        <span style={{ fontSize: 28, color: theme.muted }}>{plan.script.title} · {plan.script.lesson.split(" ")[0]}</span>
      </div>
    </div>
  );
}

function Caption({ scene }: { scene: TimedScene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = LessonPlan.stepAt(scene, frame);
  if (step < 0) return null;
  const timed = scene.lines[step];
  const inPause = frame >= timed.from + timed.speechFrames;
  const remaining = Math.ceil((timed.from + timed.duration - frame) / fps);
  const content = inPause
    ? <span style={{ color: "#ffd9a8", fontWeight: 700 }}>⏸ 先自己用英语回答 · {remaining}</span>
    : timed.line.voice === "zh"
      ? timed.line.say
      : <span style={{ color: "#bfe3d9" }}>🔊 听一遍，跟着说一遍：{timed.line.mark?.replace(MARKUP, "")}</span>;
  return (
    <div style={{ position: "absolute", left: 120, right: 120, bottom: 44, display: "flex", justifyContent: "center" }}>
      <div style={{ maxWidth: 1600, padding: "16px 34px", borderRadius: 16, background: "rgba(23, 33, 30, 0.86)", color: "white", fontFamily: theme.chinese, fontSize: 36, lineHeight: 1.45, textAlign: "center" }}>
        {content}
      </div>
    </div>
  );
}

function Stage({ scene }: { scene: TimedScene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = LessonPlan.stepAt(scene, frame);
  if (step < 0) return null;
  const items = LessonPlan.stageAt(scene, step);
  const available = 1080 - 160 - 190;
  const needed = items.reduce((sum, placed) => sum + StageLayout.height(placed.item), 0) + (items.length - 1) * 26;
  const scale = Math.min(1, available / needed);
  return (
    <div style={{ position: "absolute", top: 160, bottom: 190, left: 160, right: 160, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26, transform: `scale(${scale})`, transformOrigin: "center" }}>
      {items.map(({ item, step: itemStep }) => {
        const start = scene.lines[itemStep].from;
        const progress = item.type === "timeline"
          ? Math.min(1, Math.max(0, (frame - start) / (fps * 2.2)))
          : spring({ frame: frame - start, fps, config: { damping: 200 }, durationInFrames: 18 });
        const active = itemStep === step;
        // Remount when the highlight toggles: React removing the borderColor override would otherwise also clear the color set by the border shorthand, leaving a black border.
        return <StageItemView key={`${itemStep}-${item.type}-${active}`} item={item} progress={progress} active={active} />;
      })}
      </div>
    </div>
  );
}

/**
 * Renders one chapter with its narration.
 * @param props The lesson plan and the chapter to render.
 */
export function LessonScene({ plan, scene }: { plan: LessonPlan; scene: TimedScene }) {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: theme.background }}>
      <Header plan={plan} scene={scene} />
      <Stage scene={scene} />
      <Caption scene={scene} />
      {scene.lines.map((timed, index) => (
        <Sequence key={index} from={timed.from} durationInFrames={timed.speechFrames} premountFor={fps}>
          <Audio src={staticFile(timed.clip.file)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}

function TitleCard({ plan }: { plan: LessonPlan }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: theme.accent, alignItems: "center", justifyContent: "center", fontFamily: theme.chinese, color: "white" }}>
      <div style={{ opacity: enter, transform: `scale(${0.92 + enter * 0.08})`, textAlign: "center" }}>
        <div style={{ fontSize: 34, letterSpacing: 6, opacity: 0.8 }}>软件开发会议英语 · 语法讲解</div>
        <div style={{ marginTop: 26, fontSize: 140, fontWeight: 800 }}>{plan.script.title}</div>
        <div style={{ marginTop: 20, fontSize: 56, fontWeight: 600, color: "#ffd9a8" }}>{plan.script.subtitle}</div>
        <div style={{ marginTop: 48, fontSize: 30, opacity: 0.75 }}>配套课程：{plan.script.lesson}</div>
      </div>
    </AbsoluteFill>
  );
}

/**
 * Renders the full video: a title card followed by every chapter.
 * @param props The lesson plan.
 */
export function LessonVideo({ plan }: { plan: LessonPlan }) {
  return (
    <Series>
      <Series.Sequence durationInFrames={LessonPlan.titleFrames}>
        <TitleCard plan={plan} />
      </Series.Sequence>
      {plan.scenes.map((scene) => (
        <Series.Sequence key={scene.id} durationInFrames={scene.duration}>
          <LessonScene plan={plan} scene={scene} />
        </Series.Sequence>
      ))}
    </Series>
  );
}
