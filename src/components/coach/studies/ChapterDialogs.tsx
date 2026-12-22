"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import {
  createChapterAction,
  renameChapterAction,
  updateChapterPgnAction,
} from "@/src/lib/data/study-actions";
import type { ActionState } from "@/src/lib/data/types";
import { STARTING_POSITION_FEN } from "@/src/lib/chess/position";

const initialState: ActionState | null = null;
const MAX_FILE_BYTES = 1_048_576;

export function AddChapterDialog({
  studyId,
  initialFen = "",
  initialOrientation = "white",
  openOnLoad = false,
}: {
  studyId: string;
  initialFen?: string;
  initialOrientation?: "white" | "black";
  openOnLoad?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(openOnLoad);
  const fen = initialFen;
  const [orientation, setOrientation] = useState<"white" | "black">(initialOrientation);
  const action = createChapterAction.bind(null, studyId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const returnTo = `/studies/${studyId}?addChapter=1&orientation=${orientation}`;
  const positionEditorHref = `/board-editor?fen=${encodeURIComponent(fen || STARTING_POSITION_FEN)}&returnTo=${encodeURIComponent(returnTo)}`;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen && openOnLoad) router.replace(`/studies/${studyId}`);
  }

  return (
    <>
      <Button
        variant="secondary"
        size="44"
        leadingIcon={<span aria-hidden="true">+</span>}
        onClick={() => setOpen(true)}
      >
        Add chapter
      </Button>
      <Dialog open={open} onOpenChange={handleOpenChange} title="Add chapter">
        <form action={formAction} className="flex flex-col gap-5">
          {state?.error && <InlineError>{state.error}</InlineError>}
          <input type="hidden" name="fen" value={fen} />
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Title
            <input
              required
              name="title"
              maxLength={120}
              placeholder="Chapter title"
              autoFocus
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            PGN (optional)
            <textarea
              name="pgn"
              maxLength={MAX_FILE_BYTES}
              rows={8}
              placeholder="Paste PGN"
              className={`${inputClass} resize-y py-3 font-mono text-sm`}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Board orientation
            <select
              name="orientation"
              value={orientation}
              onChange={(event) => setOrientation(event.target.value as "white" | "black")}
              className={inputClass}
            >
              <option value="white">White at bottom</option>
              <option value="black">Black at bottom</option>
            </select>
          </label>
          <ButtonLink href={positionEditorHref} variant="secondary" size="44">
            From a position (board editor)
          </ButtonLink>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" size="44" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="44" disabled={pending}>
              {pending ? "Adding..." : "Add chapter"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

export function RenameChapterDialog({
  studyId,
  chapterId,
  title,
  onClose,
}: {
  studyId: string;
  chapterId: string;
  title: string;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const action = renameChapterAction.bind(null, studyId, chapterId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={menuButton}
      >
        Rename
      </button>
      <Dialog
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) onClose?.();
        }}
        title="Rename chapter"
      >
        <form action={formAction} className="flex flex-col gap-4">
          {state?.error && <InlineError>{state.error}</InlineError>}
          {state?.message && (
            <p role="status" className="text-sm text-text-soft">{state.message}</p>
          )}
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            Title
            <input
              required
              name="title"
              maxLength={120}
              defaultValue={title}
              autoFocus
              className={inputClass}
            />
          </label>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" size="44" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="44" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

export function EditChapterPgnDialog({
  studyId,
  chapterId,
  pgn,
}: {
  studyId: string;
  chapterId: string;
  pgn: string;
}) {
  const [open, setOpen] = useState(false);
  const action = updateChapterPgnAction.bind(null, studyId, chapterId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={menuButton}>
        Edit PGN
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Edit chapter PGN"
        className="w-[min(94vw,800px)]"
      >
        <form action={formAction} className="flex flex-col gap-4">
          {state?.error && <InlineError>{state.error}</InlineError>}
          {state?.message && (
            <p role="status" className="text-sm text-text-soft">{state.message}</p>
          )}
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            PGN
            <textarea
              name="pgn"
              defaultValue={pgn}
              maxLength={MAX_FILE_BYTES}
              rows={16}
              autoFocus
              className={`${inputClass} resize-y py-3 font-mono text-sm`}
            />
          </label>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" size="44" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="44" disabled={pending}>
              {pending ? "Validating..." : "Validate and save"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
const menuButton =
  "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent";
