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
  /** Its place in the list, from 1. */
  number: number;
  /** Panel colour, borrowed from the activity categories. */
  tone: Category;
  /** Shows a face for "Any" too, when the other options have one. */
  anyFace?: Face;
}

/**
 * One question as a panel of radio chips, starting with "Any": a coloured panel
 * on phones, a plain one on a desktop.
 */
function Question<T extends string | number>({
  name,
  legend,
  options,
  value,
  onSelect,
  number,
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
      className="tone-card tone-below-lg min-w-0 rounded-[20px] border-[2.5px] border-outline bg-tone p-4 shadow-card sm:max-lg:px-3 lg:bg-surface lg:p-5"
    >
      {/* Floating keeps the legend inside the panel instead of on its edge. */}
      <legend className="float-left mb-3 flex w-full items-center gap-2.5 font-display text-lg leading-6 font-extrabold tracking-tight text-ink sm:text-xl">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border-2 border-outline bg-art-paper font-mono text-base tracking-normal text-tone-ink lg:bg-tone"
        >
          {number}
        </span>
        {legend}
      </legend>
      <div className="clear-both flex flex-wrap gap-x-2 gap-y-2.5">
        {choices.map((choice) => (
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
            {/* Styled with :checked, so a tap shows even before the page's
                JavaScript is ready. The check, the shadow and the tilt keep
                the choice from depending on the fill alone. */}
            <span className="relative flex min-h-11 items-center gap-2 rounded-full border-[2.5px] border-edge bg-surface px-3 text-base font-medium whitespace-nowrap text-ink transition-transform duration-150 peer-checked:-rotate-2 peer-checked:bg-action peer-checked:font-extrabold peer-checked:text-on-action peer-checked:shadow-hard-sm peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas peer-focus-visible:outline-none peer-not-checked:hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:peer-not-checked:hover:translate-y-0">
              {choice.face ? (
                <MoodFace
                  face={choice.face}
                  className={`-ml-1 h-7 w-7 rounded-full ${choice.value === undefined ? "ring-2 ring-tone-ink" : ""}`}
                />
              ) : null}
              {/* The hidden copy is as wide as the bold text, so choosing an
                  answer does not move the others. */}
              <span
                data-label={choice.label}
                className="grid justify-items-center after:invisible after:h-0 after:overflow-hidden after:font-extrabold after:content-[attr(data-label)]"
              >
                {choice.label}
              </span>
              {/* On the corner, clear of the words. */}
              <CheckIcon
                data-check
                strokeWidth={4}
                className="absolute -top-2 -right-1.5 hidden h-5 w-5 rounded-full border-2 border-tone-ink bg-art-paper p-0.5 text-tone-ink group-has-checked:block"
              />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** "Feeling: Any" and so on, on the receipt beside the questions on a desktop. */
function AnswerSummary({ answers }: { answers: PickerFilters }) {
  const { mood, time, social, budget } = answers;
  const rows = [
    ["Feeling", mood && MOOD_LABELS[mood]],
    ["Time", time && `${time} min`],
    ["People", social && social !== "either" && SOCIAL_LABELS[social]],
    ["Budget", budget && BUDGET_LABELS[budget]],
  ] as const;
  return (
    <div className="hidden font-mono text-sm font-bold uppercase lg:block">
      <p className="pb-1 tracking-widest text-ink">Your answers</p>
      <dl>
        {rows.map(([question, answer]) => (
          <div
            key={question}
            className="flex justify-between gap-4 border-t-2 border-dashed border-line py-1 last:border-b-2"
          >
            <dt className="text-muted">{question}</dt>
            <dd className="text-ink">{answer || "Any"}</dd>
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
 * beside the questions, with the button on a receipt that lists the answers.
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
        className="flex flex-col gap-4"
      >
        <Question
          name="mood"
          number={1}
          tone="create"
          anyFace="any"
          legend="How are you feeling?"
          options={MOOD_OPTIONS}
          value={answers.mood}
          onSelect={(value) => selectAnswer("mood", value)}
        />
        <Question
          name="time"
          number={2}
          tone="learn"
          legend="How much time do you have?"
          options={TIME_OPTIONS}
          value={answers.time}
          onSelect={(value) => selectAnswer("time", value)}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <Question
            name="social"
            number={3}
            tone="move"
            legend="Alone or with people?"
            options={SOCIAL_OPTIONS}
            value={answers.social === "either" ? undefined : answers.social}
            onSelect={(value) => selectAnswer("social", value)}
          />
          <Question
            name="budget"
            number={4}
            tone="relax"
            legend="What is your budget?"
            options={BUDGET_OPTIONS}
            value={answers.budget}
            onSelect={(value) => selectAnswer("budget", value)}
          />
        </div>
      </form>

      <div className="contents lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-5">
        <div className="contents lg:flex lg:rotate-1 lg:flex-col lg:gap-3 lg:rounded-lg lg:border-[2.5px] lg:border-outline lg:bg-surface lg:p-4 lg:shadow-lift">
          <AnswerSummary answers={answers} />
          {/* On phones the questions scroll away under this strip. */}
          <div className="sticky bottom-[calc(var(--tab-bar)-1px)] z-20 -mx-4 -mt-2 border-t-[2.5px] border-outline bg-canvas px-4 py-2 sm:static sm:mx-0 sm:-mt-3 sm:border-0 sm:bg-transparent sm:p-0 lg:mt-0">
            <button
              type="submit"
              form={formId}
              className={`${primaryActionClasses} w-full`}
            >
              Pick for me
            </button>
          </div>
        </div>
        {children}
      </div>
    </>
  );
}
