"use client";

import { useActionState, useState } from "react";
import Dialog from "@/src/components/ui/Dialog";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import {
  createChapterAction,
  importPgnAction,
  renameChapterAction,
  updateChapterPgnAction,
} from "@/src/lib/data/study-actions";
import type { ActionState } from "@/src/lib/data/types";

const initialState: ActionState | null = null;
const MAX_FILE_BYTES = 1_048_576;

export function AddChapterDialog({ studyId }: { studyId: string }) {
  const [open, setOpen] = useState(false);
  const action = createChapterAction.bind(null, studyId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={actionButton}>
        + Add chapter
      </button>
      <Dialog open={open} onOpenChange={setOpen} title="Add chapter">
        <form action={formAction} className="flex flex-col gap-5">
          {state?.error && <InlineError>{state.error}</InlineError>}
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
            <select name="orientation" defaultValue="white" className={inputClass}>
              <option value="white">White at bottom</option>
              <option value="black">Black at bottom</option>
            </select>
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Adding..." : "Add chapter"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

export function ImportPgnDialog({ studyId }: { studyId: string }) {
  const [open, setOpen] = useState(false);
  const [pgnText, setPgnText] = useState("");
  const [fileError, setFileError] = useState("");
  const action = importPgnAction.bind(null, studyId);
  const [state, formAction, pending] = useActionState(action, initialState);

  async function loadFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pgn")) {
      setFileError("Choose a .pgn file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("PGN files must be 1 MB or smaller.");
      return;
    }
    try {
      setPgnText(await file.text());
      setFileError("");
    } catch {
      setFileError("Could not read the selected PGN file.");
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={actionButton}>
        Import PGN
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Import PGN"
        className="w-[min(94vw,720px)]"
      >
        <p className="mb-5 text-sm text-text-muted">
          Add games from a PGN file or paste PGN text. Each valid game becomes a chapter.
        </p>
        <form action={formAction} className="flex flex-col gap-5">
          {fileError && <InlineError>{fileError}</InlineError>}
          {state?.error && <InlineError>{state.error}</InlineError>}
          {state?.message && (
            <p role="status" className="rounded-lg border border-border bg-panel-2 px-4 py-3 text-sm text-text-soft">
              {state.message}
            </p>
          )}
          <div className="rounded-xl border border-dashed border-border bg-background p-5 text-center">
            <p className="mb-3 text-sm text-text-muted">Choose a .pgn file (maximum 1 MB)</p>
            <label className={`${secondaryButton} cursor-pointer`}>
              Choose file
              <input
                type="file"
                accept=".pgn"
                className="sr-only"
                onChange={(event) => {
                  void loadFile(event.currentTarget.files?.[0]);
                }}
              />
            </label>
          </div>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Or paste PGN text
            <textarea
              required
              name="pgnText"
              value={pgnText}
              onChange={(event) => setPgnText(event.target.value)}
              rows={10}
              className={`${inputClass} resize-y py-3 font-mono text-sm`}
            />
          </label>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Importing..." : "Import"}
            </button>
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
}: {
  studyId: string;
  chapterId: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const action = renameChapterAction.bind(null, studyId, chapterId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={menuButton}>
        Rename
      </button>
      <Dialog open={open} onOpenChange={setOpen} title="Rename chapter">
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
            <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Saving..." : "Save"}
            </button>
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
            <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Validating..." : "Validate and save"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
const actionButton =
  "flex h-11 w-full items-center justify-center rounded-lg border border-dashed border-border text-accent outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent";
const menuButton =
  "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent";
