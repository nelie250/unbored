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
      <span className="inline-flex min-h-11 items-center rounded-full border border-line/70 bg-surface/70 px-4 text-sm font-medium text-ink transition-transform duration-150 peer-checked:border-transparent peer-checked:bg-gradient-to-r peer-checked:from-primary peer-checked:to-brand-pink peer-checked:text-on-accent peer-checked:shadow-card peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas hover:border-focus/50 hover:bg-surface motion-reduce:transition-none">
        {label}
      </span>
    </label>
  );
}

const chipGroupClasses = "flex flex-wrap gap-2";
const legendClasses = "mb-3 text-base font-semibold text-ink";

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
      className="flex flex-col gap-6 rounded-3xl border border-line/60 bg-surface/70 p-5 shadow-card backdrop-blur-md sm:p-6"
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
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-brand-pink px-5 text-base font-semibold text-on-accent shadow-card transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <SparklesIcon className="h-5 w-5" />
        Pick for me
      </button>
    </form>
  );
}
