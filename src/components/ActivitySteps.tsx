import { useId, type Ref } from "react";

import { ChevronDownIcon } from "@/components/Icons";
import { focusTargetClasses } from "@/components/ui";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { formatStepProgress } from "@/lib/checklist";

/** Matches Tailwind's `sm` breakpoint. */
const WIDE_SCREEN_QUERY = "(min-width: 40rem)";
/** The same, but not from `lg` up. */
const TABLET_QUERY = "(min-width: 40rem) and (max-width: 63.99rem)";

const headingClasses = "text-base font-semibold text-ink";

/**
 * The steps before an activity is accepted. Small screens get a closed
 * disclosure, so the buttons stay within reach; wider ones show the list, but
 * not in a narrow column on a desktop (`compact`).
 */
export function StepsPreview({
  steps,
  compact = false,
}: {
  steps: readonly string[];
  compact?: boolean;
}) {
  const isWide = useMediaQuery(compact ? TABLET_QUERY : WIDE_SCREEN_QUERY);
  const headingId = useId();

  const list = (
    <ol
      aria-labelledby={headingId}
      className="flex list-decimal flex-col gap-2 pl-6 text-base leading-relaxed text-ink marker:font-semibold"
    >
      {steps.map((step) => (
        <li key={step} className="pl-1">
          {step}
        </li>
      ))}
    </ol>
  );

  if (isWide) {
    return (
      <div className="flex flex-col gap-3">
        <h3 id={headingId} className={headingClasses}>
          What you&apos;ll do
        </h3>
        {list}
      </div>
    );
  }

  return (
    <details className="group">
      <summary
        className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-lg focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none [&::-webkit-details-marker]:hidden ${headingClasses}`}
      >
        <span id={headingId}>What you&apos;ll do</span>
        <ChevronDownIcon className="h-5 w-5 shrink-0 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pt-2">{list}</div>
    </details>
  );
}

export function ActivityTip({ tip }: { tip: string }) {
  return (
    <p className="text-base leading-relaxed text-ink">
      <span className="font-semibold">Tip:</span> {tip}
    </p>
  );
}

interface StepChecklistProps {
  steps: readonly string[];
  /** Indexes of the ticked steps. */
  ticked: readonly number[];
  onToggle: (index: number) => void;
  tip?: string;
  /** Receives focus when the activity starts. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/** The steps as checkboxes while the activity is in progress. */
export function StepChecklist({
  steps,
  ticked,
  onToggle,
  tip,
  headingRef,
}: StepChecklistProps) {
  const headingId = useId();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3
          ref={headingRef}
          id={headingId}
          tabIndex={-1}
          className={`${headingClasses} ${focusTargetClasses}`}
        >
          Your steps
        </h3>
        <p
          aria-live="polite"
          aria-atomic="true"
          className="text-base text-muted tabular-nums"
        >
          {formatStepProgress(ticked, steps.length)}
        </p>
      </div>
      {/* Safari drops list semantics from unstyled lists without the role. */}
      <ul role="list" aria-labelledby={headingId} className="flex flex-col">
        {steps.map((step, index) => {
          const done = ticked.includes(index);
          return (
            <li key={step}>
              <label className="flex min-h-12 cursor-pointer items-start gap-3 py-3 text-base leading-6">
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => onToggle(index)}
                  className="h-6 w-6 shrink-0 cursor-pointer rounded-sm accent-primary scheme-light focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none"
                />
                <span
                  className={`min-w-0 ${done ? "text-muted line-through" : "text-ink"}`}
                >
                  {step}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {tip ? <ActivityTip tip={tip} /> : null}
    </div>
  );
}
