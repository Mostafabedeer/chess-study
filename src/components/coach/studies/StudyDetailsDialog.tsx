"use client";

import { useActionState, useState } from "react";
import Dialog from "@/src/components/ui/Dialog";
import {
  deleteStudyAction,
  updateStudyDetailsAction,
} from "@/src/lib/data/study-actions";
import type { CategoryRow } from "@/src/lib/data/studies";
import type { Tables } from "@/src/types/database.types";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";

type Study = Tables<"studies">;

export function StudyDetailsDialog({
  study,
  categories,
}: {
  study: Study;
  categories: CategoryRow[];
}) {
  const [open, setOpen] = useState(false);
  const action = updateStudyDetailsAction.bind(null, study.id);
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={secondaryButton}>
        Edit details
      </button>
      <Dialog open={open} onOpenChange={setOpen} title="Edit study details">
        <form action={formAction} className="flex flex-col gap-5">
          {state?.error && <InlineError>{state.error}</InlineError>}
          {state?.message && (
            <p role="status" className="text-sm text-text-soft">
              {state.message}
            </p>
          )}
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Title
            <input
              required
              name="title"
              maxLength={120}
              defaultValue={study.title}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Description
            <textarea
              name="description"
              maxLength={2000}
              defaultValue={study.description ?? ""}
              rows={4}
              className={`${inputClass} resize-y py-3`}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Category
            <select
              required
              name="categoryId"
              defaultValue={study.category_id ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

export function DeleteStudyButton({
  studyId,
  demoMode,
}: {
  studyId: string;
  demoMode: boolean;
}) {
  const action = deleteStudyAction.bind(null, studyId);
  const [state, formAction, pending] = useActionState(action, null);

  if (demoMode) return null;

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          onClick={(event) => {
            if (
              !window.confirm(
                "Delete this study and all of its chapters? This cannot be undone.",
              )
            ) {
              event.preventDefault();
            }
          }}
          className={secondaryButton}
        >
          Delete study
        </button>
      </form>
      {state?.error && <InlineError className="mt-2">{state.error}</InlineError>}
    </div>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
