"use client";

import { Mic, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { deckCards, deckVerdicts } from "./deck-script";

/**
 * The landing hero: a hand of exercise cards that plays itself. Each card
 * types an answer, gets checked and leaves; the next one settles in. It
 * pauses off screen and in a hidden tab; with reduced motion it stays still
 * on a finished card. The dots switch cards by hand.
 */
type Phase = "idle" | "typing" | "press" | "reveal" | "leave";

const TYPE_MS = { answer: 95, transcript: 42 } as const;
const PRESS_MS = 320;

const dark = "bg-[#06080c] text-white";
const field = "flex h-12 w-full items-center rounded-2xl border-2 border-black/15 bg-white/35 px-4 text-base";

export function Deck() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [chars, setChars] = useState(0);
  const [running, setRunning] = useState(false);
  const [still, setStill] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const card = deckCards[index];
  const typed = "typed" in card ? card.typed : "";

  // Play only while on screen, in a visible tab, and without reduced motion.
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => {
      setStill(motion.matches);
      setRunning(visible && !document.hidden && !motion.matches);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    if (root.current) observer.observe(root.current);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  // One timer at a time drives the script; pausing simply schedules nothing.
  useEffect(() => {
    if (!running || phase === "leave") return;
    const step = (): [number, () => void] | null => {
      switch (phase) {
        case "idle":
          return [card.idleMs, () => setPhase(typed ? "typing" : "press")];
        case "typing":
          if (chars < typed.length) {
            return [card.name === "Вголос" ? TYPE_MS.transcript : TYPE_MS.answer, () => setChars((value) => value + 1)];
          }
          return [450, () => setPhase(card.name === "Вголос" ? "reveal" : "press")];
        case "press":
          return [PRESS_MS, () => setPhase("reveal")];
        case "reveal":
          return [card.revealMs, () => setPhase("leave")];
      }
    };
    const next = step();
    if (!next) return;
    const timer = window.setTimeout(next[1], next[0]);
    return () => window.clearTimeout(timer);
  }, [running, phase, chars, card, typed]);

  function show(position: number, finished: boolean) {
    setIndex(position);
    setPhase(finished ? "reveal" : "idle");
    setChars(finished ? ("typed" in deckCards[position] ? deckCards[position].typed.length : 0) : 0);
  }

  const shownPhase: Phase = still ? "reveal" : phase;
  const shownChars = still ? typed.length : chars;

  return (
    <div ref={root} className="w-full md:w-[26rem]">
      <div className="relative mx-auto h-[21rem] w-full max-w-[22rem] md:h-[27rem] md:max-w-none">
        {deckCards.map((item, position) => {
          const depth = (position - index + deckCards.length) % deckCards.length;
          if (depth > 2) return null;
          const isTop = depth === 0;
          return (
            <article
              key={item.name}
              aria-hidden={!isTop}
              aria-label={isTop ? `Вправа «${item.name}»` : undefined}
              className={`absolute inset-0 flex flex-col rounded-[2rem] p-5 text-[#06080c] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] md:p-7 ${item.tone} ${
                isTop ? (shownPhase === "leave" ? "deck-leave z-30" : "deck-settle z-30") : depth === 1 ? "z-20" : "z-10"
              }`}
              onAnimationEnd={(event) => {
                if (isTop && event.animationName === "deck-leave") show((index + 1) % deckCards.length, false);
              }}
              style={
                isTop
                  ? undefined
                  : { transform: `translateY(${-18 * depth}px) scale(${1 - 0.05 * depth}) rotate(${depth === 1 ? 3 : -3}deg)` }
              }
            >
              <p className="font-[family-name:var(--font-display)] text-sm font-semibold">{item.name}</p>
              {isTop ? <CardBody chars={shownChars} name={item.name} phase={shownPhase} /> : null}
            </article>
          );
        })}
      </div>
      <div className="mt-3 flex justify-center">
        {deckCards.map((item, position) => (
          <button
            key={item.name}
            aria-current={position === index}
            aria-label={`Вправа «${item.name}»`}
            className="grid h-8 min-w-6 place-items-center px-1"
            onClick={() => show(position, still)}
            type="button"
          >
            <span className={`h-1.5 rounded-full transition-all ${position === index ? "w-6 bg-white" : "w-1.5 bg-white/30"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Caret() {
  return <span aria-hidden="true" className="deck-caret ml-px inline-block h-5 w-0.5 bg-[#06080c] align-middle" />;
}

function TypedField({ text, chars, phase, placeholder }: { text: string; chars: number; phase: Phase; placeholder: string }) {
  const shown = text.slice(0, chars);
  return (
    <div className={field} lang="en">
      {shown ? <span>{shown}</span> : <span className="text-black/45">{placeholder}</span>}
      {phase === "typing" ? <Caret /> : null}
    </div>
  );
}

function CheckButton({ phase, label }: { phase: Phase; label: string }) {
  return (
    <div
      className={`mt-2.5 grid h-12 w-full place-items-center rounded-2xl text-[15px] font-semibold transition duration-150 ${dark} ${
        phase === "press" ? "scale-[0.97] opacity-80" : ""
      }`}
    >
      {label}
    </div>
  );
}

function Verdict({ name }: { name: keyof typeof deckVerdicts }) {
  const { label, note } = deckVerdicts[name];
  return (
    <p className="deck-rise mt-2 text-[15px]">
      <span className="font-semibold">{label}</span> {note}
    </p>
  );
}

function CardBody({ name, phase, chars }: { name: string; phase: Phase; chars: number }) {
  const done = phase === "reveal" || phase === "leave";

  if (name === "Пропуск") {
    return (
      <>
        <div className="mt-6">
          <p className="text-[26px] font-semibold leading-tight tracking-tight md:text-[32px]" lang="en">
            I finally {done ? <b className="deck-rise inline-block underline decoration-2 underline-offset-4">figured</b> : "_____"} it{" "}
            {done ? <b className="deck-rise inline-block underline decoration-2 underline-offset-4">out</b> : "_____"}.
          </p>
          <p className="mt-2 text-[15px] text-black/65">Я нарешті в цьому розібрався.</p>
        </div>
        <div className="mt-auto">
          {done ? (
            <div>
              <p className="deck-rise font-[family-name:var(--font-display)] text-3xl font-semibold" lang="en">
                figure out
              </p>
              <Verdict name="Пропуск" />
            </div>
          ) : (
            <>
              <TypedField chars={chars} phase={phase} placeholder="Впиши англійською" text="figred out" />
              <CheckButton label="Перевірити" phase={phase} />
            </>
          )}
        </div>
      </>
    );
  }

  if (name === "На слух") {
    const playing = phase === "idle";
    return (
      <>
        <div className="mt-6 flex items-center gap-4">
          <span className={`grid size-16 shrink-0 place-items-center rounded-full ${dark}`}>
            <Volume2 aria-hidden="true" className="size-6" />
          </span>
          <span aria-hidden="true" className={`flex h-8 items-center gap-1 ${playing ? "deck-playing" : ""}`}>
            {[0.5, 0.9, 0.6, 1, 0.7, 0.4, 0.8].map((height, bar) => (
              <span
                key={bar}
                className="deck-bar w-1.5 rounded-full bg-[#06080c]/70"
                style={{ height: `${height * 100}%`, animationDelay: `${bar * 90}ms` }}
              />
            ))}
          </span>
        </div>
        <p className="mt-3 text-[15px] text-black/65">Послухай і запиши, що почув</p>
        <div className="mt-auto">
          {done ? (
            <div>
              <p className="deck-rise font-[family-name:var(--font-display)] text-3xl font-semibold" lang="en">
                figure out
              </p>
              <Verdict name="На слух" />
            </div>
          ) : (
            <>
              <TypedField chars={chars} phase={phase} placeholder="Що прозвучало?" text="figure out" />
              <CheckButton label="Перевірити" phase={phase} />
            </>
          )}
        </div>
      </>
    );
  }

  if (name === "Впізнати") {
    return (
      <>
        <p className="mt-6 font-[family-name:var(--font-display)] text-[34px] font-semibold leading-none md:text-4xl" lang="en">
          breakthrough
        </p>
        <p className="mt-2 text-[15px] text-black/65">Що це українською?</p>
        <div className="mt-auto">
          {done ? (
            <p className="deck-rise text-3xl font-semibold tracking-tight">прорив</p>
          ) : (
            <CheckButton label="Показати переклад" phase={phase} />
          )}
        </div>
      </>
    );
  }

  const transcript = deckCards[3].typed;
  return (
    <>
      <div className="mt-6 flex items-center gap-4">
        <span
          className={`grid size-16 shrink-0 place-items-center rounded-full border-2 border-black/70 ${phase === "typing" ? "deck-recording" : ""}`}
        >
          <Mic aria-hidden="true" className="size-6" />
        </span>
        <p className="text-[15px] leading-snug text-black/70">Скажи речення з «figure out»</p>
      </div>
      <p className="mt-6 min-h-[3.75rem] text-[22px] font-semibold leading-snug tracking-tight" lang="en">
        {transcript.slice(0, chars)}
        {phase === "typing" ? <Caret /> : null}
      </p>
      <div className="mt-auto">
        {done ? (
          <div className="deck-rise">
            <p className="text-[15px] font-semibold">Слово вжито правильно.</p>
            <p className="mt-1 text-[15px] text-black/70">
              Природніше: <span lang="en">“I figured it out on my own.”</span>
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}
