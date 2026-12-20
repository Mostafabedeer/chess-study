"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useActionState, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import Button from "@/src/components/ui/Button";
import {
  createCategoryAction,
  createStudyAction,
  deleteCategoryAction,
  reorderCategoriesAction,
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    createCategoryAction,
    initialState,
  );
  const [optimisticOrder, setOptimisticOrder] = useState<{
    base: CategoryRow[];
    order: CategoryRow[];
  } | null>(null);
  const orderedCategories =
    optimisticOrder?.base === categories ? optimisticOrder.order : categories;
  const [reorderError, setReorderError] = useState("");
  const [reorderPending, startReorderTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id || reorderPending) return;

    const oldIndex = orderedCategories.findIndex(
      (category) => category.id === event.active.id,
    );
    const newIndex = orderedCategories.findIndex(
      (category) => category.id === event.over?.id,
    );
    if (oldIndex < 0 || newIndex < 0) return;

    const nextOrder = arrayMove(orderedCategories, oldIndex, newIndex);
    setOptimisticOrder({ base: categories, order: nextOrder });
    setReorderError("");

    startReorderTransition(async () => {
      try {
        const result = await reorderCategoriesAction(
          nextOrder.map((category) => category.id),
        );
        if (result.error) {
          setOptimisticOrder(null);
          setReorderError(result.error);
          return;
        }
        router.refresh();
      } catch {
        setOptimisticOrder(null);
        setReorderError("Could not save category order. Please try again.");
      }
    });
  }

  function getCategoryName(id: string | number): string {
    return (
      orderedCategories.find((category) => category.id === String(id))?.name ??
      "category"
    );
  }

  function getCategoryPosition(id: string | number): number {
    return (
      orderedCategories.findIndex((category) => category.id === String(id)) + 1
    );
  }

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
          Drag the handles to reorder categories, or focus a handle and press
          Space, then use the arrow keys.
        </p>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          accessibility={{
            screenReaderInstructions: {
              draggable:
                "To pick up a category, press Space. Use the up and down arrow keys to move it, then press Space to drop it, or press Escape to cancel.",
            },
            announcements: {
              onDragStart({ active }) {
                return `Picked up ${getCategoryName(active.id)}, position ${getCategoryPosition(active.id)} of ${orderedCategories.length}.`;
              },
              onDragOver({ active, over }) {
                if (!over) return;
                return `Moving ${getCategoryName(active.id)} to position ${getCategoryPosition(over.id)} of ${orderedCategories.length}.`;
              },
              onDragEnd({ active, over }) {
                if (!over) return `Reordering ${getCategoryName(active.id)} was cancelled.`;
                return `Dropped ${getCategoryName(active.id)} at position ${getCategoryPosition(over.id)} of ${orderedCategories.length}.`;
              },
              onDragCancel({ active }) {
                return `Reordering ${getCategoryName(active.id)} was cancelled.`;
              },
            },
          }}
        >
          <SortableContext
            items={orderedCategories.map((category) => category.id)}
            strategy={verticalListSortingStrategy}
            disabled={reorderPending}
          >
            <ol className="flex flex-col gap-3" aria-label="Categories">
              {orderedCategories.map((category) => (
                <CategoryRow
                  key={category.id}
                  category={category}
                  demoMode={demoMode}
                  reordering={reorderPending}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
        {reorderError && <InlineError className="mt-3">{reorderError}</InlineError>}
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
  demoMode,
  reordering,
}: {
  category: CategoryRow;
  demoMode: boolean;
  reordering: boolean;
}) {
  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id, disabled: reordering });
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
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

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : undefined,
      }}
      className="list-none rounded-xl border border-border bg-background p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Reorder ${category.name}`}
          title="Drag or press Space, then use arrow keys to move"
          className="ui-button ui-button--ghost ui-button--44 category-drag-handle"
          disabled={reordering}
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⠿</span>
        </button>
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
      {(renameState?.error || deleteState?.error) && (
        <InlineError className="mt-2">
          {renameState?.error || deleteState?.error}
        </InlineError>
      )}
      {(renameState?.message || deleteState?.message) && (
        <p role="status" className="mt-2 text-sm text-text-soft">
          {renameState?.message || deleteState?.message}
        </p>
      )}
    </li>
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
