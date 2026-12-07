"use client";

import {
  useCallback,
  useMemo,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";

export interface BoardDisplayOptions {
  moveAnnotations: boolean;
  coordinates: boolean;
}

const STORAGE_KEY = "chess-study-board-display-v1";
const CHANGE_EVENT = "chess-study-board-display-change";
const DEFAULT_OPTIONS: BoardDisplayOptions = {
  moveAnnotations: true,
  coordinates: true,
};
const DEFAULT_STORAGE_VALUE = JSON.stringify(DEFAULT_OPTIONS);
let fallbackStorageValue: string | null = null;

function parseOptions(value: string): BoardDisplayOptions {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === "object" && parsed !== null) {
      const saved = parsed as Record<string, unknown>;
      return {
        moveAnnotations:
          typeof saved.moveAnnotations === "boolean"
            ? saved.moveAnnotations
            : DEFAULT_OPTIONS.moveAnnotations,
        coordinates:
          typeof saved.coordinates === "boolean"
            ? saved.coordinates
            : DEFAULT_OPTIONS.coordinates,
      };
    }
  } catch {
    // Ignore invalid saved preferences.
  }
  return DEFAULT_OPTIONS;
}

function getSnapshot(): string {
  try {
    return (
      window.localStorage.getItem(STORAGE_KEY) ??
      fallbackStorageValue ??
      DEFAULT_STORAGE_VALUE
    );
  } catch {
    return fallbackStorageValue ?? DEFAULT_STORAGE_VALUE;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function useBoardDisplayOptions() {
  const savedValue = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => DEFAULT_STORAGE_VALUE,
  );
  const options = useMemo(() => parseOptions(savedValue), [savedValue]);
  const setOptions = useCallback<Dispatch<SetStateAction<BoardDisplayOptions>>>(
    (update) => {
      const current = parseOptions(getSnapshot());
      const next = typeof update === "function" ? update(current) : update;
      const serialized = JSON.stringify(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, serialized);
      } catch {
        fallbackStorageValue = serialized;
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [],
  );

  return { options, setOptions };
}