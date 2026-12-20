"use client";

import { useActionState, useState } from "react";
import Dialog from "@/src/components/ui/Dialog";
import Button from "@/src/components/ui/Button";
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
      <Button variant="ghost" size="44" onClick={() => setOpen(true)}>
        Edit details
      </Button>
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
          {study.kind !== "lessons" && (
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
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" size="44" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="44" disabled={pending}>
              {pending ? "Saving..." : "Save changes"}
            </Button>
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
        <Button
          type="submit"
          variant="danger"
          size="44"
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
        >
          Delete study
        </Button>
      </form>
      {state?.error && <InlineError className="mt-2">{state.error}</InlineError>}
    </div>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
