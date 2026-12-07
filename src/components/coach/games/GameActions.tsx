"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Dialog from "@/src/components/ui/Dialog";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import { addGameToStudyAction, deleteGameAction } from "@/src/lib/data/game-actions";

type StudyOption = { id: string; title: string };
type CategoryOption = { id: string; name: string };

export function AddGameToStudyDialog({
  gameId,
  studies,
  categories,
  initialOpen = false,
}: {
  gameId: string;
  studies: StudyOption[];
  categories: CategoryOption[];
  initialOpen?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const [destination, setDestination] = useState<"existing" | "new">("existing");
  const [studyId, setStudyId] = useState(studies[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [error, setError] = useState("");
  const [editorHref, setEditorHref] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    setEditorHref("");
    startTransition(async () => {
      try {
        const result = await addGameToStudyAction(
          gameId,
          destination === "existing"
            ? { kind: "existing", studyId }
            : { kind: "new", title, categoryId },
        );
        if (result.error) {
          setError(result.error);
          return;
        }
        setEditorHref(result.editorHref ?? "");
        router.refresh();
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : "Could not add the game to a study.",
        );
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={secondaryButton}
      >
        Add to study
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Add game to study"
      >
        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            Destination
            <select
              value={destination}
              onChange={(event) =>
                setDestination(event.target.value === "new" ? "new" : "existing")
              }
              className={inputClass}
            >
              <option value="existing">Choose an existing study</option>
              <option value="new">New study</option>
            </select>
          </label>
          {destination === "existing" ? (
            <label className="flex flex-col gap-2 text-sm text-text-soft">
              Study
              <select
                value={studyId}
                onChange={(event) => setStudyId(event.target.value)}
                className={inputClass}
                disabled={studies.length === 0}
                required
              >
                <option value="" disabled>
                  Choose a study
                </option>
                {studies.map((study) => (
                  <option key={study.id} value={study.id}>
                    {study.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <label className="flex flex-col gap-2 text-sm text-text-soft">
                Study title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                  required
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-text-soft">
                Category
                <select
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className={inputClass}
                  disabled={categories.length === 0}
                  required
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
            </>
          )}
          {error && <InlineError>{error}</InlineError>}
          {editorHref && (
            <p role="status" className="text-sm text-text-soft">
              Game added.{" "}
              <Link
                href={editorHref}
                className="font-medium text-accent underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                Open study editor
              </Link>
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={secondaryButton}
            >
              Close
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={
                pending ||
                (destination === "existing" && !studyId) ||
                (destination === "new" && (!title.trim() || !categoryId))
              }
              className={primaryButton}
            >
              {pending ? "Adding..." : "Add game"}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

export function DeleteGameButton({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function remove() {
    if (!window.confirm("Delete this game from the database? This cannot be undone.")) {
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteGameAction(gameId);
        if (result.error) {
          setError(result.error);
          return;
        }
        router.push("/games");
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not delete game.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className={dangerButton}
      >
        {pending ? "Deleting..." : "Delete game"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-error-border">{error}</p>}
    </div>
  );
}

export function AddToStudyButton({ gameId }: { gameId: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push(`/games/${gameId}?action=add-to-study`)}
      className={secondaryButton}
    >
      Add to study
    </button>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
const dangerButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-error-border bg-error-bg px-4 text-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
