import { describe, expect, it } from "vitest";
import { newWordAllowance } from "./pace";
import {
  dailyProductionQuota,
  heardWord,
  limitProductionCards,
  MAX_PRODUCTION_PER_DAY,
  moreProductionCount,
  productionLeft,
  type ProductionState,
  ratingFromFeedback,
  sentenceIdea,
  sentenceIdeas,
} from "./production";
import { createStoredSchedule } from "./scheduler";
import { buildPracticeQueue, isNewWordCard } from "./queue";
import type { CardKind, PracticeCard, PracticeSummary } from "./types";

const card = (id: string, kind: CardKind): PracticeCard => ({
  id,
  userWordId: `w-${id}`,
  kind,
  lemma: "reliable",
  content: { translations: ["надійний"], examples: [] },
  schedule: createStoredSchedule(),
  wordReviewedAt: null,
});

describe("production exercises", () => {
  it("scales the daily quota with the practice minutes", () => {
    expect(dailyProductionQuota(5)).toBe(2);
    expect(dailyProductionQuota(10)).toBe(2);
    expect(dailyProductionQuota(15)).toBe(3);
    expect(dailyProductionQuota(20)).toBe(4);
    expect(dailyProductionQuota(30)).toBe(6);
    expect(dailyProductionQuota(120)).toBe(10);
  });

  it("keeps only the allowed number of production cards per kind", () => {
    const cards = [
      card("a", "recall"),
      card("b", "sentence"),
      card("c", "speaking"),
      card("d", "sentence"),
      card("e", "speaking"),
      card("f", "cloze"),
    ];
    expect(limitProductionCards(cards, { sentence: 1, speaking: 0 }).map((item) => item.id)).toEqual(["a", "b", "f"]);
    expect(limitProductionCards(cards, { sentence: 5, speaking: 5 })).toHaveLength(6);
  });

  it("keeps the most overdue production cards, ties by id", () => {
    const due = (id: string, kind: CardKind, iso: string): PracticeCard => ({
      ...card(id, kind),
      schedule: { ...createStoredSchedule(), due: iso },
    });
    const cards = [
      due("z", "sentence", "2026-12-03T10:00:00Z"),
      due("b", "sentence", "2026-12-01T10:00:00Z"),
      due("a", "sentence", "2026-12-03T10:00:00Z"),
    ];
    expect(limitProductionCards(cards, { sentence: 2, speaking: 0 }).map((item) => item.id)).toEqual(["b", "a"]);
  });

  const state = (overrides: Partial<ProductionState> = {}): ProductionState => ({
    quota: 3,
    used: { sentence: 0, speaking: 0 },
    enabled: { sentence: true, speaking: true },
    ...overrides,
  });

  it("allows the quota minus today's use, extra beyond it up to the daily ceiling", () => {
    expect(productionLeft(state())).toEqual({ sentence: 3, speaking: 3 });
    expect(productionLeft(state({ used: { sentence: 2, speaking: 5 } }))).toEqual({ sentence: 1, speaking: 0 });
    expect(productionLeft(state({ enabled: { sentence: true, speaking: false } }))).toEqual({ sentence: 3, speaking: 0 });
    // The extra counts towards the day's total, so a reload does not grant it twice.
    expect(productionLeft(state({ used: { sentence: 6, speaking: 0 } }), 3)).toEqual({ sentence: 0, speaking: 6 });
    expect(productionLeft(state(), 100)).toEqual({ sentence: MAX_PRODUCTION_PER_DAY, speaking: MAX_PRODUCTION_PER_DAY });
  });

  it("counts what one more step would add, only for words with nothing else today", () => {
    const reviewed = (id: string, kind: CardKind, word = `w-${id}`): PracticeCard => ({
      ...card(id, kind),
      userWordId: word,
      schedule: { ...createStoredSchedule(), due: "2026-12-01T10:00:00Z" },
      wordReviewedAt: "2026-11-20T10:00:00Z",
    });
    const cards = [
      ...["s1", "s2", "s3", "s4", "s5"].map((id) => reviewed(id, "sentence")),
      reviewed("busy", "sentence", "w-busy"),
      reviewed("busy-recall", "recall", "w-busy"),
      reviewed("k1", "speaking"),
    ];
    const used = state({ used: { sentence: 3, speaking: 3 } });
    // The step opens 3 sentence slots ("busy", "s1", "s2" by id); "busy" has its recall today.
    expect(moreProductionCount(cards, used, 0)).toEqual({ sentence: 2, speaking: 1 });
    expect(moreProductionCount(cards, state({ enabled: { sentence: false, speaking: false } }), 0)).toEqual({
      sentence: 0,
      speaking: 0,
    });
  });

  it("speaking off + 100 mature words: nothing to review, new words still come (audit К1)", () => {
    const mature = Array.from({ length: 100 }, (_, index): PracticeCard => ({
      ...card(`speak-${index}`, "speaking"),
      wordReviewedAt: "2026-11-20T10:00:00Z",
    }));
    const fresh = Array.from({ length: 6 }, (_, index) => card(`new-${index}`, "recognition"));
    const kept = limitProductionCards([...mature, ...fresh], productionLeft(state({ enabled: { sentence: true, speaking: false } })));
    const queue = buildPracticeQueue(kept, new Date(), { dayStart: new Date(Date.now() - 3_600_000) });
    const reviews = queue.filter((item) => !isNewWordCard(item)).length;
    expect(reviews).toBe(0);
    const summary: PracticeSummary = {
      dueWords: reviews,
      reviewsToday: 0,
      newReady: 6,
      newToday: 0,
      dailyMinutes: 15,
      nextDueAt: null,
      activeCards: 106,
      dayStart: new Date().toISOString(),
    };
    expect(newWordAllowance(summary)).toBeGreaterThan(0);
  });

  it("rates from the feedback and never gives Easy", () => {
    expect(ratingFromFeedback({ verdict: "wrong", mistakes: [] })).toBe("again");
    expect(ratingFromFeedback({ verdict: "minor", mistakes: [] })).toBe("hard");
    expect(ratingFromFeedback({ verdict: "good", mistakes: [{ wrong: "a", right: "b", why: "c" }] })).toBe("hard");
    expect(ratingFromFeedback({ verdict: "good", mistakes: [] })).toBe("good");
  });

  it("finds the target word in a transcript in any form", () => {
    expect(heardWord("My car is pretty reliable.", "reliable")).toBe(true);
    expect(heardWord("I'm looking forward to it", "look forward to")).toBe(true);
    expect(heardWord("she went home early", "go")).toBe(true);
    expect(heardWord("My car is pretty relay bull", "reliable")).toBe(false);
    expect(heardWord("unreliable people", "reliable")).toBe(false);
    expect(heardWord("", "reliable")).toBe(false);
    expect(heardWord("He's got a lot of stuff", "get", ["got"])).toBe(true);
  });

  it("picks a stable idea per review that changes between reviews", () => {
    expect(sentenceIdea("card-1", 0)).toBe(sentenceIdea("card-1", 0));
    const ideas = new Set(Array.from({ length: 12 }, (_, reps) => sentenceIdea("card-1", reps)));
    expect(ideas.size).toBeGreaterThan(3);
    expect(sentenceIdeas).toContain(sentenceIdea("x", 3));
  });
});
