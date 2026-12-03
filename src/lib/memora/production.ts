import type { CardKind, PracticeCard, ReviewRating } from "./types";
import { phraseForms } from "./word-forms";

/**
 * Production exercises ("pushed output"): the learner writes or says their
 * own sentence with a word they already know, and AI gives short feedback.
 * They are the only exercises that cost money per review, so they are dosed:
 * only mature words get them (exercise-unlock.ts) and a daily quota caps them.
 */
export const productionKinds = ["sentence", "speaking"] as const satisfies readonly CardKind[];
export type ProductionKind = (typeof productionKinds)[number];

export function isProductionKind(kind: CardKind): kind is ProductionKind {
  return kind === "sentence" || kind === "speaking";
}

export const MAX_SENTENCE_LENGTH = 300;
/** Recording limit of "Скажи вголос" (a sentence takes 3–8 s). */
export const MAX_RECORDING_SECONDS = 15;
/** Upload limit for one recording (32 kbps Opus × 15 s ≈ 60 KB; server actions take 1 MB). */
export const MAX_AUDIO_BYTES = 900_000;

/**
 * Daily quota per exercise kind (rolling 24 h, the same window as the rate
 * limits in the database). It scales with the minutes the learner chose, so
 * production stays about a third of the practice time (≈ 50 s per sentence):
 * 5–10 min → 2, 15 min → 3, 20 min → 4, 30 min → 6, never more than 10.
 * A heuristic — calibrate on real review times.
 */
export function dailyProductionQuota(dailyMinutes: number) {
  return Math.min(10, Math.max(2, Math.round(dailyMinutes / 5)));
}

export type ProductionAllowance = Record<ProductionKind, number>;

/**
 * Hard ceiling per kind a day, also the per-user rate limit in the database
 * (ai/budget.ts). The quota is the core of the queue; beyond it production
 * comes only when the learner keeps going after reviews and new words are done.
 */
export const MAX_PRODUCTION_PER_DAY = 14;
/** Extra writing/speaking per kind each time the learner asks for more. */
export const EXTRA_PRODUCTION_STEP = 3;

/** What the learner may do today: quota, use in the last 24 h, which kinds can run at all. */
export type ProductionState = {
  quota: number;
  used: ProductionAllowance;
  enabled: Record<ProductionKind, boolean>;
};

export const noProductionState: ProductionState = {
  quota: 0,
  used: { sentence: 0, speaking: 0 },
  enabled: { sentence: false, speaking: false },
};

/**
 * Exercises of each kind still allowed: the daily quota (+ `extra` the learner
 * asked for beyond it, never past MAX_PRODUCTION_PER_DAY) minus what was used.
 * Counting the total for the day keeps a reload from granting the extra twice.
 */
export function productionLeft(state: ProductionState, extra = 0): ProductionAllowance {
  const left = (kind: ProductionKind) =>
    state.enabled[kind]
      ? Math.max(0, Math.min(state.quota + Math.max(0, extra), MAX_PRODUCTION_PER_DAY) - state.used[kind])
      : 0;
  return { sentence: left("sentence"), speaking: left("speaking") };
}

function byDue(a: PracticeCard, b: PracticeCard) {
  return Date.parse(a.schedule.due) - Date.parse(b.schedule.due) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/**
 * Keeps at most `allowance[kind]` production cards of each kind, the most
 * overdue first (due, then id — the order SQL `count_due_words` ranks them in,
 * so the badge counts exactly what the queue serves). The rest wait for
 * another day: the queue then shows the word's other exercises.
 */
export function limitProductionCards(cards: PracticeCard[], allowance: ProductionAllowance) {
  const kept = new Set<string>();
  for (const kind of productionKinds) {
    cards
      .filter((card) => card.kind === kind)
      .sort(byDue)
      .slice(0, Math.max(0, allowance[kind]))
      .forEach((card) => kept.add(card.id));
  }
  return cards.filter((card) => !isProductionKind(card.kind) || kept.has(card.id));
}

/**
 * How many writing/speaking cards one more extra step would add to the
 * session: held back by the quota, of words with nothing else to show today
 * (a word with another card is buried once that card is rated).
 */
export function moreProductionCount(
  cards: PracticeCard[],
  state: ProductionState,
  extra: number,
): ProductionAllowance {
  const current = limitProductionCards(cards, productionLeft(state, extra));
  const currentIds = new Set(current.map((card) => card.id));
  const busyWords = new Set(current.map((card) => card.userWordId));
  const more = { sentence: 0, speaking: 0 };
  for (const card of limitProductionCards(cards, productionLeft(state, extra + EXTRA_PRODUCTION_STEP))) {
    if (isProductionKind(card.kind) && !currentIds.has(card.id) && !busyWords.has(card.userWordId)) {
      more[card.kind] += 1;
    }
  }
  return more;
}

/** Feedback on one sentence, as returned by the AI (ai/feedback.ts). */
export type SentenceFeedback = {
  /** good — no real mistakes; minor — the word is used right, other mistakes; wrong — the word is missing or misused. */
  verdict: "good" | "minor" | "wrong";
  mistakes: Array<{ wrong: string; right: string; why: string }>;
  /** The learner's sentence the way a native speaker would say it. */
  natural: string;
  /** Short Ukrainian comment. */
  comment: string;
};

/**
 * FSRS rating from the feedback, like the auto-grade of typed answers:
 * word missing or misused → Again, other mistakes → Hard, fine → Good.
 * Easy is never given automatically (a free sentence has no speed signal,
 * and an unearned Easy pushes the card too far out).
 */
export function ratingFromFeedback(feedback: Pick<SentenceFeedback, "verdict" | "mistakes">): ReviewRating {
  if (feedback.verdict === "wrong") return "again";
  if (feedback.verdict === "minor" || feedback.mistakes.length > 0) return "hard";
  return "good";
}

function normalizeWords(text: string) {
  return ` ${text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

/**
 * Whether the transcript contains the target word in any form — the
 * transcription model only writes the word when it understood it, so this is
 * a rough proxy of pronunciation (an experiment, not a pronunciation score).
 */
export function heardWord(transcript: string, lemma: string, forms: string[] = []) {
  const text = normalizeWords(transcript);
  if (text.trim() === "") return false;
  const candidates = new Set([...phraseForms(lemma), ...forms.map((form) => form.toLowerCase())]);
  for (const candidate of candidates) {
    const clean = normalizeWords(candidate).trim();
    if (clean && text.includes(` ${clean} `)) return true;
  }
  return false;
}

/**
 * Ideas for the sentence, so the learner does not stare at an empty field.
 * Generic on purpose: they fit almost any word, and they are free (no AI call
 * to invent a situation per card).
 */
export const sentenceIdeas = [
  "про себе або свій день",
  "запитання до друга",
  "про роботу чи навчання",
  "про плани на вихідні",
  "порада комусь",
  "про те, що сталося вчора",
  "про людину, яку знаєш",
  "про місто, де живеш",
  "про те, що тебе дратує",
  "про улюблену їжу чи місце",
] as const;

function hash(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

/** A different idea on every review of the card, stable while it is on screen. */
export function sentenceIdea(cardId: string, reps: number) {
  return sentenceIdeas[hash(`${cardId}:${reps}`) % sentenceIdeas.length];
}
