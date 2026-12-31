"use client";

import {
  useId,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { ChoiceChip } from "@/components/ChoiceChip";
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
      className="tone-card tone-below-lg min-w-0 rounded-[20px] border-[2.5px] border-outline bg-tone px-3 pt-1.5 pb-1.5 shadow-card max-sm:shadow-hard-sm sm:p-4 sm:max-lg:px-3 lg:bg-surface lg:p-5 tall:pt-2.5 tall:pb-3"
    >
      {/* Floating keeps the legend inside the panel instead of on its edge. */}
      <legend className="float-left mb-1 flex w-full items-center gap-1.5 font-display text-base leading-6 font-extrabold tracking-tight text-ink sm:mb-3 sm:gap-2.5 sm:text-xl">
        <span
          aria-hidden="true"
          className="shrink-0 sm:flex sm:h-8 sm:w-8 sm:items-center sm:justify-center sm:rounded-[10px] sm:border-2 sm:border-outline sm:bg-art-paper sm:font-mono sm:text-base sm:tracking-normal sm:text-tone-ink lg:bg-tone"
        >
          {number}
          <span className="sm:hidden">.</span>
        </span>
        {legend}
      </legend>
      <div className="clear-both grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-x-2 sm:gap-y-2.5">
        {choices.map((choice) => (
          <ChoiceChip
            key={choice.label}
            name={name}
            value={choice.value ?? "any"}
            label={choice.label}
            phone={anyFace ? "tile" : "pill"}
            checked={choice.value === value}
            onSelect={() => onSelect(choice.value)}
            // On phones, keeps the focused answer above the sticky button.
            inputClassName="max-sm:scroll-mb-44"
          >
            {choice.face ? (
              <MoodFace
                face={choice.face}
                className={`h-10 w-10 rounded-full max-sm:ring-2 max-sm:ring-tone-ink sm:-ml-1 sm:h-7 sm:w-7 ${choice.value === undefined ? "ring-2 ring-tone-ink" : ""}`}
              />
            ) : null}
          </ChoiceChip>
        ))}
      </div>
    </fieldset>
  );
}

/** Each question in a word, with its answer if there is one. */
function answerRows({ mood, time, social, budget }: PickerFilters) {
  return [
    ["Feeling", mood && MOOD_LABELS[mood]],
    ["Time", time && `${time} min`],
    ["People", social && social !== "either" && SOCIAL_LABELS[social]],
    ["Budget", budget && BUDGET_LABELS[budget]],
  ] as const;
}

/**
 * "Any · 15 min · Any · Free", beside the button on phones. It always has room
 * for two lines, so that the bar never grows over the last question.
 */
function OrderLine({ answers }: { answers: PickerFilters }) {
  return (
    <div className="flex min-h-12 min-w-0 flex-1 flex-col justify-center font-mono text-xs leading-4 font-bold text-muted uppercase sm:hidden">
      <p className="text-ink">Your order</p>
      <p className="flex flex-wrap gap-x-1">
        {answerRows(answers).map(([question, answer], index) => (
          <span key={question} className="whitespace-nowrap">
            {answer || "Any"}
            {index < 3 ? " ·" : null}
          </span>
        ))}
      </p>
    </div>
  );
}

/** "Feeling: Any" and so on, on the receipt beside the questions on a desktop. */
function AnswerSummary({ answers }: { answers: PickerFilters }) {
  return (
    <div className="hidden font-mono text-sm font-bold uppercase lg:block">
      <p className="pb-1 tracking-widest text-ink">Your answers</p>
      <dl>
        {answerRows(answers).map(([question, answer]) => (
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
        className="flex flex-col gap-2 sm:gap-4 tall:gap-3"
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
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-1 xl:grid-cols-2 tall:gap-3">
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
          {/* On phones the questions scroll away under this strip, which has
              the order on it as well. */}
          <div
            data-strip
            className="sticky bottom-[calc(var(--tab-bar)-1px)] z-20 -mx-4 bg-canvas px-4 pt-1 pb-2.5 sm:static sm:mx-0 sm:-mt-3 sm:bg-transparent sm:p-0 lg:mt-0"
          >
            <div className="flex items-center gap-3 rounded-2xl border-[2.5px] border-outline bg-surface py-1 pr-2 pl-3 shadow-card sm:contents">
              <OrderLine answers={answers} />
              <button
                type="submit"
                form={formId}
                className={`${primaryActionClasses} max-sm:min-h-11 max-sm:shrink-0 max-sm:rounded-full max-sm:px-4 max-sm:whitespace-nowrap sm:w-full`}
              >
                Pick for me
              </button>
            </div>
          </div>
        </div>
        {children}
      </div>
    </>
  );
}
