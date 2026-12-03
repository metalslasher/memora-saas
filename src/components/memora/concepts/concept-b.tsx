import { Wordmark } from "../brand";
import { AuthButton } from "../landing/auth-island";
import { Deck } from "./b-deck";

/**
 * Concept B, "Колода": the app's own dark ink, a hand of bright exercise
 * cards in the middle. Each colour is one exercise; the same colours map the
 * path a word takes further down the page.
 */
const display = "font-[family-name:var(--font-b-display)]";

const path = [
  { name: "Впізнати", tone: "bg-[#f6b54f]" },
  { name: "Згадати", tone: "bg-[#3ee0bf]" },
  { name: "Пропуск", tone: "bg-[#3ee0bf]" },
  { name: "На слух", tone: "bg-[#a99cff]" },
  { name: "Своє речення", tone: "bg-[#ff8a78]" },
  { name: "Вголос", tone: "bg-[#ff8a78]" },
];

export function ConceptB() {
  return (
    <div className="min-h-svh overflow-x-clip bg-[#06080c] text-[#edf2f9]">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <Wordmark markClassName="size-7" />
        <div className="flex items-center gap-1">
          <AuthButton hideWhenSignedIn mode="sign-in" size="sm" variant="ghost">
            Увійти
          </AuthButton>
          <AuthButton className="h-10 rounded-full bg-white px-4 text-sm text-[#06080c] hover:bg-[#3ee0bf]" mode="sign-up" size="bare" variant="bare">
            Хочу доступ
          </AuthButton>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-8 px-5 pb-16 pt-4 md:grid-cols-[1fr_auto] md:items-center md:gap-16 md:px-8 md:pb-28 md:pt-16">
          <div>
            <h1 className={`${display} text-[28px] font-semibold leading-[1.12] tracking-[-0.02em] text-balance md:text-[56px]`}>
              Слова, які ти скажеш, а не лише впізнаєш
            </h1>
            <p className="mt-5 hidden max-w-md text-lg leading-relaxed text-[#b9c4d2] md:block">
              Спершу згадуєш сам, а повтор приходить саме тоді, коли слово починає забуватися.
            </p>
          </div>
          <Deck />
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-28">
          <h2 className={`${display} max-w-2xl text-2xl font-semibold leading-tight tracking-[-0.02em] md:text-4xl`}>
            Кожне слово проходить шлях від «впізнаю» до «кажу сам»
          </h2>
          <ol className="-mx-5 mt-8 flex snap-x gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
            {path.map((step) => (
              <li
                key={step.name}
                className={`flex h-28 w-32 shrink-0 snap-start items-end rounded-3xl p-4 text-[15px] font-semibold text-[#06080c] md:w-auto ${step.tone}`}
              >
                {step.name}
              </li>
            ))}
          </ol>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#7d8a9c]">
            Наступна вправа відкривається, коли попередня вже тримається.
          </p>
        </section>

        <section className="mx-auto grid max-w-6xl gap-8 border-t border-white/10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-24">
          <h2 className={`${display} text-2xl font-semibold leading-tight tracking-[-0.02em] md:text-4xl`}>
            Слова приходять самі
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-[#b9c4d2]">
            Короткий тест визначає рівень — далі щодня нові слова саме для тебе. Свої додаєш через «Поділитися» з
            будь-якої програми.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20 md:px-8 md:pb-28">
          <div className="flex flex-col items-start gap-6 rounded-[2rem] bg-[#3ee0bf] p-7 text-[#06080c] md:flex-row md:items-center md:justify-between md:p-12">
            <p className={`${display} text-3xl font-semibold leading-tight tracking-[-0.02em] md:text-5xl`}>
              Десять хвилин на день
            </p>
            <AuthButton className="h-13 rounded-full bg-[#06080c] px-7 text-base text-white hover:bg-black" mode="sign-up" size="bare" variant="bare">
              Хочу доступ
            </AuthButton>
          </div>
        </section>
      </main>
    </div>
  );
}
