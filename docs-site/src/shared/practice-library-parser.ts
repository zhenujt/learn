import type { PracticeLibraryEntry } from "./practice-library.ts";
import type { GrammarRole, PracticeSentence, SentenceChunk } from "./practice-sentences.ts";

/** Expands compact library entries into full practice sentences. */
export class PracticeLibraryParser {
  /** Chunk codes: a grammatical role plus the label shown when it is more specific than the role name. */
  private static readonly codes: Record<string, { role: GrammarRole; label?: string }> = {
    S: { role: "subject" },
    Sb: { role: "subject", label: "主语 + 系动词" },
    Sa: { role: "subject", label: "主语 + 助动词" },
    Sw: { role: "subject", label: "主语 + will" },
    V: { role: "predicate" },
    Vb: { role: "predicate", label: "系动词" },
    Va: { role: "predicate", label: "助动词" },
    Vm: { role: "predicate", label: "情态动词" },
    Vp: { role: "predicate", label: "谓语（被动）" },
    Vt: { role: "predicate", label: "there be（存在）" },
    O: { role: "object" },
    Oi: { role: "object", label: "间接宾语" },
    Od: { role: "object", label: "直接宾语" },
    Oc: { role: "object", label: "宾语从句" },
    On: { role: "object", label: "宾语（不定式）" },
    Og: { role: "object", label: "宾语（动名词短语）" },
    T: { role: "attributive" },
    Tc: { role: "attributive", label: "定语从句" },
    Tp: { role: "attributive", label: "后置定语" },
    A: { role: "adverbial" },
    At: { role: "adverbial", label: "时间状语" },
    Al: { role: "adverbial", label: "地点状语" },
    Aw: { role: "adverbial", label: "时间状语从句" },
    Ai: { role: "adverbial", label: "条件状语从句" },
    Ab: { role: "adverbial", label: "原因状语从句" },
    Au: { role: "adverbial", label: "目的状语从句" },
    Ag: { role: "adverbial", label: "让步状语从句" },
    Co: { role: "complement", label: "宾语补足语" },
    P: { role: "predicative" },
    Pi: { role: "predicative", label: "表语（不定式）" },
    Pc: { role: "predicative", label: "表语从句" },
    L: { role: "connector" },
    I: { role: "connector", label: "独立成分" },
  };

  /**
   * @param topic Topic shared by the entry's group.
   * @param entry Compact library entry.
   * @returns The full practice sentence.
   * @throws Error when a field is missing or a chunk code is unknown.
   */
  public static parse(topic: string, entry: PracticeLibraryEntry): PracticeSentence {
    const [id, zh, pattern, chunkText, grammar, words, examples] = entry;
    const chunks = this.fields(id, chunkText, 3).map(([code, text, meaning, label]) => this.chunk(id, code, text, meaning, label));
    return {
      id,
      zh,
      en: chunks.map((chunk) => chunk.text).join(" "),
      scene: topic,
      topic,
      pattern,
      chunks,
      grammar: grammar.split(" | "),
      words: this.fields(id, words, 3).map(([word, pos, meaning]) => ({ word, pos, zh: meaning })),
      examples: this.fields(id, examples, 2).map(([en, meaning]) => ({ en, zh: meaning })),
    };
  }

  private static chunk(id: string, code: string, text: string, zh: string, label?: string): SentenceChunk {
    const known = this.codes[code];
    if (!known) throw new Error(`Unknown chunk code "${code}" in practice sentence "${id}".`);
    const shown = label ?? known.label;
    return { text, role: known.role, zh, ...(shown ? { label: shown } : {}) };
  }

  private static fields(id: string, text: string, minimum: number): string[][] {
    return text.split(" | ").map((item) => {
      const parts = item.split(":");
      if (parts.length < minimum || parts.some((part) => !part.trim())) {
        throw new Error(`Incomplete item "${item}" in practice sentence "${id}".`);
      }
      return parts;
    });
  }
}
