import { formatInterval } from "@/lib/memora/scheduler";
import { LogoMark } from "../brand";
import { AuthButton } from "../landing/auth-island";
import { reviewGaps } from "../landing/retention-chart";
import { Phone } from "./c-phone";

/**
 * Concept C, "Спокій": a quiet light page, one short headline and the real
 * app in a phone. The phone is the only dark, colourful thing on the page.
 */
const ink = "text-[#0b1220]";
const cta = "h-13 rounded-full bg-[#0b1220] px-7 text-base text-white hover:bg-[#1c2a44]";

export function ConceptC() {
  // Real FSRS gaps for a word recalled correctly every time (same scheduler as practice).
  const gaps = reviewGaps(4).map((days) => formatInterval(new Date(0), new Date(days * 86_400_000)));

  return (
    <div className={`min-h-svh overflow-x-clip bg-[#eef1f5] ${ink}`}>
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <span className="inline-flex items-center gap-2.5">
          <LogoMark className="size-7" />
          <span className="text-[17px] font-semibold tracking-tight">Memora</span>
        </span>
        <AuthButton
          className="h-10 rounded-full px-4 text-[15px] text-[#0b1220]/70 hover:text-[#0b1220]"
          hideWhenSignedIn
          mode="sign-in"
          size="bare"
          variant="bare"
        >
          Увійти
        </AuthButton>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-6 md:grid-cols-[1fr_auto] md:items-center md:gap-16 md:px-8 md:pb-24 md:pt-14">
          <div>
            <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] md:text-[88px]">
              Читаєш англійською.
              <br />
              Час заговорити.
            </h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#5b6676] md:mt-7 md:text-xl">
              Десять хвилин на день. Спершу згадуєш сам&nbsp;— повтор приходить, коли слово починає забуватися.
            </p>
            <AuthButton className={`mt-7 ${cta}`} mode="sign-up" size="bare" variant="bare">
              Хочу доступ
            </AuthButton>
          </div>
          {/* On phones the device bleeds off the first screen: the card sits in its top half. */}
          <div className="relative -mx-5 h-[28rem] overflow-hidden px-5 md:mx-0 md:h-auto md:overflow-visible md:px-0">
            <Phone />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#eef1f5] md:hidden"
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <ul className="grid gap-px overflow-hidden rounded-[2rem] bg-[#0b1220]/10 md:grid-cols-3">
            <Point text="Відповідь видно тільки після спроби." title="Без підказок">
              <span className="rounded-xl bg-[#0b1220] px-4 py-2 text-lg font-semibold text-[#6cf0d6] blur-[5px]" lang="en">
                figure out
              </span>
            </Point>
            <Point text="Слово повертається, коли починає забуватися." title="Вчасно">
              <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                {gaps.map((gap, index) => (
                  <span key={gap} className="contents">
                    {index > 0 ? <span aria-hidden="true" className="h-px w-3 bg-[#0b1220]/30" /> : null}
                    <span className="rounded-full bg-[#0b1220] px-3 py-1.5 text-white">{gap}</span>
                  </span>
                ))}
              </span>
            </Point>
            <Point text="Шість вправ: від «впізнаю» до «кажу сам»." title="Вголос">
              <span aria-hidden="true" className="flex w-full max-w-56 gap-1">
                {["#f6b54f", "#3ee0bf", "#3ee0bf", "#a99cff", "#ff8a78", "#ff8a78"].map((color, index) => (
                  <span key={index} className="h-9 flex-1 rounded-lg" style={{ background: color }} />
                ))}
              </span>
            </Point>
          </ul>
        </section>

        <section className="mx-auto flex max-w-6xl flex-col items-start gap-7 px-5 pb-20 md:flex-row md:items-end md:justify-between md:px-8 md:pb-28">
          <p className="max-w-2xl text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] md:text-[52px]">
            Почни з тесту на 5 хвилин — далі слова приходять самі.
          </p>
          <AuthButton className={cta} mode="sign-up" size="bare" variant="bare">
            Хочу доступ
          </AuthButton>
        </section>
      </main>
    </div>
  );
}

function Point({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-6 bg-white p-6 md:p-8">
      <div className="flex h-12 items-center">{children}</div>
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-[#5b6676]">{text}</p>
      </div>
    </li>
  );
}
