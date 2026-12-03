import { describe, expect, it } from "vitest";
import { checkAnswer } from "@/lib/memora/answer-check";
import { autoGrade } from "@/lib/memora/auto-grade";
import { deckCards, deckVerdicts } from "./deck-script";

describe("landing deck", () => {
  it("shows the verdicts and grades the real checker gives", () => {
    const expected = { Пропуск: "hard", "На слух": "easy" } as const;
    for (const [name, shown] of Object.entries(deckVerdicts)) {
      const card = deckCards.find((item) => item.name === name);
      if (!card || !("answer" in card)) throw new Error(`no answer for ${name}`);
      const check = checkAnswer(card.typed, { answers: [card.answer] });
      expect(check.verdict).toBe(shown.verdict);
      // The demo types at a steady pace: a few seconds, as a confident answer would take.
      const rating = autoGrade({ verdict: check.verdict, elapsedMs: 3000, answer: card.answer, state: "Review" });
      expect(rating).toBe(expected[name as keyof typeof expected]);
    }
  });
});
