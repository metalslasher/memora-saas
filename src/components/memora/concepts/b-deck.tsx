"use client";

import { Mic, RotateCcw } from "lucide-react";
import { useState } from "react";
import { findCloze } from "@/lib/memora/cloze";
import { AuthButton } from "../landing/auth-island";
import { PlayClip } from "../landing/play-clip";
import { nextText, useRecall, verdictText } from "./use-recall";

const sentence = "I finally figured it out.";
const cloze = findCloze("figure out", sentence) ?? { text: "I finally _____ it _____.", answer: "figured out" };

const cards = [
  { name: "Пропуск", tone: "bg-[#3ee0bf]" },
  { name: "На слух", tone: "bg-[#a99cff]" },
  { name: "Впізнати", tone: "bg-[#f6b54f]" },
  { name: "Вголос", tone: "bg-[#ff8a78]" },
] as const;

const dark = "bg-[#06080c] text-white hover:bg-black";
const field =
  "h-12 w-full rounded-2xl border-2 border-black/15 bg-white/35 px-4 text-base text-[#06080c] outline-none placeholder:text-black/45 focus:border-black/60";

/** Concept B hero: a stack of exercise cards; the top one is live, "Далі" deals the next. */
export function Deck() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  function next() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIndex((value) => (value + 1) % cards.length);
      return;
    }
    setLeaving(true);
  }

  return (
    <div>
      <div className="relative mx-auto h-[23.5rem] w-full max-w-[22rem] md:h-[30rem] md:w-[26rem] md:max-w-none">
        {cards.map((card, position) => {
          const depth = (position - index + cards.length) % cards.length;
          if (depth > 2) return null;
          const isTop = depth === 0;
          return (
            <article
              key={card.name}
              aria-hidden={!isTop}
              aria-label={isTop ? `Вправа «${card.name}»` : undefined}
              className={`absolute inset-0 flex flex-col rounded-[2rem] p-5 text-[#06080c] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] md:p-7 ${card.tone} ${
                isTop ? (leaving ? "b-leave z-30" : "b-settle z-30") : depth === 1 ? "z-20" : "z-10"
              }`}
              inert={!isTop}
              onAnimationEnd={(event) => {
                if (isTop && leaving && event.animationName === "b-leave") {
                  setLeaving(false);
                  setIndex((value) => (value + 1) % cards.length);
                }
              }}
              style={
                isTop
                  ? undefined
                  : {
                      transform: `translateY(${-18 * depth}px) scale(${1 - 0.05 * depth}) rotate(${depth === 1 ? 3 : -3}deg)`,
                    }
              }
            >
              <p className="font-[family-name:var(--font-b-display)] text-sm font-semibold">{card.name}</p>
              {isTop ? <CardBody index={position} onNext={next} onRestart={() => setIndex(0)} /> : null}
            </article>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-5 flex justify-center gap-1.5">
        {cards.map((card, position) => (
          <span
            key={card.name}
            className={`h-1.5 rounded-full transition-all ${position === index ? "w-6 bg-white" : "w-1.5 bg-white/25"}`}
          />
        ))}
      </div>
    </div>
  );
}

function CardBody({ index, onNext, onRestart }: { index: number; onNext: () => void; onRestart: () => void }) {
  if (index === 0) return <ClozeCard onNext={onNext} />;
  if (index === 1) return <ListenCard onNext={onNext} />;
  if (index === 2) return <RecognizeCard onNext={onNext} />;
  return <SpeakCard onRestart={onRestart} />;
}

function Result({
  answer,
  verdict,
  rating,
  onNext,
}: NonNullable<ReturnType<typeof useRecall>["result"]> & { answer: string; onNext: () => void }) {
  return (
    <div aria-live="polite" className="mt-auto">
      <p className="font-[family-name:var(--font-b-display)] text-3xl font-semibold" lang="en">
        {answer}
      </p>
      <p className="mt-2 text-[15px]">
        <span className="font-semibold">{verdict ? verdictText[verdict] : "Не згадав"}.</span> {nextText[rating]}.
      </p>
      <button className={`mt-4 h-12 w-full rounded-2xl text-[15px] font-semibold transition ${dark}`} onClick={onNext} type="button">
        Далі
      </button>
    </div>
  );
}

function AnswerForm({ recall, placeholder }: { recall: ReturnType<typeof useRecall>; placeholder: string }) {
  return (
    <form
      className="mt-auto"
      onSubmit={(event) => {
        event.preventDefault();
        recall.submit();
      }}
    >
      <input aria-label={placeholder} className={field} placeholder={placeholder} {...recall.inputProps} />
      <button className={`mt-2.5 h-12 w-full rounded-2xl text-[15px] font-semibold transition ${dark}`} type="submit">
        {recall.typed.trim() ? "Перевірити" : "Не знаю — показати"}
      </button>
    </form>
  );
}

function ClozeCard({ onNext }: { onNext: () => void }) {
  const recall = useRecall(cloze.answer);
  return (
    <>
      <div className="mt-6">
        <p className="text-[26px] font-semibold leading-tight tracking-tight md:text-3xl" lang="en">
          {cloze.text}
        </p>
        <p className="mt-2 text-[15px] text-black/65">Я нарешті в цьому розібрався.</p>
      </div>
      {recall.result ? (
        <Result answer="figure out" onNext={onNext} {...recall.result} />
      ) : (
        <AnswerForm placeholder="Впиши англійською" recall={recall} />
      )}
    </>
  );
}

function ListenCard({ onNext }: { onNext: () => void }) {
  const recall = useRecall("figure out");
  return (
    <>
      <div className="mt-6 flex items-center gap-4">
        <PlayClip
          className="grid size-16 shrink-0 place-items-center rounded-full bg-[#06080c] text-white transition active:scale-95"
          label="Прослухати слово"
          src="/landing/figure-out.mp3"
        />
        <p className="text-[15px] leading-snug text-black/70">Послухай і запиши, що почув</p>
      </div>
      {recall.result ? (
        <Result answer="figure out" onNext={onNext} {...recall.result} />
      ) : (
        <AnswerForm placeholder="Що прозвучало?" recall={recall} />
      )}
    </>
  );
}

function RecognizeCard({ onNext }: { onNext: () => void }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <p className="mt-6 font-[family-name:var(--font-b-display)] text-[34px] font-semibold leading-none md:text-4xl" lang="en">
        breakthrough
      </p>
      <p className="mt-2 text-[15px] text-black/65">Що це українською?</p>
      <div className="mt-auto">
        {shown ? <p className="mb-4 text-3xl font-semibold tracking-tight">прорив</p> : null}
        <button
          className={`h-12 w-full rounded-2xl text-[15px] font-semibold transition ${dark}`}
          onClick={() => (shown ? onNext() : setShown(true))}
          type="button"
        >
          {shown ? "Далі" : "Показати переклад"}
        </button>
      </div>
    </>
  );
}

function SpeakCard({ onRestart }: { onRestart: () => void }) {
  return (
    <>
      <div className="mt-6 flex items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-black/70">
          <Mic aria-hidden="true" className="size-6" />
        </span>
        <p className="text-[15px] leading-snug text-black/70">Скажи речення з «figure out» — AI підкаже, як природніше</p>
      </div>
      <p className="mt-6 text-[22px] font-semibold leading-snug tracking-tight" lang="en">
        “So I figured it out myself.”
      </p>
      <div className="mt-auto grid gap-2">
        <AuthButton className={`h-12 rounded-2xl text-[15px] ${dark}`} mode="sign-up" size="bare" variant="bare">
          Хочу доступ
        </AuthButton>
        <button
          className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-black/70 hover:text-black"
          onClick={onRestart}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Ще раз
        </button>
      </div>
    </>
  );
}

