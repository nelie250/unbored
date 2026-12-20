"use client";

import { useState, type FormEvent, type RefObject } from "react";

import { SparklesIcon } from "@/components/Icons";
import { primaryActionClasses } from "@/components/ui";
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
  highlighted?: boolean;
  onSelect: () => void;
}

function Chip({
  name,
  value,
  label,
  checked,
  highlighted = checked,
  onSelect,
}: ChipProps) {
  const selectedClasses = highlighted
    ? "bg-primary text-on-accent"
    : "bg-chip text-ink hover:bg-surface/60";

  return (
    <label className="block h-full cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="peer sr-only"
      />
      <span
        className={`flex min-h-12 w-full items-center justify-center rounded-full px-2 text-center text-xs font-medium transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas peer-focus-visible:outline-none motion-reduce:transition-none ${selectedClasses}`}
      >
        {label}
      </span>
    </label>
  );
}

const gridThreeClasses = "grid grid-cols-3 gap-3";
const gridFourClasses = "grid grid-cols-4 gap-2";
const legendClasses = "text-base font-semibold text-ink";

export interface PickFormProps {
  /** Answers the form starts with (from the URL). */
  initialFilters: PickerFilters;
  onSubmit: (filters: PickerFilters) => void;
  formRef?: RefObject<HTMLFormElement | null>;
}

export function PickForm({ initialFilters, onSubmit, formRef }: PickFormProps) {
  const [answers, setAnswers] = useState<PickerFilters>(initialFilters);
  const [touched, setTouched] = useState<
    Partial<Record<keyof PickerFilters, boolean>>
  >({});

  function selectAnswer<T extends keyof PickerFilters>(
    name: T,
    value: PickerFilters[T],
  ) {
    setAnswers((previous) => ({ ...previous, [name]: value }));
    setTouched((previous) => ({ ...previous, [name]: true }));
  }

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
      className="flex flex-col gap-8"
    >
      <fieldset className="flex min-w-0 flex-col gap-4">
        <legend className={legendClasses}>How are you feeling?</legend>
        <div className={gridThreeClasses}>
          <Chip
            name="mood"
            value="any"
            label="Any"
            checked={answers.mood === undefined}
            highlighted={touched.mood === true && answers.mood === undefined}
            onSelect={() => selectAnswer("mood", undefined)}
          />
          {MOOD_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="mood"
              value={option.value}
              label={option.label}
              checked={answers.mood === option.value}
              onSelect={() => selectAnswer("mood", option.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-4">
        <legend className={legendClasses}>How much time do you have?</legend>
        <div className={gridThreeClasses}>
          <Chip
            name="time"
            value="any"
            label="Any"
            checked={answers.time === undefined}
            highlighted={touched.time === true && answers.time === undefined}
            onSelect={() => selectAnswer("time", undefined)}
          />
          {TIME_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="time"
              value={String(option.value)}
              label={option.label}
              checked={answers.time === option.value}
              onSelect={() => selectAnswer("time", option.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-4">
        <legend className={legendClasses}>Alone or with people?</legend>
        <div className={gridFourClasses}>
          <Chip
            name="social"
            value="any"
            label="Any"
            checked={answers.social === undefined}
            highlighted={
              touched.social === true && answers.social === undefined
            }
            onSelect={() => selectAnswer("social", undefined)}
          />
          {SOCIAL_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="social"
              value={option.value}
              label={option.label}
              checked={answers.social === option.value}
              onSelect={() => selectAnswer("social", option.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-4">
        <legend className={legendClasses}>What is your budget?</legend>
        <div className={gridThreeClasses}>
          <Chip
            name="budget"
            value="any"
            label="Any"
            checked={answers.budget === undefined}
            highlighted={
              touched.budget === true && answers.budget === undefined
            }
            onSelect={() => selectAnswer("budget", undefined)}
          />
          {BUDGET_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="budget"
              value={option.value}
              label={option.label}
              checked={answers.budget === option.value}
              onSelect={() => selectAnswer("budget", option.value)}
            />
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        className={`${primaryActionClasses} sticky bottom-0 z-20 w-full sm:static`}
      >
        <SparklesIcon className="h-4 w-4" />
        Pick for me
      </button>
    </form>
  );
}
