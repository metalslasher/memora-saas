import { Mic } from "lucide-react";
import { Wordmark } from "../brand";
import { AuthButton } from "../landing/auth-island";
import { PlayClip } from "../landing/play-clip";
import { BlankSentence } from "./a-sentence";

/**
 * Concept A, "Речення": ultramarine page, the headline is a real cloze card
 * set in a large serif. The rest of the page continues in the same voice:
 * one big line per exercise, a short caption, nothing else.
 */
const cta = "h-13 rounded-full bg-white px-7 text-base text-[#1c27c9] hover:bg-[#ffe14d]";

export function ConceptA() {
  return (
    <div className="min-h-svh overflow-x-clip bg-[#1c27c9] text-white selection:bg-[#ffe14d] selection:text-[#1c27c9]">
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-10">
        <Wordmark markClassName="size-7" />
        <AuthButton
          className="h-10 rounded-full px-4 text-[15px] text-white/80 hover:text-white"
          hideWhenSignedIn
          mode="sign-in"
          size="bare"
          variant="bare"
        >
          Увійти
        </AuthButton>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-5 pb-14 pt-6 md:px-10 md:pb-24 md:pt-16">
          <BlankSentence />
          <div className="mt-12 flex flex-col gap-5 border-t border-white/20 pt-6 md:mt-20 md:flex-row md:items-center md:justify-between md:pt-8">
            <p className="max-w-xl text-lg leading-snug md:text-2xl md:leading-snug">
              Спершу згадай&nbsp;— потім побачиш відповідь. Memora поверне слово, щойно воно почне забуватися.
            </p>
            <AuthButton className={cta} mode="sign-up" size="bare" variant="bare">
              Хочу доступ
            </AuthButton>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-10 md:pb-28">
          <h2 className="font-[family-name:var(--font-a-serif)] text-[clamp(30px,6vw,64px)] leading-[1.05] tracking-[-0.02em]">
            Від «впізнаю» до «кажу сам»
          </h2>
          <ol className="mt-8 border-t border-white/20 md:mt-12">
            <Step caption="Впізнати" en="breakthrough" uk="прорив" />
            <Step caption="Згадати англійською" en="figure out" uk="розібратися" reverse />
            <Step
              caption="Почути й записати"
              en="I finally figured it out."
              lead={
                <PlayClip
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-[#ffe14d] text-[#1c27c9] transition active:scale-95"
                  label="Прослухати речення"
                  src="/landing/figured-it-out.mp3"
                />
              }
            />
            <Step
              caption="Сказати вголос — AI підкаже, як природніше"
              en="So I figured it out myself."
              lead={
                <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-white/40">
                  <Mic aria-hidden="true" className="size-5" />
                </span>
              }
            />
          </ol>
        </section>

        <section className="bg-[#141c99]">
          <div className="mx-auto grid max-w-7xl gap-6 px-5 py-14 md:grid-cols-2 md:px-10 md:py-24">
            <h2 className="font-[family-name:var(--font-a-serif)] text-[clamp(30px,6vw,64px)] leading-[1.05] tracking-[-0.02em]">
              Слова приходять самі
            </h2>
            <p className="max-w-md self-end text-lg leading-snug text-white/75 md:text-xl">
              П’ятихвилинний тест визначає твій рівень, далі щодня — нові слова саме для тебе. Свої додаєш через
              «Поділитися» з будь-якої програми.
            </p>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-16 md:flex-row md:items-end md:justify-between md:px-10 md:py-28">
          <p className="font-[family-name:var(--font-a-serif)] text-[clamp(40px,9vw,112px)] leading-[0.98] tracking-[-0.025em]">
            Десять хвилин
            <br />
            на день.
          </p>
          <AuthButton className={cta} mode="sign-up" size="bare" variant="bare">
            Хочу доступ
          </AuthButton>
        </section>
      </main>
    </div>
  );
}

function Step({
  en,
  uk,
  caption,
  lead,
  reverse = false,
}: {
  en: string;
  uk?: string;
  caption: string;
  lead?: React.ReactNode;
  reverse?: boolean;
}) {
  const big = reverse ? uk : en;
  const small = reverse ? en : uk;
  return (
    <li className="grid gap-2 border-b border-white/20 py-6 md:grid-cols-[1fr_16rem] md:items-center md:gap-8 md:py-9">
      <div className="flex items-center gap-4">
        {lead}
        <div className="min-w-0">
          <p
            className="font-[family-name:var(--font-a-serif)] text-[clamp(28px,5.4vw,60px)] leading-[1.05] tracking-[-0.015em]"
            lang={reverse ? "uk" : "en"}
          >
            {big}
          </p>
          {small ? (
            <p className="mt-1 text-base text-[#ffe14d] md:text-lg" lang={reverse ? "en" : "uk"}>
              {small}
            </p>
          ) : null}
        </div>
      </div>
      <p className="text-[15px] text-white/65 md:text-right md:text-base">{caption}</p>
    </li>
  );
}
