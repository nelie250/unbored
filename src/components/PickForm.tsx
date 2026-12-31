"use client";

import {
  useId,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { CheckIcon } from "@/components/Icons";
import { MoodFace, type Face } from "@/components/MoodFace";
import { primaryActionClasses } from "@/components/ui";
import { filtersToQueryString } from "@/lib/pickParams";
import type { PickerFilters } from "@/lib/picker";
import {
  BUDGETS,
  MOODS,
  SOCIALS,
  TIME_SLOTS,
  type Budget,
  type Category,
  type Mood,
  type Social,
  type TimeSlot,
} from "@/types/activity";

interface Option<T extends string | number> {
  value: T;
  label: string;
  face?: Face;
}

const MOOD_LABELS: Record<Mood, string> = {
  bored: "Bored",
  tired: "Tired",
  motivated: "Motivated",
  adventurous: "Adventurous",
  lonely: "Lonely",
};

type SocialChoice = Exclude<Social, "either">;

const SOCIAL_LABELS: Record<SocialChoice, string> = {
  alone: "Alone",
  "with-people": "With people",
};

const BUDGET_LABELS: Record<Budget, string> = {
  free: "Free",
  low: "Low cost",
};

const MOOD_OPTIONS: Option<Mood>[] = MOODS.map((value) => ({
  value,
  label: MOOD_LABELS[value],
  face: value,
}));

const TIME_OPTIONS: Option<TimeSlot>[] = TIME_SLOTS.map((value) => ({
  value,
  label: `${value} min`,
}));

/** "either" matches the same activities as "Any", so it is not offered twice. */
const SOCIAL_OPTIONS: Option<SocialChoice>[] = SOCIALS.filter(
  (value) => value !== "either",
).map((value) => ({
  value,
  label: SOCIAL_LABELS[value],
}));

const BUDGET_OPTIONS: Option<Budget>[] = BUDGETS.map((value) => ({
  value,
  label: BUDGET_LABELS[value],
}));

interface QuestionProps<T extends string | number> {
  name: keyof PickerFilters;
  legend: string;
  options: readonly Option<T>[];
  /** The chosen value; undefined means "Any". */
  value: T | undefined;
  onSelect: (value: T | undefined) => void;
  /** Grid columns for the bar, including the "Any" option. */
  columnsClass: string;
  /** Panel colour, borrowed from the activity categories. */
  tone: Category;
  /** Shows a face for "Any" too, when the other options have one. */
  anyFace?: Face;
}

/**
 * One question as a panel of radio options, starting with "Any": a coloured one
 * with a bar on phones, a plain one with separate options on a desktop.
 */
function Question<T extends string | number>({
  name,
  legend,
  options,
  value,
  onSelect,
  columnsClass,
  tone,
  anyFace,
}: QuestionProps<T>) {
  const choices: { value: T | undefined; label: string; face?: Face }[] = [
    { value: undefined, label: "Any", face: anyFace },
    ...options,
  ];

  return (
    <fieldset
      data-tone={tone}
      className="tone-card tone-below-lg min-w-0 rounded-3xl bg-tone p-4 lg:border lg:border-line lg:bg-surface lg:p-5"
    >
      {/* Floating keeps the legend inside the panel instead of on its edge. */}
      <legend className="float-left mb-3 w-full px-1 text-base font-bold text-ink">
        {legend}
      </legend>
      <div
        className={`clear-both grid rounded-3xl bg-chip p-1 lg:gap-2 lg:bg-transparent lg:p-0 ${columnsClass}`}
      >
        {choices.map((choice) => {
          // Styled with :checked, so a tap shows even before the page's
          // JavaScript is ready. A real answer is solid and "Any" is white;
          // both also get a dark border and a check, so that the choice never
          // depends on the fill alone.
          // The focus ring is light outside and dark inside, because it has to
          // show on both, and inset, because the options touch each other.
          const checkedClasses =
            choice.value === undefined
              ? "peer-checked:bg-surface peer-checked:text-ink lg:peer-checked:bg-art-paper lg:peer-checked:text-tone-ink"
              : "peer-checked:bg-primary peer-checked:text-on-accent";
          return (
            <label key={choice.label} className="group block cursor-pointer">
              <input
                type="radio"
                name={name}
                value={choice.value ?? "any"}
                checked={choice.value === value}
                onChange={() => onSelect(choice.value)}
                // On phones, keeps the focused answer above the sticky button.
                className="peer sr-only max-sm:scroll-mb-44"
              />
              <span
                className={`relative flex min-h-11 w-full flex-col items-center justify-center gap-1 border-2 border-transparent px-0.5 text-center text-sm font-medium text-muted transition-colors duration-150 peer-checked:border-ink peer-checked:font-semibold peer-focus-visible:ring-4 peer-focus-visible:inset-ring-2 peer-focus-visible:ring-focus peer-focus-visible:inset-ring-surface peer-focus-visible:outline-none peer-focus-visible:ring-inset peer-not-checked:hover:text-ink motion-reduce:transition-none max-[22rem]:tracking-tighter lg:rounded-xl lg:text-ink lg:not-peer-checked:bg-chip ${checkedClasses} ${choice.face ? "rounded-2xl py-1.5" : "rounded-full"}`}
              >
                {choice.face ? (
                  <MoodFace
                    face={choice.face}
                    className="h-10 w-10 transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6 group-has-checked:scale-110 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
                  />
                ) : null}
                <span
                  className={
                    typeof choice.value === "number"
                      ? "whitespace-nowrap"
                      : undefined
                  }
                >
                  {choice.label}
                </span>
                {/* On the corner, clear of the words, so nothing moves. */}
                <CheckIcon
                  data-check
                  strokeWidth={4}
                  className="absolute -top-2 -right-1.5 hidden h-5 w-5 rounded-full border-2 border-ink bg-surface p-0.5 text-ink group-has-checked:block"
                />
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** "Feeling: Any" and so on, beside the questions on a desktop. */
function AnswerSummary({ answers }: { answers: PickerFilters }) {
  const { mood, time, social, budget } = answers;
  const rows = [
    ["Feeling", mood && MOOD_LABELS[mood]],
    ["Time", time && `${time} min`],
    ["People", social && social !== "either" && SOCIAL_LABELS[social]],
    ["Budget", budget && BUDGET_LABELS[budget]],
  ] as const;
  return (
    <div className="hidden flex-col gap-2 lg:flex">
      <p className="text-lg font-bold tracking-tight text-ink">Your answers</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1 text-base">
        {rows.map(([question, answer]) => (
          <div key={question} className="contents">
            <dt className="text-muted">{question}</dt>
            <dd className="font-semibold text-ink">{answer || "Any"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export interface PickFormProps {
  /** Answers the form starts with (from the URL). */
  initialFilters: PickerFilters;
  onSubmit: (filters: PickerFilters) => void;
  formRef?: RefObject<HTMLFormElement | null>;
  /** The suggested activity, under the button. */
  children: ReactNode;
}

/**
 * The questions, then the button and what it finds. From `lg` up those two are
 * a panel beside the questions, which also lists the answers.
 */
export function PickForm({
  initialFilters,
  onSubmit,
  formRef,
  children,
}: PickFormProps) {
  const formId = useId();
  const [answers, setAnswers] = useState<PickerFilters>(initialFilters);

  // A new address, such as with the back button, brings its own answers.
  const urlKey = filtersToQueryString(initialFilters);
  const [shownKey, setShownKey] = useState(urlKey);
  if (urlKey !== shownKey) {
    setShownKey(urlKey);
    setAnswers(initialFilters);
  }

  function selectAnswer<T extends keyof PickerFilters>(
    name: T,
    value: PickerFilters[T],
  ) {
    setAnswers((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(answers);
  }

  return (
    <>
      <form
        id={formId}
        ref={formRef}
        action="/pick"
        method="get"
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 lg:gap-4"
      >
        <Question
          name="mood"
          tone="create"
          anyFace="any"
          legend="How are you feeling?"
          options={MOOD_OPTIONS}
          value={answers.mood}
          onSelect={(value) => selectAnswer("mood", value)}
          columnsClass="grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6"
        />
        <Question
          name="time"
          tone="learn"
          legend="How much time do you have?"
          options={TIME_OPTIONS}
          value={answers.time}
          onSelect={(value) => selectAnswer("time", value)}
          columnsClass="grid-cols-3 sm:grid-cols-6"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4 xl:grid-cols-2">
          <Question
            name="social"
            tone="move"
            legend="Alone or with people?"
            options={SOCIAL_OPTIONS}
            value={answers.social === "either" ? undefined : answers.social}
            onSelect={(value) => selectAnswer("social", value)}
            columnsClass="grid-cols-3"
          />
          <Question
            name="budget"
            tone="relax"
            legend="What is your budget?"
            options={BUDGET_OPTIONS}
            value={answers.budget}
            onSelect={(value) => selectAnswer("budget", value)}
            columnsClass="grid-cols-3"
          />
        </div>
      </form>

      <div className="contents lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-5">
        <AnswerSummary answers={answers} />
        {/* On phones the questions scroll away under this strip. The fade above
            it is as high as the space there, so at the end it covers nothing. */}
        <div className="sticky bottom-(--tab-bar) z-20 -mx-4 -mt-2 bg-canvas px-4 pt-1 pb-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-canvas before:to-transparent sm:static sm:mx-0 sm:-mt-5 sm:bg-transparent sm:p-0 sm:before:hidden lg:mt-0">
          <button
            type="submit"
            form={formId}
            className={`${primaryActionClasses} w-full`}
          >
            Pick for me
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
