// Consistency check of the SQL counters with the TypeScript queue, on the e2e test
// account (pnpm test-user). The badge, the new-word pace, the daily goal and the push
// reminder all read `due_words` from SQL; the session shows what the TS queue builds.
// If they disagree, the learner sees "N to review" and an empty practice, new words
// stop and the goal cannot be met (audit К1).
//
// Usage: pnpm queue-check
// Wipes the test account's words, seeds scenarios, checks, restores the profile.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";
import { randomUUID } from "node:crypto";
import { getPracticeSession, getPracticeSummary, gradeCard, undoReview } from "../src/lib/memora/data/practice";
import { getProductionState } from "../src/lib/memora/data/production";
import { productionAvailability } from "../src/lib/memora/ai/production-service";
import { productionLeft } from "../src/lib/memora/production";
import { newWordAllowance } from "../src/lib/memora/pace";
import { buildPracticeQueue, isNewWordCard } from "../src/lib/memora/queue";
import { reminderWordCount } from "../src/lib/memora/reminders";
import type { CardKind, FsrsState } from "../src/lib/memora/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.MEMORA_SMOKE_EMAIL;
const password = process.env.MEMORA_SMOKE_PASSWORD;
if (!url || !anonKey || !serviceKey || !email || !password) {
  console.error("Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, MEMORA_SMOKE_EMAIL/PASSWORD (pnpm test-user).");
  process.exit(2);
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const db = createClient<Database>(url, anonKey, options);
const admin = createClient<Database>(url, serviceKey, options);

const { data: signIn, error: signInError } = await db.auth.signInWithPassword({ email, password });
if (signInError || !signIn.user) throw signInError ?? new Error("sign-in failed");
const userId = signIn.user.id;

const { data: savedProfile, error: profileError } = await db
  .from("profiles")
  .select("timezone,daily_minutes,speaking_enabled,reminders_enabled")
  .eq("id", userId)
  .single();
if (profileError) throw profileError;

const DAY = 86_400_000;
const at = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();

type CardSeed = { kind: CardKind; state: FsrsState; dueIn: number; reps: number; reviewedAgo?: number };
const review = (kind: CardKind, dueIn: number, reviewedAgo = 10 * DAY): CardSeed => ({
  kind,
  state: "Review",
  dueIn,
  reps: 3,
  reviewedAgo,
});
const fresh = (kind: CardKind, dueIn = -DAY): CardSeed => ({ kind, state: "New", dueIn, reps: 0 });

async function seed(groups: Array<{ count: number; prefix: string; cards: CardSeed[] }>) {
  const { error: wipeError } = await db.from("user_words").delete().eq("user_id", userId);
  if (wipeError) throw wipeError;
  for (const group of groups) {
    const { data: words, error } = await db
      .from("user_words")
      .insert(Array.from({ length: group.count }, (_, index) => ({ lemma: `${group.prefix}${index}`, content: {} })))
      .select("id");
    if (error) throw error;
    const cards = words.flatMap((word) =>
      group.cards.map((card) => ({
        user_word_id: word.id,
        kind: card.kind,
        state: card.state,
        due: at(card.dueIn),
        reps: card.reps,
        stability: card.reps > 0 ? 30 : 0,
        difficulty: card.reps > 0 ? 5 : 0,
        scheduled_days: card.reps > 0 ? 30 : 0,
        last_review: card.reviewedAgo ? at(-card.reviewedAgo) : null,
      })),
    );
    const { error: cardsError } = await db.from("cards").insert(cards);
    if (cardsError) throw cardsError;
  }
}

let subscriptionId: string | null = null;
async function reminderCount() {
  const production = await productionAvailability();
  const { data, error } = await admin.rpc("get_reminder_candidates", {
    p_now: new Date().toISOString(),
    p_sentence_available: production.sentence,
    p_speaking_available: production.speaking,
  });
  if (error) throw error;
  const row = data.find((candidate) => candidate.user_id === userId);
  if (!row) throw new Error("test user is not a reminder candidate");
  return reminderWordCount({ dueWords: row.due_words, newReady: row.new_ready, dailyMinutes: row.daily_minutes });
}

const failures: string[] = [];
function expect(label: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}: ${String(actual)}${ok ? "" : ` (expected ${String(expected)})`}`);
  if (!ok) failures.push(label);
}

async function check(name: string) {
  const { data: profileRow, error } = await db
    .from("profiles")
    .select("timezone,daily_minutes,speaking_enabled")
    .eq("id", userId)
    .single();
  if (error) throw error;
  const profile = {
    id: userId,
    timezone: profileRow.timezone,
    dailyMinutes: profileRow.daily_minutes,
    speakingEnabled: profileRow.speaking_enabled,
  };
  const summary = await getPracticeSummary(db, profile);
  const { cards } = await getPracticeSession(db, profile);
  const queue = buildPracticeQueue(cards, new Date(), { dayStart: new Date(summary.dayStart) });
  const reviews = queue.filter((card) => !isNewWordCard(card)).length;
  const allowance = productionLeft(await getProductionState(db, profile));
  console.log(`\n${name} (production left today: sentence ${allowance.sentence}, speaking ${allowance.speaking})`);
  expect("SQL due_words = reviews the TS queue serves", summary.dueWords, reviews);
  expect("push reminder count = what the practice shows", await reminderCount(), queue.length);
  return { summary, queue, allowance };
}

try {
  // Reminder candidates need the switch on and a device; the fake endpoint never receives anything.
  const { data: subscription, error: subscriptionError } = await admin
    .from("push_subscriptions")
    .insert({ user_id: userId, endpoint: `https://example.invalid/memora-qc-${Date.now()}`, p256dh: "qc", auth: "qc" })
    .select("id")
    .single();
  if (subscriptionError) throw subscriptionError;
  subscriptionId = subscription.id;
  const { error: switchError } = await db
    .from("profiles")
    .update({ speaking_enabled: false, reminders_enabled: true, daily_minutes: 15 })
    .eq("id", userId);
  if (switchError) throw switchError;

  // A: speaking off, 100 mature words whose only due card is "Скажи вголос".
  const mature = [review("recognition", 20 * DAY), review("recall", 20 * DAY), review("sentence", 20 * DAY)];
  await seed([
    { count: 100, prefix: "qc-mature-", cards: [...mature, fresh("speaking")] },
    { count: 3, prefix: "qc-new-", cards: [fresh("recognition")] },
  ]);
  const a = await check("A. speaking off + 100 mature words");
  expect("A: new words still come (pace > 0)", newWordAllowance(a.summary) > 0, true);
  expect("A: nothing to review", a.summary.dueWords, 0);

  // B: the same without new words: the goal "queue is empty" is reachable, no push.
  await seed([{ count: 100, prefix: "qc-mature-", cards: [...mature, fresh("speaking")] }]);
  const b = await check("B. speaking off, no new words");
  const newToday = Math.min(b.summary.newReady, newWordAllowance(b.summary));
  expect("B: daily goal 'queue empty' reachable", b.summary.dueWords === 0 && newToday === 0, true);
  expect("B: no push", await reminderCount(), 0);

  // C: mixed — overdue own sentences beyond the quota, ordinary reviews, new words.
  await seed([
    { count: 30, prefix: "qc-mature-", cards: [...mature, fresh("speaking")] },
    {
      count: 8,
      prefix: "qc-sentence-",
      cards: [review("recognition", 20 * DAY), review("recall", 20 * DAY), review("sentence", -DAY, 8 * DAY)],
    },
    { count: 5, prefix: "qc-recall-", cards: [review("recognition", 20 * DAY), review("recall", -3_600_000, 5 * DAY)] },
    { count: 3, prefix: "qc-new-", cards: [fresh("recognition")] },
  ]);
  const c = await check("C. mixed");
  expect("C: reviews = 5 recall + own sentences within the quota", c.summary.dueWords, 5 + Math.min(8, c.allowance.sentence));

  // D: speaking on — both kinds within their own quota.
  await db.from("profiles").update({ speaking_enabled: true }).eq("id", userId);
  await seed([
    {
      count: 9,
      prefix: "qc-speak-",
      cards: [...mature, { kind: "speaking", state: "Review", dueIn: -DAY, reps: 1, reviewedAgo: 6 * DAY }],
    },
    {
      count: 8,
      prefix: "qc-sentence-",
      cards: [review("recognition", 20 * DAY), review("recall", 20 * DAY), review("sentence", -DAY, 8 * DAY)],
    },
  ]);
  const d = await check("D. speaking on");
  expect(
    "D: reviews = speaking + own sentences within the quota",
    d.summary.dueWords,
    Math.min(9, d.allowance.speaking) + Math.min(8, d.allowance.sentence),
  );

  // E: a review is written once per client key (a retried request), undo restores it.
  const { data: recallCard } = await db.from("cards").select("id").eq("kind", "recognition").limit(1).single();
  if (!recallCard) throw new Error("no card to grade");
  const key = randomUUID();
  const input = { cardId: recallCard.id, rating: "good" as const, responseText: "", elapsedMs: 1000, clientKey: key };
  const first = await gradeCard(db, { speakingEnabled: true }, input);
  const retry = await gradeCard(db, { speakingEnabled: true }, input).catch((error: Error) => error);
  const logs = await db.from("review_logs").select("id", { count: "exact", head: true }).eq("card_id", recallCard.id);
  console.log("\nE. atomic review");
  expect("E: retry with the same key returns the same review", retry instanceof Error ? retry.message : retry.logId, first.logId);
  expect("E: one log row", logs.count, 1);
  const undone = await undoReview(db, first.logId);
  const after = await db.from("review_logs").select("id", { count: "exact", head: true }).eq("card_id", recallCard.id);
  expect("E: undo removes the review", after.count, 0);
  expect("E: undo restores the schedule", undone.schedule.reps, 3);
} finally {
  await db.from("user_words").delete().eq("user_id", userId);
  if (subscriptionId) await admin.from("push_subscriptions").delete().eq("id", subscriptionId);
  await db
    .from("profiles")
    .update({
      speaking_enabled: savedProfile.speaking_enabled,
      reminders_enabled: savedProfile.reminders_enabled,
      daily_minutes: savedProfile.daily_minutes,
    })
    .eq("id", userId);
}

if (failures.length > 0) {
  console.error(`\nQueue consistency FAILED: ${failures.join("; ")}`);
  process.exit(1);
}
console.log("\nQueue consistency OK.");
