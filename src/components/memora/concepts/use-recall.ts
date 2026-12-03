"use client";

import { useRef, useState } from "react";
import { checkAnswer } from "@/lib/memora/answer-check";
import { autoGrade } from "@/lib/memora/auto-grade";
import type { ReviewRating } from "@/lib/memora/types";

/**
 * The practice answer check (same checker and auto-grade as the app) for a
 * sample card on the landing concepts. Time to answer counts from the first
 * focus or keystroke, as in practice.
 */
export const verdictText = {
  exact: "Точно",
  close: "Є описка",
  form: "Інша форма",
  synonym: "Синонім",
  different: "Не те слово",
} as const;

export type Verdict = keyof typeof verdictText;

/** What happens next, in plain words, for each grade. */
export const nextText: Record<ReviewRating, string> = {
  again: "Повернеться ще сьогодні",
  hard: "Повтор трохи раніше",
  good: "Звичайна пауза до повтору",
  easy: "Пауза буде довшою",
};

export function useRecall(answer: string) {
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<{ verdict: Verdict | null; rating: ReviewRating } | null>(null);
  const shownAt = useRef<number | null>(null);

  function start() {
    if (shownAt.current === null) shownAt.current = Date.now();
  }

  function submit() {
    const check = checkAnswer(typed, { answers: [answer] });
    const elapsedMs = shownAt.current ? Date.now() - shownAt.current : 60_000;
    const rating = autoGrade({ verdict: check.verdict, elapsedMs, answer, state: "Review" }) ?? "again";
    const verdict = check.verdict in verdictText ? (check.verdict as Verdict) : null;
    setResult({ verdict, rating });
  }

  function reset() {
    setTyped("");
    setResult(null);
    shownAt.current = null;
  }

  return {
    typed,
    result,
    submit,
    reset,
    inputProps: {
      value: typed,
      onFocus: start,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        start();
        setTyped(event.target.value);
      },
      autoCapitalize: "off",
      autoComplete: "off",
      spellCheck: false,
      lang: "en",
    },
  };
}
