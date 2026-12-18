"use client";

import Link from "next/link";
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

const primaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10 sm:max-w-lg sm:px-6 sm:py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          Help me pick
        </h1>
        <p className="text-lg text-stone-600">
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
              <p className="text-sm text-stone-600">
                Nothing matched exactly, so here&apos;s the closest idea.
              </p>
            ) : null}
            <ActivityCard activity={result.activity}>
              <button
                type="button"
                onClick={() => pickAnother()}
                className={primaryButtonClasses}
              >
                Try another
              </button>
              <button
                type="button"
                onClick={handleChangeAnswers}
                className={secondaryButtonClasses}
              >
                Change answers
              </button>
            </ActivityCard>
          </>
        ) : null}
      </section>

      <Link
        href="/"
        className="inline-flex min-h-12 w-fit items-center justify-center rounded-xl border border-stone-300 bg-white px-5 text-base font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none"
      >
        Back to home
      </Link>
    </main>
  );
}
