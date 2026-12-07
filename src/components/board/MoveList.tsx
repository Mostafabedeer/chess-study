"use client";

import type { PgnNode, PgnPath, PgnTree } from "@/src/lib/chess/pgn";
import {
  getMoveQualitySymbol,
  MOVE_QUALITY_COLOR_TOKENS,
  nagToSymbol,
} from "@/src/lib/chess/annotations";

export interface MoveListProps {
  tree: PgnTree;
  currentPath: PgnPath | null;
  onSelect: (path: PgnPath) => void;
}

export default function MoveList({
  tree,
  currentPath,
  onSelect,
}: MoveListProps) {
  return (
    <div className="rounded-xl border border-border bg-panel p-4 sm:p-5">
      <MoveLine
        line={tree.moves}
        linePath={[]}
        currentPath={currentPath}
        onSelect={onSelect}
      />
      {tree.result && tree.result !== "*" && (
        <p className="mt-3 font-mono text-sm text-text-muted">{tree.result}</p>
      )}
    </div>
  );
}

function MoveLine({
  line,
  linePath,
  currentPath,
  onSelect,
}: {
  line: PgnNode[];
  linePath: PgnPath;
  currentPath: PgnPath | null;
  onSelect: (path: PgnPath) => void;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[15px] leading-8">
      {line.map((node, index) => {
        const path = [...linePath, index];
        const selected =
          currentPath?.length === path.length &&
          currentPath.every((part, partIndex) => part === path[partIndex]);
        const quality = getMoveQualitySymbol(node.nags);
        const qualityColors = quality
          ? MOVE_QUALITY_COLOR_TOKENS[quality]
          : null;
        const moveNumber =
          node.ply % 2 === 1
            ? `${Math.ceil(node.ply / 2)}.`
            : index === 0
              ? `${node.ply / 2}...`
              : null;

        return (
          <span key={path.join(".")} className="contents">
            <span className="inline-flex items-baseline gap-1">
              {moveNumber && (
                <span className="text-text-muted">{moveNumber}</span>
              )}
              <button
                type="button"
                aria-label={`Go to move ${moveNumber ?? ""}${node.san}`}
                aria-current={selected ? "step" : undefined}
                onClick={() => onSelect(path)}
                className={`min-h-11 rounded px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  selected
                    ? "font-semibold ring-2 ring-accent ring-inset"
                    : "hover:bg-panel-2"
                } ${quality ? "" : "text-text"} ${
                  qualityColors
                    ? ""
                    : selected
                      ? "bg-panel-2 text-text"
                      : ""
                }`}
                style={
                  qualityColors
                    ? {
                        backgroundColor: `var(--${qualityColors.background})`,
                        color: `var(--${qualityColors.text})`,
                      }
                    : undefined
                }
              >
                {node.san}
                {node.nags.map((nag) => (
                  <sup key={nag} className="ml-0.5">
                    {nagToSymbol(nag)}
                  </sup>
                ))}
              </button>
            </span>
            {node.comment && (
              <span className="text-sm text-text-muted">{node.comment}</span>
            )}
            {node.variations.map((variation, variationIndex) => (
              <span
                key={`${path.join(".")}-variation-${variationIndex}`}
                className="basis-full pl-4 text-text-soft"
              >
                <span className="text-text-muted">(</span>
                <MoveLine
                  line={variation}
                  linePath={[...path, variationIndex]}
                  currentPath={currentPath}
                  onSelect={onSelect}
                />
                <span className="text-text-muted">)</span>
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
}
