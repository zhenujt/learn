import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "../../../shared/auth/auth-client";
import { PracticeProgressStore, type ReviewRecord } from "./practice-review";

/** Raised when the cloud progress table has not been created yet. */
export class PracticeTableMissingError extends Error {
  public constructor() {
    super("云端进度表尚未创建，进度暂存本机");
    this.name = "PracticeTableMissingError";
  }
}

/** Synchronizes sentence-practice progress through the shared Supabase session. */
export class PracticeSyncClient {
  private readonly client: SupabaseClient | undefined = supabase ?? undefined;
  private static readonly table = "docs_sentence_practice";

  /** @returns Whether Supabase browser credentials are configured. */
  public get configured(): boolean {
    return Boolean(this.client);
  }

  /**
   * @param userId Account that initiated the sync.
   * @returns Its cloud progress records.
   */
  public async pull(userId: string): Promise<ReviewRecord[]> {
    if (!this.client) throw new Error("尚未配置云端同步");
    const { data, error } = await this.client
      .from(PracticeSyncClient.table)
      .select("sentence_id, level, due_at, reps, lapses, last_reviewed_at, updated_at")
      .eq("user_id", userId);
    if (error) throw this.translate(error);
    return (data ?? [])
      .map((row) => ({
        sentenceId: row.sentence_id,
        level: row.level,
        dueAt: row.due_at,
        reps: row.reps,
        lapses: row.lapses,
        lastReviewedAt: row.last_reviewed_at,
        updatedAt: row.updated_at,
      }))
      .filter(PracticeProgressStore.isRecord);
  }

  /**
   * Uploads progress; the database keeps the newest version of each row.
   * @param userId Owner of the local records.
   * @param records Local progress records.
   */
  public async push(userId: string, records: ReviewRecord[]): Promise<void> {
    if (!this.client) throw new Error("尚未配置云端同步");
    if (!records.length) return;
    const { error } = await this.client.from(PracticeSyncClient.table).upsert(
      records.map((record) => ({
        user_id: userId,
        sentence_id: record.sentenceId,
        level: record.level,
        due_at: record.dueAt,
        reps: record.reps,
        lapses: record.lapses,
        last_reviewed_at: record.lastReviewedAt,
        updated_at: record.updatedAt,
      })),
      { onConflict: "user_id,sentence_id" },
    );
    if (error) throw this.translate(error);
  }

  private translate(error: { code?: string; message: string }): Error {
    if (error.code === "42P01" || error.code === "PGRST205") return new PracticeTableMissingError();
    return new Error(error.message);
  }
}
