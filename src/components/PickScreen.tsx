"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { PickForm } from "@/components/PickForm";
import { containerClasses, secondaryButtonClasses } from "@/components/ui";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import {
  filtersToQueryString,
  parsePickFilters,
  pickHref,
} from "@/lib/pickParams";
import type { PickerFilters } from "@/lib/picker";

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
    <main className={`${containerClasses} gap-8`}>
      <header className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Help me pick
        </h1>
        <p className="text-base leading-relaxed text-muted">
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
        className="flex flex-col gap-4"
      >
        {result ? (
          <>
            {result.relaxed ? (
              <p className="text-base text-muted">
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
