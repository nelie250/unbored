"use client";

import { useEffect, useId, useRef } from "react";

const cancelButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line/70 bg-surface/70 px-4 text-sm font-semibold text-ink shadow-sm transition-transform duration-150 hover:border-focus/50 hover:bg-surface focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none";

const confirmButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-danger px-4 text-sm font-semibold text-on-danger shadow-sm transition-transform duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Small accessible confirmation dialog. It is rendered as a modal dialog
 * (not `window.confirm`), moves focus to Cancel when opened, closes on Escape
 * or a backdrop click, keeps Tab inside the dialog, and returns focus to the
 * previously focused element when closed.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previouslyFocused = document.activeElement;
    cancelRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== "Tab" || dialogRef.current === null) {
        return;
      }
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-line/60 bg-surface p-6 shadow-lift backdrop-blur-md sm:p-7"
      >
        <h2
          id={titleId}
          className="text-lg font-semibold tracking-tight text-ink"
        >
          {title}
        </h2>
        <p id={descriptionId} className="text-sm leading-relaxed text-muted">
          {description}
        </p>
        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className={cancelButtonClasses}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={confirmButtonClasses}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
