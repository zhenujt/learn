import { afterEach, describe, expect, it, vi } from "vitest";
import type { Element } from "hast";
import { PronunciationPlayer } from "./pronunciation";
import { PronunciationMarker } from "./rehype-pronunciation";
import { SpokenEnglish } from "./spoken-text";

describe("pronunciation", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("removes brackets but preserves meaningful punctuation", () => {
    expect(PronunciationPlayer.normalize("  I (don't) pay （$8.50） [today]  "))
      .toBe("I don't pay $8.50 today");
    const url = new URL(PronunciationPlayer.url("apple（fruit） & pear?"));
    expect(url.origin).toBe("https://dict.youdao.com");
    expect(url.pathname).toBe("/dictvoice");
    expect(url.searchParams.get("audio")).toBe("apple fruit & pear?");
    expect(url.searchParams.get("type")).toBe("2");
    expect(url.searchParams.has("sign")).toBe(false);
  });

  it("tries a recording before Youdao and falls back only on failure", async () => {
    const urls: string[] = [];
    class FakeAudio {
      onended?: () => void;
      onplaying?: () => void;
      onerror?: () => void;
      private url = "";
      set src(value: string) { this.url = value; urls.push(value); }
      async play() {
        if (this.url === "missing.mp3") throw new Error("missing");
        queueMicrotask(() => this.onended?.());
      }
      pause() {}
      removeAttribute() {}
      load() {}
    }
    let created = 0;
    vi.stubGlobal("Audio", class extends FakeAudio { constructor() { super(); created += 1; } });
    vi.stubGlobal("document", { querySelectorAll: () => [] });
    vi.stubGlobal("window", {});
    const player = new PronunciationPlayer();
    await player.play("apple", { recording: "recorded.mp3" });
    expect(created).toBe(1);
    expect(urls).toEqual(["recorded.mp3"]);
    urls.length = 0;
    await player.play("apple (fruit)", { recording: "missing.mp3" });
    expect(urls).toEqual(["missing.mp3", PronunciationPlayer.url("apple fruit")]);
    expect(created).toBe(1);
  });

  it("speaks whole sentences with device speech during the tap instead of waiting for Youdao", async () => {
    const urls: string[] = [];
    vi.stubGlobal("Audio", class { set src(value: string) { urls.push(value); } });
    vi.stubGlobal("document", { querySelectorAll: () => [] });
    const spoken: string[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      volume = 1;
      onstart?: () => void;
      onend?: () => void;
      constructor(public text: string) {}
    });
    vi.stubGlobal("window", {
      speechSynthesis: {
        cancel() {},
        getVoices: () => [],
        speak(utterance: { text: string; onstart?: () => void; onend?: () => void }) {
          spoken.push(utterance.text);
          queueMicrotask(() => { utterance.onstart?.(); utterance.onend?.(); });
        },
      },
    });
    const playing = new PronunciationPlayer().play("Ken, any updates?");
    expect(spoken).toEqual([" ", "Ken, any updates?"]);
    await playing;
    expect(urls).toEqual([]);
  });
});
describe("pronunciation markers", () => {
  it("marks each English line but not English words inside a Chinese translation", () => {
    expect(SpokenEnglish.line("Can you take a look at the PR?")).toBe("Can you take a look at the PR?");
    expect(SpokenEnglish.line("你能看一下这个 PR 吗？")).toBeUndefined();
    expect(SpokenEnglish.line("Ken，有什么进展吗？")).toBeUndefined();
    expect(SpokenEnglish.line("S + V + O")).toBeUndefined();
  });

  it("places a marker directly after each English sentence in prose", () => {
    const paragraph: Element = {
      type: "element",
      tagName: "p",
      properties: {},
      children: [{ type: "text", value: "Ken，有什么进展吗？Not yet. I'm still working on it. 他还在做。" }],
    };
    PronunciationMarker.visit({ type: "root", children: [paragraph] });
    const rendered = paragraph.children.map((child) => child.type === "text"
      ? child.value
      : `[${(child as Element).properties["data-pronunciation"]}]`).join("");
    expect(rendered).toBe("Ken，有什么进展吗？Not yet.[Not yet.] I'm still working on it.[I'm still working on it.] 他还在做。");
  });

  it("marks a nested list item once", () => {
    const inner: Element = { type: "element", tagName: "li", properties: {}, children: [{ type: "text", value: "He smiled in a friendly way." }] };
    const outer: Element = {
      type: "element",
      tagName: "li",
      properties: {},
      children: [{ type: "text", value: "形容词：" }, { type: "element", tagName: "ul", properties: {}, children: [inner] }],
    };
    PronunciationMarker.visit({ type: "root", children: [outer] });
    expect(inner.children.filter((child) => child.type === "element")).toHaveLength(1);
    expect(outer.children.filter((child) => child.type === "element")).toHaveLength(1);
  });
});
