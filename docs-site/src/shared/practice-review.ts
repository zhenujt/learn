/** Learner's self-rating after revealing the answer. */
export type ReviewRating = "again" | "hard" | "good" | "easy";

/** Display state of one sentence in the practice list. */
export type ReviewStatus = "new" | "due" | "learning" | "mastered";

/** Spaced-repetition progress of one practice sentence. */
export interface ReviewRecord {
  sentenceId: string;
  /** Index into {@link ReviewScheduler.intervals}; higher means longer memory. */
  level: number;
  dueAt: string;
  reps: number;
  lapses: number;
  lastReviewedAt: string;
  updatedAt: string;
}

/** How the learner produced the answer, used to suggest a rating. */
export interface AttemptSummary {
  correct: boolean;
  attempts: number;
  hintsUsed: number;
  revealed: boolean;
}

const minute = 60 * 1000;
const day = 24 * 60 * minute;

/**
 * Schedules reviews on an Ebbinghaus-style forgetting curve: each successful recall
 * moves the next review to a longer interval, and a lapse restarts the curve.
 */
export class ReviewScheduler {
  /** Review intervals in milliseconds: 10 minutes, then 1, 2, 4, 7, 15, 30 and 60 days. */
  public static readonly intervals = [10 * minute, day, 2 * day, 4 * day, 7 * day, 15 * day, 30 * day, 60 * day];

  /** Level from which a sentence counts as mastered (a 30-day interval). */
  public static readonly masteredLevel = 6;

  /**
   * Applies a rating and returns the next record.
   * @param sentenceId Sentence being reviewed.
   * @param rating Learner's self-rating.
   * @param previous Current progress, or undefined for a new sentence.
   * @param now Review time.
   * @returns Updated progress with the next due time.
   */
  public static review(sentenceId: string, rating: ReviewRating, previous: ReviewRecord | undefined, now = new Date()): ReviewRecord {
    const level = this.nextLevel(rating, previous?.level);
    const timestamp = now.toISOString();
    return {
      sentenceId,
      level,
      dueAt: new Date(now.getTime() + this.intervals[level]).toISOString(),
      reps: (previous?.reps ?? 0) + 1,
      lapses: (previous?.lapses ?? 0) + (rating === "again" && previous ? 1 : 0),
      lastReviewedAt: timestamp,
      updatedAt: timestamp,
    };
  }

  /**
   * @param rating Learner's self-rating.
   * @param level Current level, or undefined for a new sentence.
   * @returns The level after applying the rating.
   */
  public static nextLevel(rating: ReviewRating, level?: number): number {
    const last = this.intervals.length - 1;
    if (rating === "again") return 0;
    if (level === undefined) return rating === "hard" ? 0 : rating === "good" ? 1 : 2;
    if (rating === "hard") return Math.min(level, last);
    return Math.min(level + (rating === "good" ? 1 : 2), last);
  }

  /**
   * @param record Current progress, or undefined for a new sentence.
   * @param now Comparison time.
   * @returns The list status of the sentence.
   */
  public static status(record: ReviewRecord | undefined, now = new Date()): ReviewStatus {
    if (!record) return "new";
    if (Date.parse(record.dueAt) <= now.getTime()) return "due";
    return record.level >= this.masteredLevel ? "mastered" : "learning";
  }

  /**
   * Builds a session: overdue sentences first (oldest due first), then unseen sentences.
   * @param sentenceIds Sentence IDs in curriculum order.
   * @param records Current progress records.
   * @param newLimit Maximum number of unseen sentences to add.
   * @param now Comparison time.
   * @returns Sentence IDs to practise in order.
   */
  public static queue(sentenceIds: string[], records: ReviewRecord[], newLimit: number, now = new Date()): string[] {
    const progress = new Map(records.map((record) => [record.sentenceId, record]));
    const due = sentenceIds
      .filter((id) => this.status(progress.get(id), now) === "due")
      .sort((left, right) => Date.parse(progress.get(left)!.dueAt) - Date.parse(progress.get(right)!.dueAt));
    const unseen = sentenceIds.filter((id) => !progress.has(id)).slice(0, Math.max(0, newLimit));
    return [...due, ...unseen];
  }

  /**
   * Suggests a rating from how the answer was produced; the learner can override it.
   * @param attempt Summary of the attempt.
   * @returns The suggested rating.
   */
  public static suggest(attempt: AttemptSummary): ReviewRating {
    if (attempt.revealed || !attempt.correct) return "again";
    if (attempt.attempts > 1 || attempt.hintsUsed > 0) return "hard";
    return "good";
  }

  /**
   * @param milliseconds Interval length.
   * @returns A short Chinese label such as "10 分钟" or "4 天".
   */
  public static formatInterval(milliseconds: number): string {
    if (milliseconds < 60 * minute) return `${Math.max(1, Math.round(milliseconds / minute))} 分钟`;
    if (milliseconds < day) return `${Math.round(milliseconds / (60 * minute))} 小时`;
    return `${Math.round(milliseconds / day)} 天`;
  }

  /**
   * @param dueAt Due time.
   * @param now Comparison time.
   * @returns A relative Chinese label such as "现在", "3 小时后" or "5 天后".
   */
  public static formatDue(dueAt: string, now = new Date()): string {
    const remaining = Date.parse(dueAt) - now.getTime();
    if (remaining <= 0) return "现在";
    return `${this.formatInterval(remaining)}后`;
  }
}

/** Comparison status of one word. */
export type WordStatus = "correct" | "wrong" | "missing";

/** Result of comparing typed English with the expected sentence. */
export interface AnswerComparison {
  correct: boolean;
  /** Expected words with whether the learner produced them. */
  expected: { text: string; status: WordStatus }[];
  /** Typed words with whether they match the expected sentence. */
  typed: { text: string; status: WordStatus }[];
  /** Share of expected tokens matched, from 0 to 1. */
  accuracy: number;
}

/** Compares typed English with the expected sentence, ignoring case, punctuation and contractions. */
export class AnswerChecker {
  private static readonly contractions = new Map([
    ["can't", "can not"],
    ["cannot", "can not"],
    ["won't", "will not"],
    ["shan't", "shall not"],
    ["let's", "let us"],
  ]);

  /**
   * Converts one written word into comparison tokens.
   * @param word Written word, possibly with punctuation or a contraction.
   * @returns Lower-case tokens, for example ["i", "will"] for "I'll".
   */
  public static tokens(word: string): string[] {
    const cleaned = word
      .toLowerCase()
      .replace(/[‘’`´]/g, "'")
      .replace(/[^a-z0-9'-]/g, "")
      .replace(/^[-']+|[-']+$/g, "");
    if (!cleaned) return [];
    const known = this.contractions.get(cleaned);
    if (known) return known.split(" ");
    const expanded = cleaned
      .replace(/n't$/, " not")
      .replace(/'ll$/, " will")
      .replace(/'re$/, " are")
      .replace(/'ve$/, " have")
      .replace(/'m$/, " am")
      .replace(/^(it|that|there|what|here|he|she|who)'s$/, "$1 is")
      .replace(/'d$/, " would");
    return expanded.split(" ").filter(Boolean);
  }

  /**
   * @param expected Correct English sentence.
   * @param typed Learner's answer.
   * @returns Word-level comparison of both sentences.
   */
  public static compare(expected: string, typed: string): AnswerComparison {
    const expectedWords = this.words(expected);
    const typedWords = this.words(typed);
    const expectedTokens = this.flatten(expectedWords);
    const typedTokens = this.flatten(typedWords);
    const [expectedMatched, typedMatched] = this.match(
      expectedTokens.map((token) => token.value),
      typedTokens.map((token) => token.value),
    );
    const status = (words: string[], tokens: { owner: number }[], matched: boolean[], miss: WordStatus) =>
      words.map((text, index) => {
        const owned = tokens.map((token, tokenIndex) => ({ token, tokenIndex })).filter(({ token }) => token.owner === index);
        const ok = owned.length > 0 && owned.every(({ tokenIndex }) => matched[tokenIndex]);
        return { text, status: ok ? ("correct" as const) : miss };
      });
    const matchedCount = expectedMatched.filter(Boolean).length;
    return {
      correct: expectedTokens.length > 0 && matchedCount === expectedTokens.length && typedTokens.length === expectedTokens.length,
      expected: status(expectedWords, expectedTokens, expectedMatched, "missing"),
      typed: status(typedWords, typedTokens, typedMatched, "wrong"),
      accuracy: expectedTokens.length ? matchedCount / expectedTokens.length : 0,
    };
  }

  /**
   * @param text Sentence text.
   * @returns First letters of each word with the rest hidden, for example "W_ n___ t_".
   */
  public static initials(text: string): string {
    return text.replace(/[A-Za-z]+/g, (word) => `${word[0]}${"_".repeat(word.length - 1)}`);
  }

  private static words(text: string): string[] {
    return text.split(/\s+/).filter((word) => this.tokens(word).length > 0);
  }

  private static flatten(words: string[]): { value: string; owner: number }[] {
    return words.flatMap((word, owner) => this.tokens(word).map((value) => ({ value, owner })));
  }

  /** Longest-common-subsequence alignment marking which tokens on each side match. */
  private static match(left: string[], right: string[]): [boolean[], boolean[]] {
    const table = Array.from({ length: left.length + 1 }, () => new Array<number>(right.length + 1).fill(0));
    for (let i = left.length - 1; i >= 0; i -= 1) {
      for (let j = right.length - 1; j >= 0; j -= 1) {
        table[i][j] = left[i] === right[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
      }
    }
    const leftMatched = new Array<boolean>(left.length).fill(false);
    const rightMatched = new Array<boolean>(right.length).fill(false);
    let i = 0;
    let j = 0;
    while (i < left.length && j < right.length) {
      if (left[i] === right[j]) {
        leftMatched[i] = true;
        rightMatched[j] = true;
        i += 1;
        j += 1;
      } else if (table[i + 1][j] >= table[i][j + 1]) i += 1;
      else j += 1;
    }
    return [leftMatched, rightMatched];
  }
}

const progressKeyPrefix = "docs-practice-progress-v1";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Stores review progress locally per account and merges cloud records by update time. */
export class PracticeProgressStore {
  private scope = "anonymous";

  /** @returns The local-storage key for the active account scope. */
  public get storageKey(): string {
    return `${progressKeyPrefix}:${this.scope}`;
  }

  /**
   * Selects the account scope and moves anonymous progress into it after sign-in.
   * @param userId Authenticated user ID, or undefined for anonymous storage.
   * @returns Progress stored in the selected scope.
   */
  public setScope(userId?: string): ReviewRecord[] {
    if (userId && !uuidPattern.test(userId)) throw new Error("The practice account ID is invalid.");
    const anonymous = userId ? this.readScope("anonymous") : [];
    this.scope = userId ? `user:${userId}` : "anonymous";
    if (userId && anonymous.length > 0) {
      const records = this.write(PracticeProgressStore.merge(anonymous, this.readAll()));
      localStorage.removeItem(`${progressKeyPrefix}:anonymous`);
      return records;
    }
    return this.readAll();
  }

  /** @returns All valid progress records in the active scope. */
  public readAll(): ReviewRecord[] {
    return this.readScope(this.scope);
  }

  /**
   * Adds or replaces the progress of one sentence.
   * @param record Updated progress.
   * @returns All records after the change.
   */
  public save(record: ReviewRecord): ReviewRecord[] {
    return this.write([...this.readAll().filter((item) => item.sentenceId !== record.sentenceId), record]);
  }

  /**
   * Merges cloud records into local storage, keeping the newest version of each sentence.
   * @param cloud Records downloaded from the cloud.
   * @returns Merged records.
   */
  public mergeCloud(cloud: ReviewRecord[]): ReviewRecord[] {
    return this.write(PracticeProgressStore.merge(cloud, this.readAll()));
  }

  /**
   * @param sources Record lists to merge.
   * @returns One record per sentence, keeping the most recently updated one.
   */
  public static merge(...sources: ReviewRecord[][]): ReviewRecord[] {
    const merged = new Map<string, ReviewRecord>();
    for (const records of sources) {
      for (const record of records) {
        const current = merged.get(record.sentenceId);
        if (!current || Date.parse(record.updatedAt) > Date.parse(current.updatedAt)) merged.set(record.sentenceId, record);
      }
    }
    return [...merged.values()];
  }

  /**
   * @param value Untrusted stored value.
   * @returns Whether the value is a complete progress record.
   */
  public static isRecord(value: unknown): value is ReviewRecord {
    if (!value || typeof value !== "object") return false;
    const record = value as Partial<ReviewRecord>;
    return Boolean(
      typeof record.sentenceId === "string" && record.sentenceId &&
      typeof record.level === "number" && Number.isInteger(record.level) && record.level >= 0 && record.level < ReviewScheduler.intervals.length &&
      typeof record.reps === "number" && Number.isInteger(record.reps) && record.reps >= 0 &&
      typeof record.lapses === "number" && Number.isInteger(record.lapses) && record.lapses >= 0 &&
      [record.dueAt, record.lastReviewedAt, record.updatedAt].every(
        (time) => typeof time === "string" && Number.isFinite(Date.parse(time)),
      ),
    );
  }

  private readScope(scope: string): ReviewRecord[] {
    try {
      const value = JSON.parse(localStorage.getItem(`${progressKeyPrefix}:${scope}`) ?? "[]") as unknown;
      if (Array.isArray(value) && value.every(PracticeProgressStore.isRecord)) return value;
      throw new Error("练习记录格式不正确");
    } catch (error) {
      console.error("无法读取本机练习记录", error);
      throw new Error("无法读取本机练习记录，已停止保存以免覆盖原进度。", { cause: error });
    }
  }

  private write(records: ReviewRecord[]): ReviewRecord[] {
    localStorage.setItem(this.storageKey, JSON.stringify(records));
    return records;
  }
}
