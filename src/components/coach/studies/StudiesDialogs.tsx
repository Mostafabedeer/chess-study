"use client";

import { useActionState, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import Button from "@/src/components/ui/Button";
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
      <Button
        variant="primary"
        size="46"
        leadingIcon={<span aria-hidden="true">+</span>}
        onClick={() => setOpen(true)}
      >
        New study
      </Button>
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
      <Button variant="secondary" size="44" onClick={() => setOpen(true)}>
        Manage categories
      </Button>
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
          <Button type="submit" variant="primary" size="44" disabled={pending}>
            {pending ? "Adding..." : "Add"}
          </Button>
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
          <Button
            type="button"
            variant="ghost"
            size="44"
            aria-label={`Move ${category.name} up`}
            disabled={index === 0 || pending}
            onClick={() => move("up")}
            className="category-move-button"
          >
            ↑
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="44"
            aria-label={`Move ${category.name} down`}
            disabled={index === count - 1 || pending}
            onClick={() => move("down")}
            className="category-move-button"
          >
            ↓
          </Button>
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
            <Button type="submit" variant="secondary" size="44" disabled={renamePending}>
              Save
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="44"
              onClick={() => {
                setName(category.name);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </form>
        ) : (
          <>
            <span className="min-w-[140px] flex-1 px-2 font-medium">{category.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="44"
              onClick={() => setEditing(true)}
            >
              Rename
            </Button>
            {!demoMode && (
              <form action={submitDelete}>
                <Button
                  type="submit"
                  variant="danger"
                  size="44"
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
                >
                  Delete
                </Button>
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
      <Button type="button" variant="secondary" size="44" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" variant="primary" size="44" disabled={pending}>
        {pending ? "Saving..." : submitLabel}
      </Button>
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
