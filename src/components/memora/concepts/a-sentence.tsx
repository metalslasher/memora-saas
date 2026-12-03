"use client";

import { nextText, useRecall, verdictText } from "./use-recall";

/** Concept A hero: the headline is the exercise. The blank is a real input. */
export function BlankSentence() {
  const { typed, result, submit, reset, inputProps } = useRecall("afford");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!result) submit();
      }}
    >
      <h1
        className="font-[family-name:var(--font-a-serif)] text-[clamp(50px,13.4vw,150px)] font-medium leading-[0.98] tracking-[-0.025em] text-balance"
        lang="en"
      >
        I can’t{" "}
        {result ? (
          <span className="a-fill text-[#ffe14d]">afford</span>
        ) : (
          <span className="relative inline-block align-baseline">
            <label className="sr-only" htmlFor="a-blank">
              Пропущене слово англійською
            </label>
            <input
              className="a-blank w-[var(--w)] min-w-[4.6ch] bg-transparent text-[#ffe14d] caret-[#ffe14d] outline-none"
              id="a-blank"
              style={{ "--w": `${Math.max(4.6, typed.length * 0.56 + 0.4)}ch` } as React.CSSProperties}
              {...inputProps}
            />
          </span>
        )}{" "}
        to be late again.
      </h1>

      <div className="mt-5 grid gap-5 md:mt-8 md:grid-cols-[1fr_auto] md:items-end">
        <p className="max-w-md text-lg leading-snug text-white/70 md:text-xl">Не можу собі дозволити знову запізнитися.</p>

        {result ? (
          <div aria-live="polite" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-base md:justify-end">
            <p>
              <span className="font-semibold text-[#ffe14d]">
                {result.verdict ? verdictText[result.verdict] : "Не згадав"}.
              </span>{" "}
              <span className="text-white/80">{nextText[result.rating]}.</span>
            </p>
            <button
              className="h-11 font-semibold text-white/80 underline decoration-white/30 underline-offset-4 transition hover:text-white"
              onClick={reset}
              type="button"
            >
              Ще раз
            </button>
          </div>
        ) : (
          <button
            className="h-12 w-full rounded-full border-2 border-[#ffe14d] px-6 text-[15px] font-semibold text-[#ffe14d] transition hover:bg-[#ffe14d] hover:text-[#1c27c9] active:scale-[0.98] md:w-auto"
            type="submit"
          >
            {typed.trim() ? "Перевірити" : "Не знаю — показати"}
          </button>
        )}
      </div>
    </form>
  );
}
