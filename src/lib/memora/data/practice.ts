import { kindsToUnlock } from "../exercise-unlock";
import { MAX_NEW_WORDS, newWordAllowance } from "../pace";
import { limitProductionCards, moreProductionCount, productionLeft, type ProductionState } from "../production";
import { isNewWordCard } from "../queue";
import { readStoredSchedule, scheduleReview } from "../scheduler";
import type {
  CardStatus,
  PracticeCard,
  PracticeLoad,
  PracticeSummary,
  ReviewOutcome,
  ReviewRating,
  StoredSchedule,
} from "../types";
import { readWordContent } from "../word-content";
import { check, must, scheduleColumns, scheduleFromRow, type Db } from "./db";
import { getProductionState } from "./production";

export type PracticeProfile = { id: string; timezone: string; dailyMinutes: number; speakingEnabled: boolean };

/**
 * Practice counters. Writing/speaking cards count as due only within what is
 * left of today's quota, exactly what the session will serve (audit К1).
 */
export async function getPracticeSummary(
  db: Db,
  profile: PracticeProfile,
  /** An already running production-state request. */
  stateRequest?: Promise<ProductionState>,
): Promise<PracticeSummary> {
  const left = productionLeft(await (stateRequest ?? getProductionState(db, profile)));
  const rows = must(
    await db.rpc("get_practice_overview", {
      p_tz: profile.timezone,
      p_sentence_left: left.sentence,
      p_speaking_left: left.speaking,
    }),
  );
  const row = rows[0];
  return {
    dueWords: row?.due_words ?? 0,
    reviewsToday: row?.reviews_today ?? 0,
    newReady: row?.new_ready ?? 0,
    newToday: row?.new_today ?? 0,
    dailyMinutes: row?.daily_minutes ?? 15,
    nextDueAt: row?.next_due_at ?? null,
    activeCards: row?.active_cards ?? 0,
    dayStart: row?.day_start ?? new Date().toISOString(),
  };
}

/**
 * Cards for one practice session: reviews available today plus as many new
 * words as today's pace allows (+ `extraNew` the learner asked for), and
 * writing/speaking exercises within their daily quota (+ `extraProduction`
 * per kind once the learner keeps going after the queue is done).
 */
export async function getPracticeSession(
  db: Db,
  profile: PracticeProfile,
  options: {
    extraNew?: number;
    extraProduction?: number;
    /** An already running summary request (the /app layout loads one). */
    summary?: Promise<PracticeSummary>;
  } = {},
): Promise<PracticeLoad> {
  const { extraNew = 0, extraProduction = 0 } = options;
  const stateRequest = getProductionState(db, profile);
  const [summary, rows, state] = await Promise.all([
    options.summary ?? getPracticeSummary(db, profile, stateRequest),
    db.rpc("get_practice_cards", { p_tz: profile.timezone, p_new_words: MAX_NEW_WORDS + extraNew }).then(must),
    stateRequest,
  ]);
  const cards: PracticeCard[] = rows.map((row) => ({
    id: row.id,
    userWordId: row.user_word_id,
    kind: row.kind,
    lemma: row.lemma,
    content: readWordContent(row.content),
    schedule: scheduleFromRow(row),
    wordReviewedAt: row.word_reviewed_at ?? null,
  }));

  let newAllowance = newWordAllowance(summary, extraNew);
  const kept = limitProductionCards(cards, productionLeft(state, extraProduction)).filter((card) => {
    if (!isNewWordCard(card)) return true;
    if (newAllowance <= 0) return false;
    newAllowance -= 1;
    return true;
  });
  return { cards: kept, summary, moreProduction: moreProductionCount(cards, state, extraProduction) };
}

export async function setCardStatus(db: Db, cardId: string, status: CardStatus) {
  check(await db.from("cards").update({ status }).eq("id", cardId));
}

/**
 * Forgets all reviews: every word starts again from recognition (unlocked
 * exercises are removed), words stay.
 */
export async function resetProgress(db: Db, userId: string) {
  check(await db.from("review_logs").delete().eq("user_id", userId));
  check(await db.from("cards").delete().eq("user_id", userId).neq("kind", "recognition"));
  // Words the test took as known started with recall: they start over from recognition too.
  const known = must(await db.from("user_words").select("id").eq("user_id", userId).eq("assumed_known", true));
  if (known.length > 0) {
    check(
      await db
        .from("cards")
        .upsert(
          known.map((word) => ({ user_word_id: word.id, kind: "recognition" as const })),
          { onConflict: "user_word_id,kind", ignoreDuplicates: true },
        ),
    );
    check(await db.from("user_words").update({ assumed_known: false }).eq("user_id", userId).eq("assumed_known", true));
  }
  check(
    await db
      .from("cards")
      .update({
        state: "New",
        due: new Date().toISOString(),
        stability: 0,
        difficulty: 0,
        scheduled_days: 0,
        learning_steps: 0,
        reps: 0,
        lapses: 0,
        last_review: null,
      })
      .eq("user_id", userId),
  );
}

/**
 * Schedules one card with FSRS, records the review and unlocks the word's
 * next exercises when the card has earned them (cards are created lazily).
 * The writes are one transaction in `record_review`, idempotent per
 * `clientKey`: a retried request returns the stored review instead of a
 * second one.
 */
export async function gradeCard(
  db: Db,
  profile: { speakingEnabled: boolean },
  input: {
    cardId: string;
    rating: ReviewRating;
    responseText: string;
    elapsedMs: number;
    countedMs?: number;
    clientKey: string;
  },
): Promise<ReviewOutcome> {
  const card = must(
    await db
      .from("cards")
      .select(`id,user_word_id,kind,${scheduleColumns},user_words(lemma,content)`)
      .eq("id", input.cardId)
      .single(),
  );
  const before = scheduleFromRow(card);
  const reviewedAt = new Date();
  const { schedule } = scheduleReview(card.id, before, input.rating, reviewedAt);

  const word = card.user_words;
  const unlocked = word
    ? kindsToUnlock({
        kind: card.kind,
        rating: input.rating,
        after: schedule,
        lemma: word.lemma,
        content: readWordContent(word.content),
        speakingEnabled: profile.speakingEnabled,
      })
    : [];

  const { data, error } = await db.rpc("record_review", {
    p_card_id: card.id,
    p_client_key: input.clientKey,
    p_rating: input.rating,
    p_reviewed_at: reviewedAt.toISOString(),
    p_elapsed_ms: input.elapsedMs,
    p_counted_ms: input.countedMs ?? 0,
    p_response_text: input.responseText,
    p_before: before,
    p_after: schedule,
    p_unlock: unlocked,
  });
  if (error?.code === "MEM01") throw new Error("Цю картку вже оцінено — можливо, в іншій вкладці. Онови сторінку.");
  if (error) throw error;
  const row = data?.[0];
  if (!row) throw new Error("Оцінку не збережено. Спробуй ще раз.");
  return {
    cardId: card.id,
    schedule: readStoredSchedule(row.schedule) ?? schedule,
    logId: row.log_id,
    unlocked: row.replayed ? [] : unlocked,
  };
}

/**
 * Restores the schedule saved before a review, removes that review and the
 * exercises it unlocked (cards created by it and not practised since) — one
 * transaction in `undo_review`.
 */
export async function undoReview(
  db: Db,
  logId: string,
): Promise<{ cardId: string; schedule: StoredSchedule }> {
  const { data, error } = await db.rpc("undo_review", { p_log_id: logId });
  if (error?.code === "MEM02") throw new Error("Цю оцінку вже не можна скасувати.");
  if (error) throw error;
  const row = data?.[0];
  const schedule = row ? readStoredSchedule(row.schedule) : null;
  if (!row || !schedule) throw new Error("Цю оцінку вже не можна скасувати.");
  return { cardId: row.card_id, schedule };
}

/**
 * Opens "Скажи вголос" for every word whose own sentence already reached
 * Review — called when the learner switches speaking on (while it is off,
 * reviews do not create speaking cards).
 */
export async function unlockSpeakingCards(db: Db) {
  const ready = must(await db.from("cards").select("user_word_id").eq("kind", "sentence").eq("state", "Review"));
  if (ready.length === 0) return 0;
  check(
    await db
      .from("cards")
      .upsert(
        ready.map((card) => ({ user_word_id: card.user_word_id, kind: "speaking" as const })),
        { onConflict: "user_word_id,kind", ignoreDuplicates: true },
      ),
  );
  return ready.length;
}
