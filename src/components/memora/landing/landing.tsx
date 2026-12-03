import { ArrowRight, Bell, Mic, Share2, Volume2 } from "lucide-react";
import { createStoredSchedule, formatInterval, scheduleReview } from "@/lib/memora/scheduler";
import { Wordmark } from "../brand";
import { AuthButton, AuthRoot } from "./auth-island";
import { Deck } from "./deck";
import { exerciseTone } from "./deck-script";
import "./landing.css";

/**
 * The landing page: static, dark like the app and built from the same tokens.
 * The hero is a hand of exercise cards that plays itself; below, the path one
 * word takes, four facts and one call to action. Every claim describes what the
 * app does today (docs/product.md).
 */
const wrap = "mx-auto w-full max-w-6xl px-5 md:px-8";
const h2 = "font-display text-balance text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] md:text-[40px]";
const pill = "h-13 rounded-full px-7 text-base";

export function Landing() {
  return (
    <div className="min-h-svh overflow-x-clip bg-ink text-text">
      <header className="landing-header sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
        <div className={`${wrap} flex h-14 items-center justify-between md:h-16`}>
          <Wordmark markClassName="size-7" />
          <div className="flex items-center gap-1">
            <AuthButton hideWhenSignedIn mode="sign-in" size="sm" variant="ghost">
              Увійти
            </AuthButton>
            <AuthButton className="h-10 rounded-full bg-accent px-4 text-sm text-accent-ink hover:bg-accent-strong" mode="sign-up" size="bare" variant="bare">
              Хочу доступ
            </AuthButton>
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-24 pb-20 md:gap-40 md:pb-28">
        <section className={`${wrap} grid gap-8 pt-4 md:grid-cols-[1fr_auto] md:items-center md:gap-16 md:pt-16`}>
          <div>
            <h1 className="font-display text-balance text-[28px] font-semibold leading-[1.12] tracking-[-0.02em] md:text-[56px]">
              Слова, які ти скажеш, а не лише впізнаєш
            </h1>
            <p className="mt-4 text-[17px] leading-snug text-text-2 md:mt-6 md:text-xl">
              Тренажер англійських слів на десять хвилин на день
            </p>
            {/* On phones the sticky header button is enough: the deck stays on the first screen. */}
            <div className="mt-10 hidden md:block">
              <AuthButton className={`bg-accent text-accent-ink hover:bg-accent-strong ${pill}`} mode="sign-up" size="bare" variant="bare">
                Хочу доступ
              </AuthButton>
            </div>
          </div>
          <Deck />
        </section>

        <WordPath />
        <Facts />

        <section className={wrap}>
          <div className="flex flex-col items-start gap-8 rounded-card bg-accent px-6 py-10 text-ink md:flex-row md:items-center md:justify-between md:p-14">
            <h2 className={`${h2} max-w-2xl`}>Почни з тесту на 5&nbsp;хвилин&nbsp;— далі слова приходять самі</h2>
            <AuthButton className={`bg-ink text-white hover:bg-black ${pill}`} mode="sign-up" size="bare" variant="bare">
              Хочу доступ
            </AuthButton>
          </div>
        </section>
      </main>

      <footer className={wrap}>
        <div className="flex flex-col gap-3 border-t border-line py-8 text-xs leading-5 text-muted md:flex-row md:items-center md:justify-between">
        <Wordmark markClassName="size-6" />
        <p>
          Частотні списки{" "}
          <a className="underline underline-offset-4 hover:text-accent" href="https://www.newgeneralservicelist.com/" rel="noopener noreferrer" target="_blank">
            NGSL
          </a>{" "}
          (Browne, Culligan, Phillips), CC BY-SA 4.0
        </p>
        </div>
      </footer>
      <AuthRoot />
    </div>
  );
}

const En = ({ children }: { children: React.ReactNode }) => (
  <span className="font-medium text-text" lang="en">
    {children}
  </span>
);
const To = () => <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-faint" />;
const Hidden = ({ children }: { children: string }) => <span className="sr-only">{children}</span>;

/** One word, figure out, through the six exercises: what each one asks of it. */
const path = [
  { name: "Впізнати", tone: exerciseTone.recognize, example: <><En>figure out</En><To />розібратися</> },
  { name: "Згадати", tone: exerciseTone.recall, example: <>розібратися<To /><En>figure out</En></> },
  {
    name: "Пропуск",
    tone: exerciseTone.recall,
    example: (
      <En>
        I finally <span aria-hidden="true" className="inline-block w-14 border-b-2 border-current align-baseline opacity-50" />
        <Hidden>…</Hidden> it out.
      </En>
    ),
  },
  { name: "На слух", tone: exerciseTone.listen, example: <><Volume2 aria-hidden="true" className="size-4 shrink-0" />
        <Hidden>Чуєш:</Hidden><To /><En>figure out</En></> },
  { name: "Своє речення", tone: exerciseTone.speak, example: <En>I can&apos;t figure out this map.</En> },
  { name: "Вголос", tone: exerciseTone.speak, example: <><Mic aria-hidden="true" className="size-4 shrink-0" />
        <Hidden>Кажеш:</Hidden><En>So I finally figured it out.</En></> },
];

function WordPath() {
  return (
    <section className={`${wrap} grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16`}>
      <div className="md:sticky md:top-32 md:self-start">
        <h2 className={h2}>Кожне слово проходить шлях від «впізнаю» до «кажу сам»</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted md:mt-6 md:text-base">
          Наступна вправа відкривається, коли попередня вже тримається.
        </p>
      </div>
      <ol className="word-path relative flex flex-col gap-7 md:gap-11">
        {path.map((step, position) => (
          <li key={step.name} className="word-path-step relative flex items-start gap-4">
            <span className={`word-path-node font-display relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-ink md:size-12 md:text-base ${step.tone}`}>
              {position + 1}
            </span>
            <div className="min-w-0 pt-0.5 md:pt-1">
              <h3 className="text-[17px] font-semibold leading-6 md:text-xl">{step.name}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-6 text-text-2 md:mt-1.5 md:text-[17px]">{step.example}</p>
            </div>
          </li>
        ))}
      </ol>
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
    <section className={wrap}>
      <ul className="grid gap-px overflow-hidden rounded-card bg-line md:grid-cols-2">
        <Fact text="Відповідь видно тільки після спроби." title="Без підказок">
          <span aria-hidden="true" className="rounded-full bg-surface-3 px-4 py-2 text-lg font-semibold text-accent-strong blur-[5px]">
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
        <Fact text="Сповіщення у твої години, якщо ціль дня ще не виконана." title="Нагадає">
          <span aria-hidden="true" className="inline-flex items-center gap-2 rounded-full bg-surface-4 px-4 py-2 text-sm">
            <Bell className="size-4 text-accent" />
            <span className="font-semibold">Сьогодні чекає 12 слів</span>
          </span>
        </Fact>
      </ul>
    </section>
  );
}

function Fact({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-8 bg-surface-1 px-6 py-8 md:p-10">
      <div className="flex h-12 items-center">{children}</div>
      <div>
        <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{text}</p>
      </div>
    </li>
  );
}
