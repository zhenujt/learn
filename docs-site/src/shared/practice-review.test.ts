import { beforeEach, describe, expect, it } from "vitest";
import { AnswerChecker, PracticeProgressStore, ReviewScheduler, type ReviewRecord } from "./practice-review";
import { practiceSentences, practiceTopics } from "./practice-sentences";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  public get length(): number { return this.values.size; }
  public clear(): void { this.values.clear(); }
  public getItem(key: string): string | null { return this.values.get(key) ?? null; }
  public key(index: number): string | null { return [...this.values.keys()][index] ?? null; }
  public removeItem(key: string): void { this.values.delete(key); }
  public setItem(key: string, value: string): void { this.values.set(key, value); }
}

const now = new Date("2026-12-21T00:00:00.000Z");
const day = 24 * 60 * 60 * 1000;

describe("ReviewScheduler", () => {
  it("lengthens the interval on recall and restarts the curve on a lapse", () => {
    const first = ReviewScheduler.review("a", "good", undefined, now);
    expect(Date.parse(first.dueAt) - now.getTime()).toBe(day);

    const second = ReviewScheduler.review("a", "good", first, now);
    expect(second.level).toBe(2);
    expect(Date.parse(second.dueAt) - now.getTime()).toBe(2 * day);

    const lapse = ReviewScheduler.review("a", "again", second, now);
    expect(lapse).toMatchObject({ level: 0, reps: 3, lapses: 1 });
    expect(Date.parse(lapse.dueAt) - now.getTime()).toBe(10 * 60 * 1000);
  });

  it("keeps the level on hard and caps easy at the longest interval", () => {
    expect(ReviewScheduler.nextLevel("hard", 3)).toBe(3);
    expect(ReviewScheduler.nextLevel("easy", 6)).toBe(ReviewScheduler.intervals.length - 1);
    expect(ReviewScheduler.nextLevel("hard")).toBe(0);
  });

  it("queues overdue sentences before a limited number of new ones", () => {
    const record = (sentenceId: string, dueAt: string, level = 1): ReviewRecord => ({
      sentenceId, level, dueAt, reps: 1, lapses: 0, lastReviewedAt: dueAt, updatedAt: dueAt,
    });
    const records = [
      record("late", "2026-12-20T00:00:00.000Z"),
      record("later", "2026-12-19T00:00:00.000Z"),
      record("future", "2026-12-30T00:00:00.000Z"),
    ];
    expect(ReviewScheduler.queue(["n1", "late", "future", "n2", "later", "n3"], records, 2, now))
      .toEqual(["later", "late", "n1", "n2"]);
    expect(ReviewScheduler.status(record("m", "2027-01-30T00:00:00.000Z", 6), now)).toBe("mastered");
  });

  it("suggests a rating from how the answer was produced", () => {
    expect(ReviewScheduler.suggest({ correct: true, attempts: 1, hintsUsed: 0, revealed: false })).toBe("good");
    expect(ReviewScheduler.suggest({ correct: true, attempts: 2, hintsUsed: 0, revealed: false })).toBe("hard");
    expect(ReviewScheduler.suggest({ correct: false, attempts: 1, hintsUsed: 0, revealed: true })).toBe("again");
  });
});

describe("AnswerChecker", () => {
  it("ignores case, punctuation, curly apostrophes and contractions", () => {
    expect(AnswerChecker.compare("I'll check with the team and get back to you.", "i will check with the team and get back to you").correct).toBe(true);
    expect(AnswerChecker.compare("Let's go with the simpler approach.", "Let’s go with the simpler approach").correct).toBe(true);
    expect(AnswerChecker.compare("I don't think so.", "I do not think so!").correct).toBe(true);
  });

  it("marks wrong, extra and missing words", () => {
    const result = AnswerChecker.compare("We need to confirm the acceptance criteria.", "We need confirm a acceptance criteria");
    expect(result.correct).toBe(false);
    expect(result.typed.filter((word) => word.status === "wrong").map((word) => word.text)).toEqual(["a"]);
    expect(result.expected.filter((word) => word.status === "missing").map((word) => word.text)).toEqual(["to", "the"]);
  });

  it("rejects extra words even when every expected word is present", () => {
    expect(AnswerChecker.compare("Let me share my screen.", "Let me share my screen now").correct).toBe(false);
  });
});

describe("PracticeProgressStore", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: new MemoryStorage() });
  });

  it("moves anonymous progress into the account and keeps the newest record", () => {
    const store = new PracticeProgressStore();
    const older = ReviewScheduler.review("a", "good", undefined, new Date("2026-12-01T00:00:00.000Z"));
    const newer = ReviewScheduler.review("a", "again", older, new Date("2026-12-02T00:00:00.000Z"));
    store.save(newer);
    const records = store.setScope("8194d00b-bc71-4d94-88de-da0125eb3477");
    expect(records).toEqual([newer]);
    expect(store.mergeCloud([older])).toEqual([newer]);
    expect(localStorage.getItem("docs-practice-progress-v1:anonymous")).toBeNull();
    expect(store.setScope("8194d00b-bc71-4d94-88de-da0125eb3478")).toEqual([]);
    expect(store.setScope("8194d00b-bc71-4d94-88de-da0125eb3477")).toEqual([newer]);
  });
});

describe("practiceSentences", () => {
  it("has unique IDs and chunks that rebuild each sentence", () => {
    expect(new Set(practiceSentences.map((sentence) => sentence.id)).size).toBe(practiceSentences.length);
    expect(new Set(practiceSentences.map((sentence) => sentence.en.toLowerCase())).size).toBe(practiceSentences.length);
    for (const sentence of practiceSentences) {
      expect(sentence.chunks.map((chunk) => chunk.text).join(" "), sentence.id).toBe(sentence.en);
      expect(practiceTopics, sentence.id).toContain(sentence.topic);
      expect(sentence.words.length, sentence.id).toBeGreaterThan(0);
      expect(sentence.examples.length, sentence.id).toBeGreaterThan(0);
    }
  });
});
