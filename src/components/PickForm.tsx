"use client";

import { useState, type FormEvent, type RefObject } from "react";

import { SparklesIcon } from "@/components/Icons";
import type { PickerFilters } from "@/lib/picker";
import {
  BUDGETS,
  MOODS,
  SOCIALS,
  TIME_SLOTS,
  type Budget,
  type Mood,
  type Social,
  type TimeSlot,
} from "@/types/activity";

interface Option<T extends string | number> {
  value: T;
  label: string;
}

const MOOD_LABELS: Record<Mood, string> = {
  bored: "Bored",
  tired: "Tired",
  motivated: "Motivated",
  adventurous: "Adventurous",
  lonely: "Lonely",
};

const SOCIAL_LABELS: Record<Social, string> = {
  alone: "Alone",
  "with-people": "With people",
  either: "Either",
};

const BUDGET_LABELS: Record<Budget, string> = {
  free: "Free",
  low: "Low cost",
};

const MOOD_OPTIONS: Option<Mood>[] = MOODS.map((value) => ({
  value,
  label: MOOD_LABELS[value],
}));

const TIME_OPTIONS: Option<TimeSlot>[] = TIME_SLOTS.map((value) => ({
  value,
  label: `${value} min`,
}));

const SOCIAL_OPTIONS: Option<Social>[] = SOCIALS.map((value) => ({
  value,
  label: SOCIAL_LABELS[value],
}));

const BUDGET_OPTIONS: Option<Budget>[] = BUDGETS.map((value) => ({
  value,
  label: BUDGET_LABELS[value],
}));

interface ChipProps {
  name: keyof PickerFilters;
  value: string;
  label: string;
  checked: boolean;
  onSelect: () => void;
}

function Chip({ name, value, label, checked, onSelect }: ChipProps) {
  return (
    <label className="cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="peer sr-only"
      />
      <span className="inline-flex min-h-11 items-center rounded-full border border-stone-300 bg-stone-50 px-4 text-sm font-medium text-stone-800 transition-all duration-150 peer-checked:border-teal-700 peer-checked:bg-teal-700 peer-checked:text-white peer-checked:shadow-md peer-checked:shadow-teal-800/20 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-700 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-white hover:border-stone-400 hover:bg-stone-100 motion-reduce:transition-none">
        {label}
      </span>
    </label>
  );
}

const chipGroupClasses = "flex flex-wrap gap-2";
const legendClasses = "mb-3 text-base font-semibold text-stone-900";

export interface PickFormProps {
  /** Answers the form starts with (from the URL). */
  initialFilters: PickerFilters;
  onSubmit: (filters: PickerFilters) => void;
  formRef?: RefObject<HTMLFormElement | null>;
}

export function PickForm({ initialFilters, onSubmit, formRef }: PickFormProps) {
  const [answers, setAnswers] = useState<PickerFilters>(initialFilters);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(answers);
  }

  return (
    <form
      ref={formRef}
      action="/pick"
      method="get"
      onSubmit={handleSubmit}
      className="flex flex-col gap-6 rounded-3xl border border-white/70 bg-white/85 p-5 shadow-xl ring-1 shadow-stone-900/[0.06] ring-stone-900/[0.03] backdrop-blur-sm sm:p-6"
    >
      <fieldset className="min-w-0">
        <legend className={legendClasses}>How are you feeling?</legend>
        <div className={chipGroupClasses}>
          <Chip
            name="mood"
            value="any"
            label="Any"
            checked={answers.mood === undefined}
            onSelect={() =>
              setAnswers((previous) => ({ ...previous, mood: undefined }))
            }
          />
          {MOOD_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="mood"
              value={option.value}
              label={option.label}
              checked={answers.mood === option.value}
              onSelect={() =>
                setAnswers((previous) => ({ ...previous, mood: option.value }))
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={legendClasses}>How much time do you have?</legend>
        <div className={chipGroupClasses}>
          <Chip
            name="time"
            value="any"
            label="Any"
            checked={answers.time === undefined}
            onSelect={() =>
              setAnswers((previous) => ({ ...previous, time: undefined }))
            }
          />
          {TIME_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="time"
              value={String(option.value)}
              label={option.label}
              checked={answers.time === option.value}
              onSelect={() =>
                setAnswers((previous) => ({ ...previous, time: option.value }))
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={legendClasses}>Alone or with people?</legend>
        <div className={chipGroupClasses}>
          <Chip
            name="social"
            value="any"
            label="Any"
            checked={answers.social === undefined}
            onSelect={() =>
              setAnswers((previous) => ({ ...previous, social: undefined }))
            }
          />
          {SOCIAL_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="social"
              value={option.value}
              label={option.label}
              checked={answers.social === option.value}
              onSelect={() =>
                setAnswers((previous) => ({
                  ...previous,
                  social: option.value,
                }))
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={legendClasses}>What is your budget?</legend>
        <div className={chipGroupClasses}>
          <Chip
            name="budget"
            value="any"
            label="Any"
            checked={answers.budget === undefined}
            onSelect={() =>
              setAnswers((previous) => ({ ...previous, budget: undefined }))
            }
          />
          {BUDGET_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="budget"
              value={option.value}
              label={option.label}
              checked={answers.budget === option.value}
              onSelect={() =>
                setAnswers((previous) => ({
                  ...previous,
                  budget: option.value,
                }))
              }
            />
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-teal-700 to-teal-800 px-5 text-base font-semibold text-white shadow-lg shadow-teal-900/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-teal-800 hover:to-teal-900 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <SparklesIcon className="h-5 w-5" />
        Pick for me
      </button>
    </form>
  );
}
