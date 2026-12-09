import { Fragment, useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { pronunciation } from "./pronunciation";
import "./spoken-text.css";

/** Extracts readable English stretches from bilingual learning material. */
export class SpokenEnglish {
  /**
   * Finds English words and sentences, excluding URLs and phonetic transcriptions.
   * @param text Bilingual display text.
   * @returns English stretches suitable for individual playback controls.
   */
  public static segments(text: string): string[] {
    const cleaned = text.replace(/https?:\/\/\S+|\S+@\S+|\/[^/\n]*[əɪʊæɑɔʌɛɜθðʃʒŋˈˌ][^/\n]*\//g, " ");
    return [...cleaned.matchAll(/[A-Za-z0-9$][A-Za-z0-9\t '\u2019",.!?:;()（）\[\]{}$%+&#=_-]*/g)]
      .map((match) => match[0].trim())
      .filter((value) => /[A-Za-z]/.test(value));
  }

  private static readonly chinese = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;

  /**
   * Decides whether a line of an example block is English to read aloud.
   * @param line One line of a fenced example block.
   * @returns Text to pronounce, or undefined for Chinese, mixed, or symbol-only lines.
   */
  public static line(line: string): string | undefined {
    const speech = this.phrase(line);
    return speech && /[A-Za-z]{2,}/.test(speech) ? speech : undefined;
  }

  /**
   * Accepts any English word or phrase, including single letters such as `a` or `I`.
   * @param text Inline example text.
   * @returns Text to pronounce, or undefined when the text contains Chinese or no letters.
   */
  public static phrase(text: string): string | undefined {
    if (this.chinese.test(text)) return undefined;
    const speech = this.segments(text).join(" ");
    return /[A-Za-z]/.test(speech) ? speech : undefined;
  }

  /**
   * Splits prose into clauses and keeps only clauses written entirely in English.
   * English inside a Chinese clause, such as a product name in a translation, is skipped.
   * @param text Flattened text of one paragraph, list item, or table cell.
   * @returns Character offsets just after each English clause, with the text to pronounce.
   */
  public static clauses(text: string): { end: number; speech: string }[] {
    const result: { end: number; speech: string }[] = [];
    const boundary = /[。！？；：\n]|[.!?](?=\s|$|[\u3400-\u9fff])|\s[—→]\s/g;
    let start = 0;
    const add = (end: number) => {
      const clause = text.slice(start, end);
      start = end;
      const speech = this.line(clause);
      if (!speech) return;
      const trimmed = clause.trimEnd().length;
      result.push({ end: end - (clause.length - trimmed), speech });
    };
    for (const match of text.matchAll(boundary)) {
      const sentenceEnd = /^[.!?]$/.test(match[0]);
      add(sentenceEnd ? match.index + 1 : match.index);
      if (!sentenceEnd) start = match.index + match[0].length;
    }
    add(text.length);
    return result;
  }
}

/**
 * Renders an accessible pronunciation control with source and error feedback.
 * @param props English text and optional pre-generated recording.
 * @returns An inline playback control.
 */
export function SpeechButton({ text, recording, beforePlay }: {
  text: string;
  recording?: string;
  beforePlay?: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");
  const requestRef = useRef(0);
  const activeRef = useRef(false);
  useEffect(() => () => {
    requestRef.current += 1;
    if (activeRef.current) pronunciation.stop();
  }, []);
  const play = async () => {
    const request = ++requestRef.current;
    if (playing) {
      pronunciation.stop();
      activeRef.current = false;
      setPlaying(false);
      setMessage("");
      return;
    }
    beforePlay?.();
    activeRef.current = true;
    setPlaying(true);
    try {
      await pronunciation.play(text, {
        recording,
        onSource: (source) => setMessage(source === "recording" ? "已有录音" : source === "youdao" ? "有道语音" : "设备语音"),
      });
      if (request === requestRef.current) setMessage("");
    } catch (error) {
      if (request === requestRef.current) setMessage(error instanceof Error ? error.message : "无法播放，请重试");
    } finally {
      if (request === requestRef.current) {
        activeRef.current = false;
        setPlaying(false);
      }
    }
  };
  return (
    <span className="speech-control">
      <button type="button" className={`speech-button${playing ? " is-playing" : ""}`}
        aria-label={`${playing ? "停止" : "播放"}：${text}`} aria-pressed={playing}
        title={`${recording ? "已有录音优先" : "有道朗读"}：${text}${message ? ` · ${message}` : ""}`}
        onClick={() => void play()}>
        {playing ? <Square size={13} /> : <Volume2 size={15} />}
      </button>
      {message && <span className={playing ? "speech-sr-only" : "speech-error"} role="status">{message}</span>}
    </span>
  );
}

/**
 * Keeps display text intact and places one control after each English line.
 * Lines containing Chinese, such as translations, get no control.
 * @param props Display text and an optional lookup for pre-generated recordings.
 * @returns Original text with pronunciation controls.
 */
export function SpokenText({ text, recording }: { text: string; recording?: (english: string) => string | undefined }) {
  const lines = text.split("\n");
  if (lines.length === 1) {
    const speech = SpokenEnglish.phrase(text);
    return <>{text}{speech && <SpeechButton text={speech} recording={recording?.(text.trim())} />}</>;
  }
  return <>{lines.map((line, index) => {
    const speech = SpokenEnglish.line(line);
    return (
      <Fragment key={index}>
        {line}
        {speech && <SpeechButton text={speech} recording={recording?.(line.trim())} />}
        {index < lines.length - 1 && "\n"}
      </Fragment>
    );
  })}</>;
}