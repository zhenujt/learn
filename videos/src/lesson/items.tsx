import type { CSSProperties, ReactNode } from "react";
import { interpolate } from "remotion";
import { theme } from "./theme";
import type { FormulaPart, StageItem, TimelineMode } from "./types";

type Token = { text: string; kind: "plain" | "aux" | "participle" | "time" };

/** Splits example markup into colored tokens. */
export class MarkupParser {
  private static readonly pattern = /\[\[(.+?)\]\]|\{\{(.+?)\}\}|\(\((.+?)\)\)/g;

  /**
   * @param mark Text with [[have]], {{participle}}, and ((past time)) markers.
   * @returns Tokens in reading order.
   */
  public static parse(mark: string): Token[] {
    const tokens: Token[] = [];
    let last = 0;
    for (const match of mark.matchAll(this.pattern)) {
      if (match.index > last) tokens.push({ text: mark.slice(last, match.index), kind: "plain" });
      const kind = match[1] !== undefined ? "aux" : match[2] !== undefined ? "participle" : "time";
      tokens.push({ text: match[1] ?? match[2] ?? match[3], kind });
      last = match.index + match[0].length;
    }
    if (last < mark.length) tokens.push({ text: mark.slice(last), kind: "plain" });
    return tokens;
  }
}

const tokenStyle: Record<Token["kind"], CSSProperties> = {
  plain: {},
  aux: { color: theme.aux, fontWeight: 700, borderBottom: `5px solid ${theme.aux}` },
  participle: { color: theme.participle, fontWeight: 700, borderBottom: `5px solid ${theme.participle}` },
  time: { color: theme.time, fontWeight: 600, background: "#f8e2df", borderRadius: 8, padding: "0 8px" },
};

/** Renders an English sentence with grammar parts colored. */
export function Marked({ mark }: { mark: string }) {
  return <>{MarkupParser.parse(mark).map((token, index) => <span key={index} style={tokenStyle[token.kind]}>{token.text}</span>)}</>;
}

/** Formula used when a script writes `{ "type": "formula" }` without parts. */
class FormulaDefaults {
  public static readonly presentPerfect: FormulaPart[] = [
    { text: "主语" },
    { text: "have / has", role: "aux" },
    { text: "过去分词", role: "verb" },
  ];
}

const card: CSSProperties = {
  background: theme.paper,
  border: `2px solid ${theme.line}`,
  borderRadius: 20,
  padding: "26px 40px",
  boxShadow: "0 6px 18px rgba(40, 40, 30, 0.06)",
};

function Label({ children, tone = theme.accent }: { children: ReactNode; tone?: string }) {
  return (
    <span style={{ alignSelf: "flex-start", padding: "6px 16px", borderRadius: 999, background: tone, color: "white", fontSize: 26, fontFamily: theme.chinese, fontWeight: 600 }}>
      {children}
    </span>
  );
}

/** Draws a time axis showing how a tense looks at events. */
function Timeline({ mode, progress }: { mode: TimelineMode; progress: number }) {
  const now = TimelineGeometry.now(mode);
  const event = 360;
  const draw = (start: number, length = 0.55) => interpolate(progress, [start, start + length], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const text = { fontFamily: theme.chinese, fontSize: 30, fill: theme.ink } as const;
  const nowActive = !TimelineGeometry.pastOnly.includes(mode);
  return (
    <svg viewBox="0 50 1500 235" style={{ width: "100%", display: "block" }}>
      <defs>
        {[["head", theme.muted], ["teal", theme.accent], ["red", theme.time]].map(([id, color]) => (
          <marker key={id} id={id} markerUnits="userSpaceOnUse" markerWidth="28" markerHeight="24" refX="24" refY="12" orient="auto">
            <path d="M0,0 L28,12 L0,24 z" fill={color} />
          </marker>
        ))}
      </defs>
      <line x1="60" y1="190" x2="1440" y2="190" stroke={theme.muted} strokeWidth="5" markerEnd="url(#head)" />
      <text x="150" y="250" {...text} fill={theme.muted}>过去</text>
      <text x="1330" y="250" {...text} fill={theme.muted}>将来</text>
      <g opacity={nowActive ? 1 : 0.35}>
        <line x1={now} y1="120" x2={now} y2="215" stroke={theme.accent} strokeWidth="6" />
        <rect x={now - 70} y="225" width="140" height="50" rx="12" fill={nowActive ? theme.accent : theme.muted} />
        <text x={now} y="261" textAnchor="middle" {...text} fill="white" fontWeight="700">现在</text>
      </g>
      {(mode === "past" || mode === "perfect" || mode === "conflict") && (
        <>
          <circle cx={event} cy="190" r={18 * draw(0, 0.3)} fill={mode === "conflict" ? theme.time : theme.participle} />
          <text x={event} y="250" textAnchor="middle" {...text}>{mode === "conflict" ? "yesterday" : "做了某事"}</text>
        </>
      )}
      {mode === "past" && (
        <g opacity={draw(0.2, 0.4)}>
          <rect x={event - 110} y="120" width="220" height="145" rx="14" fill="none" stroke={theme.participle} strokeWidth="4" strokeDasharray="12 9" />
          <text x={event + 130} y="140" {...text} fontWeight="700" fill={theme.participle}>只拍下“那时候”</text>
        </g>
      )}
      {mode === "perfect" && (
        <>
          <path d={`M${event},170 Q${(event + now) / 2},50 ${now - 8},158`} fill="none" stroke={theme.accent} strokeWidth="6" markerEnd="url(#teal)" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(0.15, 0.6)} />
          <g opacity={draw(0.6, 0.3)}>
            <text x={now + 24} y="130" {...text} fontWeight="700" fill={theme.accent}>现在的结果 ✓</text>
          </g>
        </>
      )}
      {mode === "experience" && (
        <>
          <path d={`M110,150 L110,130 L${now},130 L${now},150`} fill="none" stroke={theme.accent} strokeWidth="5" opacity={draw(0, 0.4)} />
          <text x={(110 + now) / 2} y="112" textAnchor="middle" {...text} fontWeight="700" fill={theme.accent} opacity={draw(0.2, 0.3)}>从以前到现在：有没有做过？</text>
          {[300, 560, 820].map((x, index) => <circle key={x} cx={x} cy="190" r={14 * draw(0.35 + index * 0.15, 0.2)} fill={theme.participle} />)}
          <text x="300" y="250" textAnchor="middle" {...text} opacity={draw(0.6, 0.3)}>不管哪一次</text>
        </>
      )}
      {mode === "duration" && (
        <>
          <rect x="420" y="176" height="28" rx="14" width={(now - 420) * draw(0.1, 0.7)} fill={theme.accent} />
          <line x1={now} y1="190" x2={now + 160} y2="190" stroke={theme.accent} strokeWidth="6" strokeDasharray="14 10" opacity={draw(0.8, 0.2)} />
          <text x={now + 24} y="140" {...text} fill={theme.accent} fontWeight="700" opacity={draw(0.8, 0.2)}>还在继续 →</text>
          <line x1="420" y1="150" x2="420" y2="230" stroke={theme.time} strokeWidth="5" opacity={draw(0, 0.3)} />
          <text x="420" y="268" textAnchor="middle" {...text} fill={theme.time} opacity={draw(0, 0.3)}>since：起点</text>
          <text x={(420 + now) / 2} y="158" textAnchor="middle" {...text} fontWeight="700" opacity={draw(0.4, 0.3)}>for：一段时间</text>
        </>
      )}
      {mode === "conflict" && (
        <>
          <line x1="770" y1="140" x2={now - 20} y2="140" stroke={theme.accent} strokeWidth="6" markerEnd="url(#teal)" opacity={draw(0.1, 0.3)} />
          <text x="925" y="112" textAnchor="middle" {...text} fill={theme.accent} fontWeight="700" opacity={draw(0.1, 0.3)}>have：看着现在</text>
          <line x1="690" y1="140" x2={event + 30} y2="140" stroke={theme.time} strokeWidth="6" markerEnd="url(#red)" opacity={draw(0.4, 0.3)} />
          <text x="525" y="112" textAnchor="middle" {...text} fill={theme.time} fontWeight="700" opacity={draw(0.4, 0.3)}>yesterday：拉回过去</text>
          <text x="730" y="158" textAnchor="middle" fontSize="54" opacity={draw(0.7, 0.2)}>⚡</text>
        </>
      )}
      {mode === "habit" && (
        <>
          <path d="M160,150 L160,130 L1360,130 L1360,150" fill="none" stroke={theme.accent} strokeWidth="5" strokeDasharray="14 10" opacity={draw(0, 0.3)} />
          <text x={now} y="112" textAnchor="middle" {...text} fontWeight="700" fill={theme.accent} opacity={draw(0.1, 0.3)}>反复发生：每天、每次、经常</text>
          {[220, 400, 580, 940, 1120, 1300].map((x, index) => <circle key={x} cx={x} cy="190" r={15 * draw(0.2 + index * 0.1, 0.15)} fill={theme.participle} />)}
        </>
      )}
      {mode === "fact" && (
        <>
          <rect x="110" y="176" height="28" rx="14" width={1270 * draw(0, 0.6)} fill={theme.accent} opacity="0.85" />
          <text x={now} y="108" textAnchor="middle" {...text} fontWeight="700" fill={theme.accent} opacity={draw(0.4, 0.3)}>一直成立：事实、流程、观点</text>
        </>
      )}
      {mode === "progressive" && (
        <>
          <rect x={now - 180} y="176" height="28" rx="14" width={360 * draw(0, 0.6)} fill={theme.participle} />
          <line x1={now + 180} y1="190" x2={now + 280} y2="190" stroke={theme.participle} strokeWidth="6" strokeDasharray="12 9" opacity={draw(0.6, 0.2)} />
          <text x={now + 200} y="150" {...text} fontWeight="700" fill={theme.participle} opacity={draw(0.3, 0.3)}>正在进行，还没结束</text>
          <text x={now - 180} y="250" textAnchor="middle" {...text} fill={theme.muted} opacity={draw(0.1, 0.3)}>已经开始</text>
          <text x={now + 290} y="250" textAnchor="middle" {...text} fill={theme.muted} opacity={draw(0.6, 0.3)}>还没结束</text>
        </>
      )}
      {mode === "temporary" && (
        <>
          <rect x={now - 420} y="160" width="800" height="60" rx="18" fill={theme.highlight} stroke={theme.participle} strokeWidth="4" strokeDasharray="14 10" opacity={draw(0, 0.4)} />
          <text x={now - 420} y="108" {...text} fontWeight="700" fill={theme.participle} opacity={draw(0.3, 0.3)}>这阵子在做（暂时的），不一定是此刻</text>
          <text x={now + 380} y="250" textAnchor="middle" {...text} fill={theme.muted} opacity={draw(0.6, 0.3)}>过阵子会结束</text>
        </>
      )}
      {mode === "sequence" && (
        <>
          {[340, 580, 820].map((x, index) => (
            <g key={x}>
              <circle cx={x} cy="190" r={18 * draw(index * 0.25, 0.2)} fill={theme.participle} />
              <text x={x} y="250" textAnchor="middle" {...text} fontWeight="700" opacity={draw(index * 0.25, 0.2)}>{["① 先", "② 然后", "③ 最后"][index]}</text>
              {index > 0 && <path d={`M${x - 225},165 Q${x - 120},110 ${x - 22},165`} fill="none" stroke={theme.participle} strokeWidth="4" markerEnd="url(#head)" opacity={draw(index * 0.25, 0.2)} />}
            </g>
          ))}
          <text x="580" y="100" textAnchor="middle" {...text} fontWeight="700" fill={theme.participle} opacity={draw(0.7, 0.2)}>按顺序讲过去的事</text>
        </>
      )}
      {mode === "willNow" && (
        <>
          <text x={now} y="112" textAnchor="middle" fontSize="48" opacity={draw(0, 0.3)}>⚡</text>
          <text x={now - 40} y="150" textAnchor="end" {...text} fontWeight="700" fill={theme.aux} opacity={draw(0, 0.3)}>说话这一刻才决定</text>
          <path d={`M${now + 10},170 Q${(now + 1150) / 2},70 1140,168`} fill="none" stroke={theme.aux} strokeWidth="6" markerEnd="url(#head)" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(0.3, 0.5)} />
          <circle cx="1150" cy="190" r={18 * draw(0.75, 0.2)} fill={theme.participle} />
          <text x="1150" y="250" textAnchor="middle" {...text} opacity={draw(0.75, 0.2)}>将来去做</text>
        </>
      )}
      {mode === "goingTo" && (
        <>
          <circle cx="400" cy="190" r={14 * draw(0, 0.2)} fill={theme.aux} />
          <text x="400" y="150" textAnchor="middle" fontSize="40" opacity={draw(0, 0.2)}>💡</text>
          <text x="400" y="250" textAnchor="middle" {...text} fontWeight="700" fill={theme.aux} opacity={draw(0, 0.3)}>之前就打算好了</text>
          <path d={`M410,170 Q775,70 1140,168`} fill="none" stroke={theme.aux} strokeWidth="6" markerEnd="url(#head)" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(0.25, 0.5)} />
          <text x="775" y="100" textAnchor="middle" {...text} fontWeight="700" fill={theme.aux} opacity={draw(0.5, 0.3)}>计划已经在路上</text>
          <circle cx="1150" cy="190" r={18 * draw(0.75, 0.2)} fill={theme.participle} />
          <text x="1150" y="250" textAnchor="middle" {...text} opacity={draw(0.75, 0.2)}>计划要做的事</text>
        </>
      )}
      {mode === "future" && (
        <>
          <line x1={now + 20} y1="140" x2="1130" y2="140" stroke={theme.aux} strokeWidth="6" strokeDasharray="14 10" markerEnd="url(#head)" opacity={draw(0, 0.4)} />
          <text x={(now + 1150) / 2} y="118" textAnchor="middle" {...text} fontWeight="700" fill={theme.aux} opacity={draw(0.2, 0.3)}>站在现在，往将来看</text>
          <circle cx="1150" cy="190" r={18 * draw(0.5, 0.2)} fill={theme.participle} />
          <text x="1150" y="250" textAnchor="middle" {...text} opacity={draw(0.5, 0.2)}>将来的事</text>
        </>
      )}
      {mode === "pastProgressive" && (
        <>
          <rect x="240" y="176" height="28" rx="14" width={460 * draw(0, 0.6)} fill={theme.participle} />
          <line x1="470" y1="148" x2="470" y2="232" stroke={theme.time} strokeWidth="6" opacity={draw(0.5, 0.2)} />
          <text x="470" y="128" textAnchor="middle" {...text} fontWeight="700" fill={theme.participle} opacity={draw(0.5, 0.3)}>那一刻：正在做，还没做完</text>
          <text x="470" y="268" textAnchor="middle" {...text} fill={theme.time} fontWeight="700" opacity={draw(0.5, 0.3)}>过去的某个时刻</text>
        </>
      )}
      {mode === "interrupted" && (
        <>
          <rect x="200" y="176" height="28" rx="14" width={560 * draw(0, 0.5)} fill={theme.participle} />
          <text x="200" y="108" {...text} fontWeight="700" fill={theme.participle} opacity={draw(0.2, 0.3)}>背景：正在做…（was / were + -ing）</text>
          <circle cx="560" cy="190" r={22 * draw(0.6, 0.2)} fill={theme.time} />
          <text x="560" y="168" textAnchor="middle" fontSize="40" opacity={draw(0.6, 0.2)}>⚡</text>
          <text x="560" y="250" textAnchor="middle" {...text} fontWeight="700" fill={theme.time} opacity={draw(0.6, 0.3)}>突然发生（一般过去时）</text>
        </>
      )}
    </svg>
  );
}

/** Where "now" sits on the axis, and which modes only concern the past. */
class TimelineGeometry {
  public static readonly pastOnly: TimelineMode[] = ["past", "sequence", "pastProgressive", "interrupted"];

  /**
   * @param mode Timeline mode.
   * @returns X position of "now": centered for present tenses, left of center for the future.
   */
  public static now(mode: TimelineMode): number {
    if (["habit", "fact", "progressive", "temporary"].includes(mode)) return 760;
    if (["willNow", "goingTo", "future"].includes(mode)) return 640;
    return 1080;
  }
}

/** Estimates rendered heights so a crowded stage can be scaled to fit. */
export class StageLayout {
  private static readonly lineWidth = 1500;

  /**
   * @param item Stage item.
   * @returns Approximate height in pixels at full scale.
   */
  public static height(item: StageItem): number {
    const lines = (text: string, size: number) => Math.max(1, Math.ceil((text.length * size * 0.62) / this.lineWidth));
    switch (item.type) {
      case "heading": return 120 + (item.sub ? 76 : 0);
      case "point": return 56 + lines(item.text, 42) * 56;
      case "formula": {
        const parts = item.parts ?? [];
        const length = parts.reduce((sum, part) => sum + part.text.length, 0) + parts.length * 3;
        return length > 52 ? 250 : 180;
      }
      case "verbs": return 44 + 40 + item.rows.length * 56;
      case "wrong": return 128;
      case "timeline": return 252;
      case "example": {
        const english = item.mark.replace(/\[\[|\]\]|\{\{|\}\}|\(\(|\)\)/g, "");
        const size = english.length > 64 ? 44 : 58;
        return 56 + (item.label ? 50 : 0) + lines(english, size * 0.9) * size * 1.35 + 60;
      }
    }
  }
}

/**
 * Renders one stage item.
 * @param props Item, entrance progress from 0 to 1, and whether it is being narrated now.
 */
export function StageItemView({ item, progress, active }: { item: StageItem; progress: number; active: boolean }) {
  const enter: CSSProperties = {
    opacity: progress,
    transform: `translateY(${(1 - progress) * 40}px)`,
  };
  const highlight: CSSProperties = active ? { borderColor: theme.accent, background: theme.highlight } : {};
  switch (item.type) {
    case "heading":
      return (
        <div style={{ ...enter, textAlign: "center", fontFamily: theme.chinese }}>
          <div style={{ fontSize: 96, fontWeight: 800, color: theme.ink, letterSpacing: 2 }}>{item.text}</div>
          {item.sub && <div style={{ marginTop: 18, fontSize: 44, color: theme.accent, fontWeight: 600 }}>{item.sub}</div>}
        </div>
      );
    case "point":
      return (
        <div style={{ ...enter, ...card, ...highlight, borderLeft: `12px solid ${theme.accent}`, fontFamily: theme.font, fontSize: 42, fontWeight: 600, color: theme.ink }}>
          {item.text}
        </div>
      );
    case "formula": {
      const parts = item.parts ?? FormulaDefaults.presentPerfect;
      const length = parts.reduce((sum, part) => sum + part.text.length, 0) + parts.length * 3;
      const color = { plain: theme.ink, aux: theme.aux, verb: theme.participle, time: theme.time };
      return (
        <div style={{ ...enter, ...card, ...highlight, display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "center", fontFamily: theme.font, fontSize: length > 34 ? 48 : 64, fontWeight: 700, padding: "48px 40px" }}>
          {parts.map((part, index) => {
            const role = part.role ?? "plain";
            return (
              <span key={index} style={{ display: "contents" }}>
                {index > 0 && <span style={{ color: theme.muted }}>+</span>}
                <span style={{ color: color[role], borderBottom: role === "plain" ? undefined : `6px solid ${color[role]}` }}>{part.text}</span>
              </span>
            );
          })}
        </div>
      );
    }
    case "verbs": {
      const headers = item.headers ?? ["原形", "过去式", "过去分词"];
      const key = item.highlight ?? headers.length - 1;
      return (
        <div style={{ ...enter, ...card, ...highlight, padding: "20px 40px", fontFamily: theme.font }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${headers.length}, 1fr)`, rowGap: 4, fontSize: 40 }}>
            {headers.map((title, index) => (
              <div key={title} style={{ fontFamily: theme.chinese, fontSize: 30, fontWeight: 700, color: index === key ? theme.participle : theme.muted }}>{title}</div>
            ))}
            {item.rows.flatMap((row) => row.map((cell, index) => (
              <div key={`${row[0]}-${index}`} style={{ fontWeight: index === key ? 700 : 500, color: index === key ? theme.participle : theme.ink }}>{cell}</div>
            )))}
          </div>
        </div>
      );
    }
    case "wrong":
      return (
        <div style={{ ...enter, ...card, borderColor: theme.wrong, background: "#fbeeec", display: "flex", alignItems: "center", gap: 24, fontFamily: theme.font, fontSize: 52 }}>
          <span style={{ color: theme.wrong, fontWeight: 800 }}>✗</span>
          <span style={{ color: theme.wrong, textDecoration: "line-through", textDecorationThickness: 4 }}>{item.text}</span>
        </div>
      );
    case "timeline":
      return (
        <div style={{ ...enter, ...card, padding: "4px 24px" }}>
          <Timeline mode={item.mode} progress={progress} />
        </div>
      );
    case "example": {
      const plainLength = item.mark.replace(/\[\[|\]\]|\{\{|\}\}|\(\(|\)\)/g, "").length;
      return (
        <div style={{ ...enter, ...card, ...highlight, display: "flex", flexDirection: "column", gap: 12 }}>
          {item.label && <Label tone={item.label.startsWith("✓") ? theme.right : theme.accent}>{item.label}</Label>}
          <div style={{ fontFamily: theme.font, fontSize: plainLength > 64 ? 44 : 58, fontWeight: 500, color: theme.ink, lineHeight: 1.35 }}>
            <Marked mark={item.mark} />
          </div>
          <div style={{ fontFamily: theme.chinese, fontSize: 34, color: theme.muted }}>{item.zh}</div>
        </div>
      );
    }
  }
}
