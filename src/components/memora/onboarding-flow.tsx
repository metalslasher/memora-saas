"use client";

import { BookOpen, Briefcase, Check, MessagesSquare, Plane, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { completeOnboardingAction } from "@/lib/memora/actions/program";
import { unwrap } from "@/lib/memora/actions/result";
import { DAILY_MINUTES_OPTIONS, newWordsPerDay } from "@/lib/memora/pace";
import { GOALS, goalLabels, type Goal } from "@/lib/memora/program";
import {
  answer,
  BANDS,
  buildChecks,
  cefrFromVocab,
  scoreTest,
  startTest,
  testProgress,
  type CheckItem,
  type TestResult,
  type TestState,
} from "@/lib/memora/vocab-test";
import { vocabTestPool } from "@/lib/memora/vocab-test-pool";
import { hardNavigate } from "./hard-navigate";
import { Button, ShellPanel, StatusBanner } from "./shared-ui";
import { formatError, plural } from "./utils";

type Step = "intro" | "test" | "check" | "result" | "goals" | "minutes";

/** Every step is one screen-high card on phones, its action at the bottom; a centred card on desktop. */
const panel = "flex flex-1 flex-col p-5 md:p-6 lg:min-h-[26rem] lg:flex-none";
const title = "font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] md:text-[26px]";
const bottom = "mt-auto pt-6";
const bigButton = "h-16 rounded-full px-6 text-base";

const goalIcons: Record<Goal, LucideIcon> = {
  general: BookOpen,
  work: Briefcase,
  travel: Plane,
  talk: MessagesSquare,
};

const goalHints: Record<Goal, string> = {
  general: "найчастотніші слова",
  work: "наради, листи, бізнес",
  travel: "аеропорт, готель, місто",
  talk: "живі фрази для розмови",
};

export function OnboardingFlow({
  initialGoals,
  initialMinutes,
  isRetake,
}: {
  initialGoals: Goal[];
  initialMinutes: number;
  isRetake: boolean;
}) {
  const [step, setStep] = useState<Step>("intro");
  const [test, setTest] = useState<TestState | null>(null);
  const [checks, setChecks] = useState<CheckItem[]>([]);
  const [checkAnswers, setCheckAnswers] = useState<Array<{ word: string; correct: boolean }>>([]);
  const [result, setResult] = useState<TestResult | null>(null);
  const [goals, setGoals] = useState<Goal[]>(initialGoals.length > 0 ? initialGoals : ["general"]);
  const [minutes, setMinutes] = useState(initialMinutes);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finishTest = useCallback((state: TestState) => {
    const items = buildChecks(state, vocabTestPool);
    if (items.length === 0) {
      setResult(scoreTest(state, []));
      setStep("result");
    } else {
      setChecks(items);
      setCheckAnswers([]);
      setStep("check");
    }
  }, []);

  const answerYesNo = useCallback(
    (yes: boolean) => {
      if (!test || test.done) return;
      const next = answer(test, yes, vocabTestPool);
      setTest(next);
      if (next.done) finishTest(next);
    },
    [test, finishTest],
  );

  const answerCheck = useCallback(
    (index: number | null) => {
      const item = checks[checkAnswers.length];
      if (!item || !test) return;
      const next = [...checkAnswers, { word: item.word, correct: index === item.answer }];
      setCheckAnswers(next);
      if (next.length === checks.length) {
        setResult(scoreTest(test, next));
        setStep("result");
      }
    },
    [checks, checkAnswers, test],
  );

  async function start() {
    setIsSaving(true);
    setError(null);
    try {
      unwrap(
        await completeOnboardingAction({
          test: test
            ? {
                answers: test.items.map((item, index) => ({ word: item.word, yes: test.answers[index] })),
                checks: checkAnswers,
              }
            : null,
          goals,
          dailyMinutes: minutes,
        }),
      );
      hardNavigate("/app");
    } catch (saveError) {
      setError(formatError(saveError));
      setIsSaving(false);
    }
  }

  const stepNumber = step === "goals" ? 2 : step === "minutes" ? 3 : 1;
  const progress =
    step === "test" && test
      ? testProgress(test) * 0.8
      : step === "check"
        ? 0.8 + (checkAnswers.length / Math.max(checks.length, 1)) * 0.2
        : step === "intro"
          ? 0
          : 1;

  return (
    <div className="fill-mobile mx-auto flex w-full max-w-xl flex-col lg:min-h-[calc(100dvh-5rem)] lg:justify-center">
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="shrink-0 font-medium text-text-2">
          Крок {stepNumber} з 3 · {stepNumber === 1 ? "рівень" : stepNumber === 2 ? "цілі" : "темп"}
        </span>
        {stepNumber === 1 ? (
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-1 flex-col lg:flex-none">
        {step === "intro" ? (
          <Intro
            isRetake={isRetake}
            onStart={() => {
              setTest(startTest(vocabTestPool));
              setStep("test");
            }}
            onSkip={() => {
              setTest(null);
              setStep("goals");
            }}
          />
        ) : null}
        {step === "test" && test ? <YesNo state={test} onAnswer={answerYesNo} /> : null}
        {step === "check" && checks[checkAnswers.length] ? (
          <MeaningCheck
            item={checks[checkAnswers.length]}
            position={checkAnswers.length + 1}
            total={checks.length}
            onAnswer={answerCheck}
          />
        ) : null}
        {step === "result" && result ? <Result result={result} onNext={() => setStep("goals")} /> : null}
        {step === "goals" ? (
          <Goals goals={goals} onChange={setGoals} onNext={() => setStep("minutes")} />
        ) : null}
        {step === "minutes" ? (
          <Minutes minutes={minutes} onChange={setMinutes} isSaving={isSaving} onStart={() => void start()} />
        ) : null}
        {error ? <StatusBanner className="mt-3" tone="error" message={error} /> : null}
      </div>
    </div>
  );
}

function Intro({ isRetake, onStart, onSkip }: { isRetake: boolean; onStart: () => void; onSkip: () => void }) {
  return (
    <ShellPanel className={panel}>
      <h1 className={title}>
        {isRetake ? "Перевіримо рівень ще раз" : "Спершу визначимо твій рівень"}
      </h1>
      <ul className="mt-4 space-y-2 text-[15px] leading-6 text-text-2">
        <li>• Бачиш англійське слово — відповідаєш, чи знаєш його. Близько 5 хвилин.</li>
        <li>• Деякі слова вигадані: якщо не впевнений — тисни «Не знаю».</li>
      </ul>
      <div className={`${bottom} flex flex-col gap-2`}>
        <Button className={bigButton} variant="primary" size="bare" onClick={onStart}>
          Почати тест
        </Button>
        <Button className="min-h-12 rounded-full px-5 py-2 text-[15px] leading-5" variant="ghost" size="bare" onClick={onSkip}>
          {isRetake ? "Без тесту — змінити цілі й темп" : "Пропустити — почати з найпоширеніших слів"}
        </Button>
      </div>
    </ShellPanel>
  );
}

function useKeys(handler: (key: string) => void) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(event.target.tagName)) return;
      handler(event.key);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [handler]);
}

function YesNo({ state, onAnswer }: { state: TestState; onAnswer: (yes: boolean) => void }) {
  const item = state.items[state.answers.length];
  useKeys(
    useCallback(
      (key: string) => {
        if (key === "ArrowLeft" || key === "n" || key === "т") onAnswer(false);
        if (key === "ArrowRight" || key === "y" || key === "н" || key === "Enter") onAnswer(true);
      },
      [onAnswer],
    ),
  );
  if (!item) return null;

  return (
    <ShellPanel className={panel}>
      <p className="text-center text-sm text-muted">Знаєш це слово?</p>
      <p
        className="font-display my-auto break-words py-10 text-center text-[40px] font-semibold leading-tight tracking-[-0.02em] md:text-5xl"
        data-testid="test-word"
        lang="en"
      >
        {item.word}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button className={bigButton} size="bare" onClick={() => onAnswer(false)}>
          Не знаю
        </Button>
        <Button className={bigButton} size="bare" variant="primary" onClick={() => onAnswer(true)}>
          Знаю
        </Button>
      </div>
      <p className="mt-3 hidden text-center text-xs text-faint md:block">← не знаю · знаю →</p>
    </ShellPanel>
  );
}

function MeaningCheck({
  item,
  position,
  total,
  onAnswer,
}: {
  item: CheckItem;
  position: number;
  total: number;
  onAnswer: (index: number | null) => void;
}) {
  return (
    <ShellPanel className={panel}>
      <p className="text-center text-sm text-muted">
        Перевірка {position} з {total} · що означає слово?
      </p>
      <p className="font-display my-auto break-words py-8 text-center text-[36px] font-semibold leading-tight tracking-[-0.02em] md:text-[44px]" lang="en">
        {item.word}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {item.options.map((option, index) => (
          <Button key={`${item.word}-${option}`} className="min-h-14 rounded-full px-5 py-2 text-[15px] leading-5" size="bare" onClick={() => onAnswer(index)}>
            {option}
          </Button>
        ))}
      </div>
      <Button className="mt-2 h-12 w-full rounded-full text-[15px]" size="bare" variant="ghost" onClick={() => onAnswer(null)}>
        Не знаю
      </Button>
    </ShellPanel>
  );
}

function Result({ result, onNext }: { result: TestResult; onNext: () => void }) {
  const level = cefrFromVocab(result.vocab);
  return (
    <ShellPanel className={panel}>
      <p className="text-sm text-muted">Твій пасивний словник</p>
      <p className="font-display mt-2 text-[32px] font-semibold leading-tight tracking-[-0.02em]" data-testid="test-vocab">
        ≈ {result.vocab.toLocaleString("uk-UA")} слів
        <span className="ml-2 align-middle text-base font-medium text-accent">рівень ≈ {level}</span>
      </p>
      <div className="mt-6 flex flex-1 flex-col" aria-label="Скільки слів знаєш у кожній тисячі">
        <div className="flex min-h-20 flex-1 items-end gap-1 lg:h-32 lg:flex-none">
          {Array.from({ length: BANDS }, (_, index) => {
            const share = result.bands[index] ?? 0;
            return (
              <div key={index} className="flex h-full flex-1 flex-col justify-end rounded bg-surface-3">
                <div
                  className="rounded bg-gradient-to-t from-accent/70 to-accent"
                  style={{ height: `${Math.max(3, Math.round(share * 100))}%` }}
                  title={`${index + 1}-а тисяча: ${Math.round(share * 100)}%`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1 flex gap-1 text-center font-mono text-[10px] text-faint">
          {Array.from({ length: BANDS }, (_, index) => (
            <span key={index} className="flex-1">
              {index + 1}k
            </span>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-text-2">
        Стовпчики — яка частка кожної тисячі найчастотніших слів тобі знайома.
      </p>
      <Button className={`mt-6 w-full ${bigButton}`} variant="primary" size="bare" onClick={onNext}>
        Далі
      </Button>
    </ShellPanel>
  );
}

function Goals({ goals, onChange, onNext }: { goals: Goal[]; onChange: (goals: Goal[]) => void; onNext: () => void }) {
  return (
    <ShellPanel className={panel}>
      <h1 className={title}>Для чого тобі англійська?</h1>
      <p className="mt-1 text-sm text-muted">Можна кілька.</p>
      <GoalPicker className="mt-5 [&>button]:min-h-24 [&>button]:p-4" goals={goals} onChange={onChange} />
      <div className={bottom}>
      <Button className={`${bigButton} w-full`} variant="primary" size="bare" disabled={goals.length === 0} onClick={onNext}>
        Далі
      </Button>
      </div>
    </ShellPanel>
  );
}

export function GoalPicker({
  goals,
  onChange,
  className = "",
  disabled = false,
}: {
  goals: Goal[];
  onChange: (goals: Goal[]) => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`}>
      {GOALS.map((goal) => {
        const Icon = goalIcons[goal];
        const selected = goals.includes(goal);
        return (
          <button
            key={goal}
            aria-pressed={selected}
            className={`flex items-start gap-2.5 rounded-field border p-3 text-left transition disabled:opacity-60 ${
              selected
                ? "border-accent/70 bg-accent-soft text-text"
                : "border-line-strong bg-surface-3/40 text-text-2 hover:border-accent/40"
            }`}
            disabled={disabled}
            onClick={() => onChange(selected ? goals.filter((item) => item !== goal) : GOALS.filter((item) => item === goal || goals.includes(item)))}
            type="button"
          >
            <Icon className={`mt-0.5 size-4 shrink-0 ${selected ? "text-accent" : "text-muted"}`} />
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-sm font-semibold">
                {goalLabels[goal]}
                {selected ? <Check className="size-3.5 text-accent" /> : null}
              </span>
              <span className="block text-xs leading-5 text-muted">{goalHints[goal]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Minutes({
  minutes,
  onChange,
  isSaving,
  onStart,
}: {
  minutes: number;
  onChange: (minutes: number) => void;
  isSaving: boolean;
  onStart: () => void;
}) {
  return (
    <ShellPanel className={panel}>
      <h1 className={title}>Скільки часу на день?</h1>
      <div aria-label="Хвилин на день" className="mt-5 grid gap-2" role="radiogroup">
        {DAILY_MINUTES_OPTIONS.map((value) => {
          const selected = value === minutes;
          return (
            <button
              key={value}
              aria-checked={selected}
              className={`flex h-14 items-center justify-between gap-3 rounded-field border px-4 text-left transition ${
                selected ? "border-accent/70 bg-accent-soft" : "border-line-strong bg-surface-3/40 hover:border-accent/40"
              }`}
              onClick={() => onChange(value)}
              role="radio"
              type="button"
            >
              <span className="font-display text-lg font-semibold">{value} хв</span>
              <span className={`text-sm ${selected ? "text-text-2" : "text-muted"}`}>
                ≈ {plural(newWordsPerDay(value, 0), ["нове слово", "нові слова", "нових слів"])}
              </span>
            </button>
          );
        })}
      </div>
      <div className={bottom}>
      <Button className={`${bigButton} w-full`} variant="primary" size="bare" isLoading={isSaving} onClick={onStart}>
        {isSaving ? "Готуємо слова…" : "Почати"}
      </Button>
      </div>
    </ShellPanel>
  );
}
