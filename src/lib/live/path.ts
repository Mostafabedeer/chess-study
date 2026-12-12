import type { PgnNode, PgnPath, PgnTree } from "../chess/pgn";

export interface LivePath {
  path: PgnPath | null;
  tempLine: string[];
}

export function getLivePath(
  chapterTree: PgnTree,
  sessionTree: PgnTree,
  currentPath: PgnPath | null,
): LivePath {
  if (!currentPath) return { path: null, tempLine: [] };

  const sessionLine = getLineToPath(sessionTree, currentPath);
  if (!sessionLine) return { path: null, tempLine: [] };

  for (let sharedLength = sessionLine.length; sharedLength > 0; sharedLength -= 1) {
    const sharedLine = sessionLine.slice(0, sharedLength);
    const lastSharedNode = sharedLine[sharedLine.length - 1];
    const sharedPath = findPathForPosition(chapterTree, lastSharedNode);
    if (!sharedPath) continue;

    const chapterLine = getLineToPath(chapterTree, sharedPath);
    if (
      chapterLine?.length === sharedLength &&
      chapterLine.every((node, index) => sameMove(node, sharedLine[index]))
    ) {
      return {
        path: sharedPath,
        tempLine: sessionLine.slice(sharedLength).map((node) => node.san),
      };
    }
  }

  return {
    path: null,
    tempLine: sessionLine.map((node) => node.san),
  };
}

function getLineToPath(tree: PgnTree, path: PgnPath): PgnNode[] | null {
  const nodes: PgnNode[] = [];
  let currentPath: PgnPath | null = path;

  while (currentPath) {
    const node = getNodeForPath(tree, currentPath);
    if (!node) return null;
    nodes.unshift(node);
    currentPath = getPreviousPath(tree, currentPath);
  }

  return nodes;
}

function getNodeForPath(tree: PgnTree, path: PgnPath): PgnNode | null {
  if (path.length === 0 || path.length % 2 === 0) return null;
  const line = getLineForPath(tree, path.slice(0, -1));
  return line?.[path[path.length - 1]] ?? null;
}

function getLineForPath(tree: PgnTree, linePath: PgnPath): PgnNode[] | null {
  if (linePath.length % 2 !== 0) return null;
  let line = tree.moves;

  for (let index = 0; index < linePath.length; index += 2) {
    const anchor = line[linePath[index]];
    const variation = anchor?.variations[linePath[index + 1]];
    if (!variation) return null;
    line = variation;
  }

  return line;
}

function getPreviousPath(tree: PgnTree, path: PgnPath): PgnPath | null {
  if (path.length === 0) return null;
  const linePath = path.slice(0, -1);
  const currentIndex = path[path.length - 1];
  if (currentIndex > 0) return [...linePath, currentIndex - 1];
  if (linePath.length === 0) return null;

  const parentLinePath = linePath.slice(0, -2);
  const anchorIndex = linePath[linePath.length - 2];
  return anchorIndex > 0 ? [...parentLinePath, anchorIndex - 1] : null;
}

function findPathForPosition(tree: PgnTree, position: PgnNode): PgnPath | null {
  function findInLine(line: PgnNode[], linePath: PgnPath): PgnPath | null {
    for (let index = 0; index < line.length; index += 1) {
      const node = line[index];
      const path = [...linePath, index];
      if (sameMove(node, position)) return path;

      for (let variationIndex = 0; variationIndex < node.variations.length; variationIndex += 1) {
        const variationPath = findInLine(node.variations[variationIndex], [
          ...path,
          variationIndex,
        ]);
        if (variationPath) return variationPath;
      }
    }

    return null;
  }

  return findInLine(tree.moves, []);
}

function sameMove(left: PgnNode, right: PgnNode): boolean {
  return left.ply === right.ply && left.san === right.san && left.fen === right.fen;
}