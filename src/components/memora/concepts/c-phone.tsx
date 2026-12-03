"use client";

import { PlayClip } from "../landing/play-clip";
import { nextText, useRecall, verdictText } from "./use-recall";

/** Concept C hero: a phone running the real recall card (Ukrainian → English) in the app's own dark UI. */
export function Phone() {
  const { typed, result, submit, reset, inputProps } = useRecall("figure out");

  return (
    <div className="mx-auto w-[19.5rem] rounded-[3rem] bg-[#06080c] p-2.5 shadow-[0_60px_120px_-50px_rgba(11,18,32,0.6)] ring-1 ring-black/5">
      <div className="relative h-[33rem] overflow-hidden rounded-[2.5rem] bg-[#0b0f15] text-[#edf2f9]">
        <div aria-hidden="true" className="mx-auto mt-3 h-6 w-24 rounded-full bg-black" />
        <div className="px-5 pt-5">
          <div aria-hidden="true" className="flex items-center gap-3 text-xs text-[#7d8a9c]">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-[#1d2633]">
              <span className="block h-full w-1/3 rounded-full bg-[#3ee0bf]" />
            </span>
            4 / 12
          </div>

          <div className="mt-10 text-center">
            <p className="text-sm text-[#7d8a9c]">Як це англійською?</p>
            <p className="mt-2 text-[30px] font-semibold leading-tight tracking-tight">розібратися</p>
            <p className="mt-1 text-sm text-[#b9c4d2]">зрозуміти, як щось працює</p>
          </div>

          {result ? (
            <div aria-live="polite" className="reveal-panel mt-8 rounded-2xl bg-[#10151d] p-4">
              <div className="flex items-center gap-2">
                <p className="reveal-flip flex-1 text-2xl font-semibold tracking-tight text-[#6cf0d6]" lang="en">
                  figure out
                </p>
                <PlayClip label="Прослухати слово" src="/landing/figure-out.mp3" />
              </div>
              <p className="reveal-item mt-1 text-sm text-[#b9c4d2]">
                <span className="font-semibold text-[#edf2f9]">{result.verdict ? verdictText[result.verdict] : "Не згадав"}.</span>{" "}
                {nextText[result.rating]}.
              </p>
              <button
                className="reveal-item mt-4 h-11 w-full rounded-xl border border-[#2c3747] text-sm font-semibold text-[#b9c4d2] transition hover:text-white"
                onClick={reset}
                type="button"
              >
                Ще раз
              </button>
            </div>
          ) : (
            <form
              className="mt-8"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <label className="sr-only" htmlFor="c-answer">
                Відповідь англійською
              </label>
              <input
                className="h-12 w-full rounded-xl border border-[#2c3747] bg-[#0b0f15] px-4 text-base outline-none placeholder:text-[#7d8a9c] focus:border-[#3ee0bf] focus:ring-4 focus:ring-[#3ee0bf]/15"
                id="c-answer"
                placeholder="Впиши англійською"
                {...inputProps}
              />
              <button
                className="mt-2.5 h-12 w-full rounded-xl bg-[#3ee0bf] text-[15px] font-semibold text-[#03120f] transition hover:bg-[#6cf0d6] active:scale-[0.98]"
                type="submit"
              >
                {typed.trim() ? "Перевірити" : "Не знаю — показати"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
