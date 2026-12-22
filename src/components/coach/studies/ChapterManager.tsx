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
import Link from "next/link";
import { CSS } from "@dnd-kit/utilities";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AddChapterDialog,
  RenameChapterDialog,
} from "@/src/components/coach/studies/ChapterDialogs";
import PgnImportDialog from "@/src/components/coach/PgnImportDialog";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import {
  deleteChapterAction,
  reorderChaptersAction,
} from "@/src/lib/data/study-actions";
import type { ChapterRow } from "@/src/lib/data/studies";
import { Card, EmptyState } from "@/src/components/ui";

type ManagedChapter = ChapterRow & {
  moveCount: number | null;
  lastEdited: string;
};

export default function ChapterManager({
  studyId,
  chapters,
  activeChapterId,
  demoMode,
  studies,
  initialChapterFen = "",
  initialChapterOrientation = "white",
  openAddChapter = false,
}: {
  studyId: string;
  chapters: ManagedChapter[];
  activeChapterId: string | null;
  demoMode: boolean;
  studies: { id: string; title: string }[];
  initialChapterFen?: string;
  initialChapterOrientation?: "white" | "black";
  openAddChapter?: boolean;
}) {
  const router = useRouter();
  const [optimisticOrder, setOptimisticOrder] = useState<{
    base: ManagedChapter[];
    order: ManagedChapter[];
  } | null>(null);
  const orderedChapters =
    optimisticOrder?.base === chapters ? optimisticOrder.order : chapters;
  const [reorderError, setReorderError] = useState("");
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id || pending) return;

    const oldIndex = orderedChapters.findIndex(
      (chapter) => chapter.id === event.active.id,
    );
    const newIndex = orderedChapters.findIndex(
      (chapter) => chapter.id === event.over?.id,
    );
    if (oldIndex < 0 || newIndex < 0) return;

    const nextOrder = arrayMove(orderedChapters, oldIndex, newIndex);
    setOptimisticOrder({ base: chapters, order: nextOrder });
    setReorderError("");

    startTransition(async () => {
      try {
        const result = await reorderChaptersAction(
          studyId,
          nextOrder.map((chapter) => chapter.id),
        );
        if (result.error) {
          setOptimisticOrder(null);
          setReorderError(result.error);
          return;
        }
        router.refresh();
      } catch {
        setOptimisticOrder(null);
        setReorderError("Could not save chapter order. Please try again.");
      }
    });
  }

  function getChapterTitle(id: string | number): string {
    return (
      orderedChapters.find((chapter) => chapter.id === String(id))?.title ??
      "chapter"
    );
  }

  function getChapterPosition(id: string | number): number {
    return (
      orderedChapters.findIndex((chapter) => chapter.id === String(id)) + 1
    );
  }

  return (
    <section className="coach-chapter-manager" aria-labelledby="chapter-list-heading">
      <header className="coach-chapter-manager__heading">
        <h2 id="chapter-list-heading">Chapters</h2>
        <div className="coach-chapter-manager__actions">
          <AddChapterDialog
            key={`${openAddChapter}-${initialChapterFen}-${initialChapterOrientation}`}
            studyId={studyId}
            initialFen={initialChapterFen}
            initialOrientation={initialChapterOrientation}
            openOnLoad={openAddChapter}
          />
          <PgnImportDialog
            studies={studies}
            defaultDestination="study"
            defaultStudyId={studyId}
            demoMode={demoMode}
            triggerVariant="secondary"
          />
        </div>
      </header>
      {orderedChapters.length > 0 ? (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            accessibility={{
              screenReaderInstructions: {
                draggable:
                  "To pick up a chapter, press Space. Use the up and down arrow keys to move it, then press Space to drop it, or press Escape to cancel.",
              },
              announcements: {
                onDragStart({ active }) {
                  return `Picked up ${getChapterTitle(active.id)}, position ${getChapterPosition(active.id)} of ${orderedChapters.length}.`;
                },
                onDragOver({ active, over }) {
                  if (!over) return;
                  return `Moving ${getChapterTitle(active.id)} to position ${getChapterPosition(over.id)} of ${orderedChapters.length}.`;
                },
                onDragEnd({ active, over }) {
                  if (!over) return `Reordering ${getChapterTitle(active.id)} was cancelled.`;
                  return `Dropped ${getChapterTitle(active.id)} at position ${getChapterPosition(over.id)} of ${orderedChapters.length}.`;
                },
                onDragCancel({ active }) {
                  return `Reordering ${getChapterTitle(active.id)} was cancelled.`;
                },
              },
            }}
          >
            <SortableContext
              items={orderedChapters.map((chapter) => chapter.id)}
              strategy={verticalListSortingStrategy}
              disabled={pending}
            >
              <Card className="coach-chapter-list-card">
                <ul className="coach-chapter-list">
                  {orderedChapters.map((chapter, index) => (
                    <ChapterItem
                      key={chapter.id}
                      studyId={studyId}
                      chapter={chapter}
                      index={index}
                      active={chapter.id === activeChapterId}
                      demoMode={demoMode}
                      reordering={pending}
                    />
                  ))}
                </ul>
              </Card>
            </SortableContext>
          </DndContext>
          {reorderError && <InlineError>{reorderError}</InlineError>}
        </>
      ) : (
        <Card className="coach-chapter-empty-card">
          <EmptyState
            title="No chapters yet"
            description="Add a chapter or import a PGN to start building this study."
          />
        </Card>
      )}
    </section>
  );
}

function ChapterItem({
  studyId,
  chapter,
  index,
  active,
  demoMode,
  reordering,
}: {
  studyId: string;
  chapter: ManagedChapter;
  index: number;
  active: boolean;
  demoMode: boolean;
  reordering: boolean;
}) {
  const router = useRouter();
  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: chapter.id, disabled: reordering });
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const chapterHref = `/studies/${studyId}/edit?chapter=${chapter.id}`;

  useEffect(() => {
    if (!menuOpen) return;

    const positionMenu = () => {
      const trigger = menuTriggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;

      const triggerRect = trigger.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();
      const margin = 8;
      const gap = 8;
      const spaceBelow = window.innerHeight - triggerRect.bottom - margin;
      const spaceAbove = triggerRect.top - margin;
      const openAbove = spaceBelow < menuRect.height + gap && spaceAbove > spaceBelow;
      const top = openAbove
        ? Math.max(margin, triggerRect.top - menuRect.height - gap)
        : Math.min(
            triggerRect.bottom + gap,
            Math.max(margin, window.innerHeight - menuRect.height - margin),
          );
      const left = Math.min(
        Math.max(margin, triggerRect.right - menuRect.width),
        Math.max(margin, window.innerWidth - menuRect.width - margin),
      );

      setMenuPosition({ top, left });
    };

    positionMenu();
    window.addEventListener("resize", positionMenu);
    window.addEventListener("scroll", positionMenu, true);
    return () => {
      window.removeEventListener("resize", positionMenu);
      window.removeEventListener("scroll", positionMenu, true);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (
        target instanceof Node &&
        !menuRef.current?.contains(target) &&
        !menuTriggerRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function remove() {
    if (
      !window.confirm(
        `Delete "${chapter.title}"? This chapter and its comments will be removed.`,
      )
    ) {
      return;
    }

    setError("");
    startTransition(async () => {
      const result = await deleteChapterAction(studyId, chapter.id);
      if (result.error) setError(result.error);
      else {
        setMenuOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`coach-chapter-list__item${isDragging ? " coach-chapter-list__item--dragging" : ""}`}
    >
      <div className={`coach-chapter-item${active ? " coach-chapter-item--active" : ""}`}>
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Reorder ${chapter.title}`}
          title="Drag or press Space, then use arrow keys to move"
          className="coach-chapter-item__drag-handle"
          disabled={reordering}
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⠿</span>
        </button>
        <Link
          href={chapterHref}
          aria-current={active ? "page" : undefined}
          className="coach-chapter-row"
        >
          <span className="coach-chapter-row__number">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="coach-chapter-row__content">
            <strong>{chapter.title}</strong>
            <span>
              {chapter.moveCount === null
                ? "Move count unavailable"
                : `${chapter.moveCount} ${chapter.moveCount === 1 ? "move" : "moves"}`}
              <span aria-hidden="true"> · </span>
              edited {chapter.lastEdited}
            </span>
          </span>
        </Link>
        <button
          ref={menuTriggerRef}
          type="button"
          aria-label={`Actions for ${chapter.title}`}
          aria-expanded={menuOpen}
          aria-controls={`chapter-actions-${chapter.id}`}
          onClick={() => {
            setMenuPosition(null);
            setMenuOpen((isOpen) => !isOpen);
          }}
          className="coach-chapter-item__menu-trigger"
        >
          <span aria-hidden="true">⋮</span>
        </button>
        {menuOpen && typeof document !== "undefined"
          ? createPortal(
              <div
                ref={menuRef}
                id={`chapter-actions-${chapter.id}`}
                role="group"
                aria-label={`${chapter.title} actions`}
                className="coach-chapter-item__menu"
                style={{
                  top: menuPosition?.top ?? 0,
                  left: menuPosition?.left ?? 0,
                  visibility: menuPosition ? "visible" : "hidden",
                }}
              >
                <p className="coach-chapter-item__menu-heading">Chapter options</p>
                <RenameChapterDialog
                  studyId={studyId}
                  chapterId={chapter.id}
                  title={chapter.title}
                  onClose={() => setMenuOpen(false)}
                />
                {!demoMode && (
                  <>
                    <div className="coach-chapter-item__menu-divider" aria-hidden="true" />
                    <button
                      type="button"
                      disabled={pending}
                      onClick={remove}
                      className={`${menuButton} coach-chapter-item__menu-button--danger`}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>,
              document.body,
            )
          : null}
        {error && <InlineError className="mt-2">{error}</InlineError>}
      </div>
    </li>
  );
}

const menuButton =
  "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
