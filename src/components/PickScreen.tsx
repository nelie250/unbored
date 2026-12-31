"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { Highlight } from "@/components/Highlight";
import { PickForm } from "@/components/PickForm";
import {
  containerClasses,
  mainProps,
  pageTitleClasses,
  secondaryButtonClasses,
} from "@/components/ui";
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
  // Focus moves to the result, because Skip goes away with the old one.
  // Opening a shared link leaves focus alone.
  const [focusResult, setFocusResult] = useState(false);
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
    setFocusResult(true);
    handledKeyRef.current = filtersToQueryString(nextFilters);
    pick(nextFilters);
    router.push(pickHref(nextFilters));
  }

  function handleAnother() {
    setFocusResult(true);
    pickAnother();
  }

  function handleChangeAnswers() {
    setFocusResult(false);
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
    <main
      {...mainProps}
      // From `lg` up the answers, the button and the activity are on the right.
      className={`${containerClasses} gap-8 max-sm:gap-2 max-sm:pt-2 max-sm:pb-6 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:content-start lg:items-start lg:gap-x-8 lg:gap-y-5 lg:py-8 xl:grid-cols-[minmax(0,1fr)_23rem]`}
    >
      <header className="flex flex-col gap-4 max-sm:gap-0.5 lg:col-span-2 lg:gap-2">
        {/* On phones the title is the page's name, with the order below it. */}
        <h1 className={`${pageTitleClasses} max-sm:text-3xl`}>
          <span className="sm:hidden">Help me pick</span>
          <span className="max-sm:hidden">
            Order <Highlight tone="connect">something to do.</Highlight>
          </span>
        </h1>
        <p className="text-sm text-muted sm:hidden">
          Order{" "}
          <span
            data-tone="create"
            className="inline-block -rotate-1 rounded-md border-2 border-outline bg-tone px-1.5 font-medium text-tone-ink"
          >
            something to do.
          </span>{" "}
          Skip any question.
        </p>
        <p className="hidden text-base text-muted sm:block">
          Skip any question you like.
        </p>
      </header>

      <PickForm
        formRef={formRef}
        initialFilters={filters}
        onSubmit={handleSubmit}
      >
        <section
          aria-label="Suggested activity"
          aria-live="polite"
          className="flex flex-col gap-4"
        >
          {result ? (
            <>
              {result.relaxed ? (
                <p className="text-base text-muted">
                  Nothing matched exactly. This is the closest.
                </p>
              ) : null}
              <ActivityCard
                key={`${filterKey}:${result.activity.id}`}
                activity={result.activity}
                onAnother={handleAnother}
                focusOnMount={focusResult}
                compact
                extraActions={
                  <button
                    type="button"
                    onClick={handleChangeAnswers}
                    className={`${secondaryButtonClasses} lg:px-4!`}
                  >
                    Change answers
                  </button>
                }
              />
            </>
          ) : null}
        </section>
      </PickForm>
    </main>
  );
}
