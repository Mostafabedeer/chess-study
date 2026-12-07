"use client";

import { useId, useState } from "react";
import type { BoardDisplayOptions as BoardDisplayOptionsState } from "@/src/components/board/useBoardDisplayOptions";

export default function BoardDisplayOptions({
  options,
  onChange,
}: {
  options: BoardDisplayOptionsState;
  onChange: (options: BoardDisplayOptionsState) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="board-display-options relative z-10 mx-auto flex w-full max-w-[560px] justify-end">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center rounded-lg bg-panel-2 px-3 text-sm text-text-soft outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
      >
        Display options
      </button>
      {open && (
        <div
          id={`${id}-options`}
          role="group"
          aria-label="Board display options"
          className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-border bg-panel p-2 shadow-xl"
        >
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-text-soft hover:bg-panel-2">
            <input
              type="checkbox"
              checked={options.moveAnnotations}
              onChange={(event) =>
                onChange({ ...options, moveAnnotations: event.target.checked })
              }
              className="size-4 accent-accent"
            />
            Show move annotations
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-text-soft hover:bg-panel-2">
            <input
              type="checkbox"
              checked={options.coordinates}
              onChange={(event) =>
                onChange({ ...options, coordinates: event.target.checked })
              }
              className="size-4 accent-accent"
            />
            Show coordinates
          </label>
        </div>
      )}
    </div>
  );
}