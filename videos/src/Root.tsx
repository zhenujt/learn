import { Fragment } from "react";
import { Composition } from "remotion";
import { LessonScene, LessonVideo } from "./lesson/LessonVideo";
import { LessonPlan } from "./lesson/plan";
import { LessonCatalog, lessons } from "./lessons";

const size = { fps: LessonPlan.fps, width: 1920, height: 1080 };

/** Registers each lesson as a full video plus one composition per chapter. */
export function RemotionRoot() {
  return (
    <>
      {lessons.map((entry) => (
        <Fragment key={entry.composition}>
          <Composition id={entry.composition} component={LessonVideo} durationInFrames={entry.plan.totalFrames} defaultProps={{ plan: entry.plan }} {...size} />
          {entry.plan.scenes.map((scene) => (
            <Composition
              key={LessonCatalog.chapterId(entry, scene)}
              id={LessonCatalog.chapterId(entry, scene)}
              component={LessonScene}
              durationInFrames={scene.duration}
              defaultProps={{ plan: entry.plan, scene }}
              {...size}
            />
          ))}
        </Fragment>
      ))}
    </>
  );
}
