import { Share2 } from "lucide-react";
import { createStoredSchedule, formatInterval, scheduleReview } from "@/lib/memora/scheduler";
import { Wordmark } from "../brand";
import { AuthButton, AuthRoot } from "./auth-island";
import { Deck } from "./deck";
import { exerciseTone } from "./deck-script";
import "./landing.css";

/**
 * The landing page: static, dark like the app. The hero is a hand of exercise
 * cards that plays itself; below, the path a word takes, three facts and one
 * call to action. Every claim describes what the app does today (docs/product.md).
 */
const display = "font-[family-name:var(--font-display)]";
const pill = "h-13 rounded-full px-7 text-base";

export function Landing() {
  return (
    <div className="min-h-svh overflow-x-clip bg-ink text-text">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <Wordmark markClassName="size-7" />
        <div className="flex items-center gap-1">
          <AuthButton hideWhenSignedIn mode="sign-in" size="sm" variant="ghost">
            Увійти
          </AuthButton>
          <AuthButton className="h-10 rounded-full bg-white px-4 text-sm text-ink hover:bg-accent" mode="sign-up" size="bare" variant="bare">
            Хочу доступ
          </AuthButton>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-7 px-5 pb-16 pt-3 md:grid-cols-[1fr_auto] md:items-center md:gap-16 md:px-8 md:pb-28 md:pt-14">
          <div>
            <h1 className={`${display} text-balance text-[28px] font-semibold leading-[1.12] tracking-[-0.02em] md:text-[56px]`}>
              Слова, які ти скажеш, а не лише впізнаєш
            </h1>
            <p className="mt-3 text-[17px] leading-snug text-text-2 md:mt-5 md:text-xl">
              Тренажер англійських слів на десять хвилин на день
            </p>
            {/* On phones the header button is enough: the deck stays on the first screen. */}
            <div className="mt-8 hidden md:block">
              <AuthButton className={`bg-accent text-accent-ink hover:bg-accent-strong ${pill}`} mode="sign-up" size="bare" variant="bare">
                Хочу доступ
              </AuthButton>
            </div>
          </div>
          <Deck />
        </section>

        <WordPath />
        <Facts />

        <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-24">
          <div className="flex flex-col items-start gap-6 rounded-[2rem] bg-accent p-7 text-ink md:flex-row md:items-center md:justify-between md:p-12">
            <h2 className={`${display} max-w-2xl text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] md:text-[40px]`}>
              Почни з тесту на 5&nbsp;хвилин&nbsp;— далі слова приходять самі
            </h2>
            <AuthButton className={`bg-ink text-white hover:bg-black ${pill}`} mode="sign-up" size="bare" variant="bare">
              Хочу доступ
            </AuthButton>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-3 border-t border-line px-5 py-6 text-xs leading-5 text-muted md:flex-row md:items-center md:justify-between md:px-8">
        <Wordmark markClassName="size-6" />
        <p>
          Частотні списки{" "}
          <a className="underline underline-offset-4 hover:text-accent" href="https://www.newgeneralservicelist.com/" rel="noopener noreferrer" target="_blank">
            NGSL
          </a>{" "}
          (Browne, Culligan, Phillips), CC BY-SA 4.0
        </p>
      </footer>
      <AuthRoot />
    </div>
  );
}

const path = [
  { name: "Впізнати", tone: exerciseTone.recognize },
  { name: "Згадати", tone: exerciseTone.recall },
  { name: "Пропуск", tone: exerciseTone.recall },
  { name: "На слух", tone: exerciseTone.listen },
  { name: "Своє речення", tone: exerciseTone.speak },
  { name: "Вголос", tone: exerciseTone.speak },
];

function WordPath() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-24">
      <h2 className={`${display} max-w-2xl text-balance text-2xl font-semibold leading-tight tracking-[-0.02em] md:text-4xl`}>
        Кожне слово проходить шлях від «впізнаю» до «кажу сам»
      </h2>
      <ol className="-mx-5 mt-8 flex snap-x gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
        {path.map((step) => (
          <li
            key={step.name}
            className={`flex h-28 w-32 shrink-0 snap-start items-end rounded-3xl p-4 text-[15px] font-semibold text-ink md:w-auto ${step.tone}`}
          >
            {step.name}
          </li>
        ))}
      </ol>
      <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
        Наступна вправа відкривається, коли попередня вже тримається.
      </p>
    </section>
  );
}

/** Days between reviews of a word recalled correctly every time, by the scheduler practice uses. */
function reviewGaps(count: number) {
  const day = 86_400_000;
  let now = new Date("2026-01-05T09:00:00Z");
  let schedule = createStoredSchedule(now);
  const gaps: string[] = [];
  while (gaps.length < count) {
    schedule = scheduleReview("landing-sample", schedule, "good", now).schedule;
    if (schedule.state === "Review") gaps.push(formatInterval(new Date(0), new Date(schedule.scheduled_days * day)));
    now = new Date(schedule.due);
  }
  return gaps;
}

function Facts() {
  const gaps = reviewGaps(3);
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-24">
      <ul className="grid gap-px overflow-hidden rounded-[2rem] bg-line md:grid-cols-3">
        <Fact text="Відповідь видно тільки після спроби." title="Без підказок">
          <span aria-hidden="true" className="rounded-xl bg-surface-3 px-4 py-2 text-lg font-semibold text-accent-strong blur-[5px]">
            figure out
          </span>
        </Fact>
        <Fact text="Слово повертається, коли починає забуватися." title="Вчасно">
          <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
            {gaps.map((gap, position) => (
              <span key={gap} className="contents">
                {position > 0 ? <span aria-hidden="true" className="h-px w-3 bg-line-strong" /> : null}
                <span className="rounded-full bg-surface-4 px-3 py-1.5 text-text">{gap}</span>
              </span>
            ))}
          </span>
        </Fact>
        <Fact text="На Android — «Поділитися» з будь-якої програми, і AI сам заповнить картку." title="Свої слова">
          <span aria-hidden="true" className="inline-flex items-center gap-2 rounded-full bg-surface-4 px-4 py-2 text-sm font-semibold">
            <Share2 className="size-4 text-accent" />
            Memora
          </span>
        </Fact>
      </ul>
    </section>
  );
}

function Fact({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-6 bg-surface-1 p-6 md:p-8">
      <div className="flex h-12 items-center">{children}</div>
      <div>
        <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">{text}</p>
      </div>
    </li>
  );
}
