/**
 * What the landing deck plays, card by card. Verdicts are the ones the real
 * answer checker gives for these answers (see deck-script.test.ts), so the
 * demo never shows something the app would not do.
 */
export type DeckCard = {
  name: string;
  /** Card colour; the same colours mark the exercises on the word's path below. */
  tone: string;
  /** Text "typed" into the card (an answer, or a transcript for speaking). */
  typed?: string;
  /** The correct answer the typed text is checked against. */
  answer?: string;
  /** Pause before typing starts, ms. */
  idleMs: number;
  /** How long the result stays before the next card, ms. */
  revealMs: number;
};

export const exerciseTone = {
  recognize: "bg-tone-recognize",
  recall: "bg-tone-recall",
  listen: "bg-tone-listen",
  speak: "bg-tone-speak",
} as const;

export const deckCards = [
  { name: "Пропуск", tone: exerciseTone.recall, typed: "figred out", answer: "figured out", idleMs: 1100, revealMs: 2600 },
  { name: "На слух", tone: exerciseTone.listen, typed: "figure out", answer: "figure out", idleMs: 1600, revealMs: 2200 },
  { name: "Впізнати", tone: exerciseTone.recognize, idleMs: 1500, revealMs: 2000 },
  { name: "Вголос", tone: exerciseTone.speak, typed: "So I finally figured it out myself.", idleMs: 700, revealMs: 3200 },
] as const satisfies readonly DeckCard[];

/** Shown after the check, per card (cards without a check have none). */
export const deckVerdicts = {
  Пропуск: { verdict: "close", label: "Є описка.", note: "Повтор трохи раніше." },
  "На слух": { verdict: "exact", label: "Точно.", note: "Пауза до повтору буде довшою." },
} as const;
