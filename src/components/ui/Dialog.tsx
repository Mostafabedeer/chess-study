"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export default function Dialog({
  open,
  onOpenChange,
  title,
  children,
  className = "",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      previousFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      previousFocus.current?.focus();
      previousFocus.current = null;
    }

    return () => {
      if (dialog.open) {
        dialog.close();
        previousFocus.current?.focus();
        previousFocus.current = null;
      }
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onOpenChange(false);
      }}
      className={`w-[min(94vw,640px)] max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-panel p-0 text-text shadow-2xl backdrop:bg-black/70 ${className}`}
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={() => onOpenChange(false)}
            className="flex h-11 min-w-11 items-center justify-center rounded-lg bg-panel-2 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
