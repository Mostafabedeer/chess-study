"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import { parsePgnGame, type PgnGameInput } from "@/src/lib/chess/pgn-import";
import { splitPgnGames } from "@/src/lib/chess/pgn";
import {
  importGamesBatchAction,
  importPgnChaptersBatchAction,
  type BatchImportFailure,
} from "@/src/lib/data/game-actions";

type Destination = "games" | "study";
type StudyOption = { id: string; title: string };
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_DEMO_FILE_BYTES = 200 * 1024;
const BATCH_SIZE = 200;

export default function PgnImportDialog({
  studies,
  defaultDestination,
  defaultStudyId,
  demoMode,
}: {
  studies: StudyOption[];
  defaultDestination: Destination;
  defaultStudyId?: string;
  demoMode: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [destination, setDestination] = useState(defaultDestination);
  const [studyId, setStudyId] = useState(defaultStudyId ?? studies[0]?.id ?? "");
  const [pgnText, setPgnText] = useState("");
  const [fileError, setFileError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [summary, setSummary] = useState("");
  const [failures, setFailures] = useState<BatchImportFailure[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pgn")) {
      setFileError("Choose a .pgn file.");
      return;
    }
    const maxBytes = demoMode ? MAX_DEMO_FILE_BYTES : MAX_FILE_BYTES;
    if (file.size > maxBytes) {
      setFileError(
        demoMode
          ? "PGN files in demo mode must be 200 KB or smaller."
          : "PGN files must be 20 MB or smaller.",
      );
      return;
    }
    try {
      setPgnText(await file.text());
      setFileError("");
      setSummary("");
      setFailures([]);
    } catch (cause) {
      setFileError(
        cause instanceof Error ? cause.message : "Could not read the selected PGN file.",
      );
    }
  }

  async function importPgn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");
    setSummary("");
    setFailures([]);
    if (destination === "study" && !studyId) {
      setRequestError("Choose a study first.");
      return;
    }

    const sourceBytes = new TextEncoder().encode(pgnText).byteLength;
    const maxBytes = demoMode ? MAX_DEMO_FILE_BYTES : MAX_FILE_BYTES;
    if (sourceBytes === 0) {
      setRequestError("Choose a PGN file or paste PGN text.");
      return;
    }
    if (sourceBytes > maxBytes) {
      setRequestError(
        demoMode
          ? "PGN files in demo mode must be 200 KB or smaller."
          : "PGN files must be 20 MB or smaller.",
      );
      return;
    }

    const rawGames = splitPgnGames(pgnText);
    if (rawGames.length === 0) {
      setRequestError("No PGN games were found.");
      return;
    }

    setBusy(true);
    setProgress(0);
    const validGames: PgnGameInput[] = [];
    const failedGames: BatchImportFailure[] = [];
    let inserted = 0;
    let duplicates = 0;
    let completed = 0;

    try {
      for (const [index, pgn] of rawGames.entries()) {
        const result = await parsePgnGame(pgn, index + 1);
        if (result.ok) validGames.push({ gameNumber: index + 1, pgn });
        else {
          failedGames.push({
            gameNumber: result.gameNumber,
            reason: result.reason,
          });
        }
        completed += 1;
        if (completed % 25 === 0 || completed === rawGames.length) {
          setProgress(Math.round((completed / rawGames.length) * 70));
          await new Promise((resolve) => window.setTimeout(resolve, 0));
        }
      }

      for (let offset = 0; offset < validGames.length; offset += BATCH_SIZE) {
        const batch = validGames.slice(offset, offset + BATCH_SIZE);
        if (destination === "games") {
          const result = await importGamesBatchAction(batch, sourceBytes);
          inserted += result.inserted;
          duplicates += result.duplicates;
          failedGames.push(...result.failures);
        } else {
          const result = await importPgnChaptersBatchAction(
            studyId,
            batch,
            sourceBytes,
          );
          inserted += result.imported;
          failedGames.push(...result.failures);
        }
        setProgress(
          70 +
            Math.round(
              ((offset + batch.length) / Math.max(validGames.length, 1)) * 30,
            ),
        );
      }

      setFailures(failedGames);
      setSummary(
        destination === "games"
          ? `Imported ${inserted} games, ${duplicates} duplicates skipped, ${failedGames.length} failed`
          : `Added ${inserted} chapters, ${failedGames.length} failed`,
      );
      router.refresh();
    } catch (cause) {
      setFailures(failedGames);
      setRequestError(
        cause instanceof Error ? cause.message : "The PGN import failed.",
      );
      setSummary(
        destination === "games"
          ? `Imported ${inserted} games, ${duplicates} duplicates skipped, ${failedGames.length} failed`
          : `Added ${inserted} chapters, ${failedGames.length} failed`,
      );
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent"
      >
        Import PGN
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Import PGN"
        className="w-[min(94vw,760px)]"
      >
        <form onSubmit={importPgn} className="flex flex-col gap-5">
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            Import destination
            <select
              value={destination}
              onChange={(event) =>
                setDestination(event.target.value === "study" ? "study" : "games")
              }
              className={inputClass}
              disabled={busy}
            >
              <option value="games">Add to games database</option>
              <option value="study">Add as chapters of a study</option>
            </select>
          </label>
          {destination === "study" && (
            <label className="flex flex-col gap-2 text-sm text-text-soft">
              Study
              <select
                value={studyId}
                onChange={(event) => setStudyId(event.target.value)}
                className={inputClass}
                disabled={busy || studies.length === 0}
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
          )}
          <div className="rounded-xl border border-dashed border-border bg-background p-5 text-center">
            <p className="mb-3 text-sm text-text-muted">
              Choose a .pgn file (maximum {demoMode ? "200 KB" : "20 MB"})
            </p>
            <label className={secondaryButton}>
              Choose file
              <input
                type="file"
                accept=".pgn"
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  void loadFile(event.currentTarget.files?.[0]);
                }}
              />
            </label>
          </div>
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            PGN text
            <textarea
              value={pgnText}
              onChange={(event) => setPgnText(event.target.value)}
              rows={10}
              disabled={busy}
              className={`${inputClass} resize-y py-3 font-mono text-sm`}
              placeholder="Paste PGN here"
            />
          </label>
          {fileError && <InlineError>{fileError}</InlineError>}
          {requestError && <InlineError>{requestError}</InlineError>}
          {progress !== null && (
            <div>
              <label
                htmlFor="pgn-import-progress"
                className="mb-2 block text-sm text-text-muted"
              >
                Importing PGN: {progress}%
              </label>
              <progress
                id="pgn-import-progress"
                value={progress}
                max={100}
                className="h-2 w-full accent-accent"
              />
            </div>
          )}
          {summary && (
            <p role="status" className="rounded-lg border border-border bg-panel-2 px-4 py-3 text-sm text-text-soft">
              {summary}
            </p>
          )}
          {failures.length > 0 && (
            <details className="rounded-lg border border-border bg-background p-4">
              <summary className="cursor-pointer text-sm font-medium text-text-soft">
                Show failed games ({failures.length})
              </summary>
              <ul className="mt-3 max-h-48 list-inside list-disc space-y-1 overflow-y-auto text-sm text-text-muted">
                {failures.map((failure, index) => (
                  <li key={`${failure.gameNumber}-${index}`}>
                    Game {failure.gameNumber}: {failure.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={secondaryButton}
            >
              Close
            </button>
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy ? "Importing..." : "Import"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
