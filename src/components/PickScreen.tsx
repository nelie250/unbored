"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { PickForm } from "@/components/PickForm";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import {
  filtersToQueryString,
  parsePickFilters,
  pickHref,
} from "@/lib/pickParams";
import type { PickerFilters } from "@/lib/picker";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line/70 bg-surface/70 px-4 text-sm font-semibold text-ink shadow-sm backdrop-blur-sm transition-transform duration-150 hover:-translate-y-0.5 hover:border-focus/50 hover:bg-surface active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function PickScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = parsePickFilters(searchParams);
  const filterKey = filtersToQueryString(filters);
  const { result, pick, pickAnother, reset } = useActivityPicker();
  const formRef = useRef<HTMLFormElement>(null);
  const handledKeyRef = useRef<string | null>(null);

  // Keep the shown activity in step with the URL: shared links, the back
  // button and fresh page loads all land here with their own filters.
  useEffect(() => {
    if (handledKeyRef.current === filterKey) {
      return;
    }
    handledKeyRef.current = filterKey;
    if (filterKey === "") {
      reset();
    } else {
      pick(filters);
    }
  }, [filters, filterKey, pick, reset]);

  function handleSubmit(nextFilters: PickerFilters) {
    handledKeyRef.current = filtersToQueryString(nextFilters);
    pick(nextFilters);
    router.push(pickHref(nextFilters));
  }

  function handleChangeAnswers() {
    reset();
    const form = formRef.current;
    if (!form) {
      return;
    }
    const target =
      form.querySelector<HTMLInputElement>('input[type="radio"]:checked') ??
      form.querySelector<HTMLInputElement>('input[type="radio"]');
    target?.focus();
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-3 rounded-3xl border border-line/50 bg-surface/70 p-6 shadow-card backdrop-blur-md sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Help me pick
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-muted">
          Answer as many questions as you like and we will find something that
          fits. Every question is optional.
        </p>
      </header>

      <PickForm
        key={filterKey}
        formRef={formRef}
        initialFilters={filters}
        onSubmit={handleSubmit}
      />

      <section
        aria-label="Suggested activity"
        aria-live="polite"
        className="flex flex-col gap-3"
      >
        {result ? (
          <>
            {result.relaxed ? (
              <p className="rounded-2xl border border-brand-amber/45 bg-surface/80 px-4 py-3 text-sm text-streak-ink backdrop-blur-md">
                Nothing matched exactly, so here&apos;s the closest idea.
              </p>
            ) : null}
            <ActivityCard
              key={`${filterKey}:${result.activity.id}`}
              activity={result.activity}
              onAnother={() => pickAnother()}
              extraActions={
                <button
                  type="button"
                  onClick={handleChangeAnswers}
                  className={secondaryButtonClasses}
                >
                  Change answers
                </button>
              }
            />
          </>
        ) : null}
      </section>
    </main>
  );
}
