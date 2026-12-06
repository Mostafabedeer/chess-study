"use client";

import { useActionState, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import {
  createCategoryAction,
  createStudyAction,
  deleteCategoryAction,
  moveCategoryAction,
  renameCategoryAction,
} from "@/src/lib/data/study-actions";
import type { CategoryRow } from "@/src/lib/data/studies";
import type { ActionState } from "@/src/lib/data/types";

const initialState: ActionState | null = null;

export function NewStudyDialog({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    createStudyAction,
    initialState,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-11 rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent"
      >
        + New study
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="New study"
      >
        <form action={formAction} className="flex flex-col gap-5">
          {state?.error && <InlineError>{state.error}</InlineError>}
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Title
            <input
              required
              name="title"
              maxLength={120}
              placeholder="For example, Sicilian Najdorf Basics"
              autoFocus
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Description
            <textarea
              name="description"
              maxLength={2000}
              placeholder="What students will learn"
              rows={4}
              className={`${inputClass} resize-y py-3`}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Category
            <select required name="categoryId" defaultValue="" className={inputClass}>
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
          <DialogButtons
            onCancel={() => setOpen(false)}
            pending={pending}
            submitLabel="Create study"
          />
        </form>
      </Dialog>
    </>
  );
}

export function ManageCategoriesDialog({
  categories,
  demoMode,
}: {
  categories: CategoryRow[];
  demoMode: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    createCategoryAction,
    initialState,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-11 rounded-lg border border-border bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
      >
        Manage categories
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Categories"
        className="w-[min(94vw,720px)]"
      >
        <p className="mb-5 text-sm text-text-muted">
          Use the arrow buttons to reorder categories.
        </p>
        <div className="flex flex-col gap-3">
          {categories.map((category, index) => (
            <CategoryRow
              key={category.id}
              category={category}
              index={index}
              count={categories.length}
              demoMode={demoMode}
            />
          ))}
        </div>
        <form action={formAction} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="new-category-name">
            New category
          </label>
          <input
            id="new-category-name"
            required
            name="name"
            maxLength={60}
            placeholder="New category"
            className={`${inputClass} flex-1`}
          />
          <button
            type="submit"
            disabled={pending}
            className="h-11 rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
          >
            {pending ? "Adding..." : "Add"}
          </button>
        </form>
        {state?.error && <InlineError className="mt-3">{state.error}</InlineError>}
        {state?.message && (
          <p role="status" className="mt-3 text-sm text-text-soft">
            {state.message}
          </p>
        )}
      </Dialog>
    </>
  );
}

function CategoryRow({
  category,
  index,
  count,
  demoMode,
}: {
  category: CategoryRow;
  index: number;
  count: number;
  demoMode: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const renameAction = renameCategoryAction.bind(null, category.id);
  const [renameState, submitRename, renamePending] = useActionState(
    renameAction,
    initialState,
  );
  const deleteAction = deleteCategoryAction.bind(null, category.id);
  const [deleteState, submitDelete, deletePending] = useActionState(
    deleteAction,
    initialState,
  );

  function move(direction: "up" | "down") {
    setError("");
    startTransition(async () => {
      const result = await moveCategoryAction(category.id, direction);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          <button
            type="button"
            aria-label={`Move ${category.name} up`}
            disabled={index === 0 || pending}
            onClick={() => move("up")}
            className={iconButtonClass}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={`Move ${category.name} down`}
            disabled={index === count - 1 || pending}
            onClick={() => move("down")}
            className={iconButtonClass}
          >
            ↓
          </button>
        </div>
        {editing ? (
          <form action={submitRename} className="flex min-w-[180px] flex-1 gap-2">
            <label className="sr-only" htmlFor={`category-${category.id}`}>
              Rename {category.name}
            </label>
            <input
              id={`category-${category.id}`}
              required
              name="name"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              className={`${inputClass} h-11 flex-1`}
            />
            <button type="submit" disabled={renamePending} className={secondaryButtonClass}>
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setName(category.name);
                setEditing(false);
              }}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
          </form>
        ) : (
          <>
            <span className="min-w-[140px] flex-1 px-2 font-medium">{category.name}</span>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={secondaryButtonClass}
            >
              Rename
            </button>
            {!demoMode && (
              <form action={submitDelete}>
                <button
                  type="submit"
                  disabled={deletePending}
                  onClick={(event) => {
                    if (
                      !window.confirm(
                        `Delete ${category.name}? Studies will remain but lose this category.`,
                      )
                    ) {
                      event.preventDefault();
                    }
                  }}
                  className={secondaryButtonClass}
                >
                  Delete
                </button>
              </form>
            )}
          </>
        )}
      </div>
      {(error || renameState?.error || deleteState?.error) && (
        <InlineError className="mt-2">
          {error || renameState?.error || deleteState?.error}
        </InlineError>
      )}
      {(renameState?.message || deleteState?.message) && (
        <p role="status" className="mt-2 text-sm text-text-soft">
          {renameState?.message || deleteState?.message}
        </p>
      )}
    </div>
  );
}

function DialogButtons({
  onCancel,
  pending,
  submitLabel,
}: {
  onCancel: () => void;
  pending: boolean;
  submitLabel: string;
}) {
  return (
    <div className="mt-2 flex justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        className={secondaryButtonClass}
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={pending}
        className="h-11 rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
      >
        {pending ? "Saving..." : submitLabel}
      </button>
    </div>
  );
}

export function InlineError({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      role="alert"
      className={`rounded-lg border border-error-border bg-error-bg px-3 py-2 text-sm text-text ${className}`}
    >
      {children}
    </p>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const iconButtonClass =
  "h-11 min-w-11 rounded-lg bg-panel-2 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
