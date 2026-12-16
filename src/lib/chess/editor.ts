import { Chess, type PieceSymbol, type Square } from "chess.js";
import {
  getLineForPath,
  getNodeForPath,
  type PgnNode,
  type PgnPath,
  type PgnTree,
} from "@/src/lib/chess/pgn";

export interface EditorSnapshot {
  tree: PgnTree;
  orientation: "white" | "black";
  currentPath: PgnPath | null;
}

export interface StudyEditorState extends EditorSnapshot {
  undoStack: EditorSnapshot[];
  redoStack: EditorSnapshot[];
  revision: number;
  lastEditGroup: "comment" | null;
}

export type StudyEditorAction =
  | { type: "select"; path: PgnPath | null }
  | {
      type: "play";
      from: Square;
      to: Square;
      promotion?: PieceSymbol;
    }
  | { type: "comment"; value: string }
  | { type: "toggle-nag"; nag: number }
  | {
      type: "annotations";
      arrows: PgnNode["arrows"];
      highlights: PgnNode["highlights"];
    }
  | { type: "delete-from-here" }
  | { type: "promote-variation"; variationIndex?: number }
  | { type: "flip" }
  | { type: "undo" }
  | { type: "redo" };

export type PlayMoveResult =
  | { kind: "changed"; tree: PgnTree; path: PgnPath }
  | { kind: "promotion"; choices: PieceSymbol[] }
  | { kind: "unchanged" };

const MOVE_SYMBOL_NAGS = new Set([1, 2, 3, 4, 5, 6]);
const POSITION_SYMBOL_NAGS = new Set([10, 14, 15, 16, 17]);
const PROMOTION_ORDER: PieceSymbol[] = ["q", "r", "b", "n"];

export function createStudyEditorState(
  tree: PgnTree,
  orientation: "white" | "black",
): StudyEditorState {
  return {
    tree,
    orientation,
    currentPath: null,
    undoStack: [],
    redoStack: [],
    revision: 0,
    lastEditGroup: null,
  };
}

export function getPositionFen(
  tree: PgnTree,
  path: PgnPath | null,
): string {
  return path ? (getNodeForPath(tree, path)?.fen ?? tree.initialFen) : tree.initialFen;
}

export function getLegalDestinations(
  tree: PgnTree,
  path: PgnPath | null,
): Map<Square, Square[]> {
  const game = new Chess(getPositionFen(tree, path));
  const destinations = new Map<Square, Square[]>();
  for (const move of game.moves({ verbose: true })) {
    const squares = destinations.get(move.from) ?? [];
    if (!squares.includes(move.to)) squares.push(move.to);
    destinations.set(move.from, squares);
  }
  return destinations;
}

export function playEditorMove(
  tree: PgnTree,
  currentPath: PgnPath | null,
  from: Square,
  to: Square,
  promotion?: PieceSymbol,
): PlayMoveResult {
  const game = new Chess(getPositionFen(tree, currentPath));
  const candidates = game
    .moves({ verbose: true })
    .filter((move) => move.from === from && move.to === to);
  if (!candidates.length) return { kind: "unchanged" };

  const availablePromotions = new Set(
    candidates.flatMap((move) => (move.promotion ? [move.promotion] : [])),
  );
  const promotionChoices = PROMOTION_ORDER.filter((piece) =>
    availablePromotions.has(piece),
  );
  if (promotionChoices.length && !promotion) {
    return { kind: "promotion", choices: promotionChoices };
  }
  const candidate = candidates.find((move) =>
    promotion ? move.promotion === promotion : !move.promotion,
  );
  if (!candidate) return { kind: "unchanged" };

  const beforeFen = game.fen();
  const turn = game.turn();
  const move = game.move({
    from,
    to,
    ...(promotion ? { promotion } : {}),
  });
  const node: PgnNode = {
    san: move.san,
    from: move.from,
    to: move.to,
    fen: game.fen(),
    ply: (Number(beforeFen.split(" ")[5] ?? "1") - 1) * 2 +
      (turn === "w" ? 1 : 2),
    comment: "",
    clock: null,
    nags: [],
    arrows: [],
    highlights: [],
    variations: [],
  };
  const updatedTree = structuredClone(tree);
  const linePath = currentPath?.slice(0, -1) ?? [];
  const currentIndex = currentPath?.at(-1) ?? -1;
  const nextIndex = currentIndex + 1;
  const line = getLineForPath(updatedTree, linePath);
  if (!line) return { kind: "unchanged" };

  if (nextIndex < line.length) {
    const existing = line[nextIndex];
    if (existing.san === node.san && existing.fen === node.fen) {
      return {
        kind: "changed",
        tree,
        path: [...linePath, nextIndex],
      };
    }
    const existingVariationIndex = existing.variations.findIndex(
      (variation) =>
        variation[0]?.san === node.san && variation[0]?.fen === node.fen,
    );
    if (existingVariationIndex >= 0) {
      return {
        kind: "changed",
        tree,
        path: [...linePath, nextIndex, existingVariationIndex, 0],
      };
    }
    existing.variations.push([node]);
    return {
      kind: "changed",
      tree: updatedTree,
      path: [...linePath, nextIndex, existing.variations.length - 1, 0],
    };
  }

  line.push(node);
  return {
    kind: "changed",
    tree: updatedTree,
    path: [...linePath, nextIndex],
  };
}

export function studyEditorReducer(
  state: StudyEditorState,
  action: StudyEditorAction,
): StudyEditorState {
  if (action.type === "select") {
    return {
      ...state,
      currentPath: action.path,
      lastEditGroup: null,
    };
  }
  if (action.type === "undo") return undo(state);
  if (action.type === "redo") return redo(state);

  let next: EditorSnapshot | null = null;
  switch (action.type) {
    case "play": {
      const result = playEditorMove(
        state.tree,
        state.currentPath,
        action.from,
        action.to,
        action.promotion,
      );
      if (result.kind !== "changed") return state;
      if (result.tree === state.tree) {
        return { ...state, currentPath: result.path };
      }
      next = { ...state, tree: result.tree, currentPath: result.path };
      break;
    }
    case "comment": {
      if (action.value.length > 5000 || !state.currentPath) return state;
      const updated = updateNodeAtPath(state.tree, state.currentPath, (node) => {
        if (node.comment === action.value) return false;
        node.comment = action.value;
        return true;
      });
      return updated ? commit(state, { ...state, tree: updated }, "comment") : state;
    }
    case "toggle-nag": {
      if (!state.currentPath) return state;
      const group = POSITION_SYMBOL_NAGS.has(action.nag)
        ? POSITION_SYMBOL_NAGS
        : MOVE_SYMBOL_NAGS;
      const updated = updateNodeAtPath(state.tree, state.currentPath, (node) => {
        const selected = node.nags.includes(action.nag);
        node.nags = node.nags.filter((nag) => !group.has(nag));
        if (!selected) node.nags.push(action.nag);
        return true;
      });
      if (!updated) return state;
      next = { ...state, tree: updated };
      break;
    }
    case "annotations": {
      if (state.currentPath === null) {
        next = {
          ...state,
          tree: {
            ...state.tree,
            rootArrows: [...action.arrows],
            rootHighlights: [...action.highlights],
          },
        };
        break;
      }
      const updated = updateNodeAtPath(state.tree, state.currentPath, (node) => {
        node.arrows = action.arrows;
        node.highlights = action.highlights;
        return true;
      });
      if (!updated) return state;
      next = { ...state, tree: updated };
      break;
    }
    case "delete-from-here": {
      if (!state.currentPath) return state;
      const path = state.currentPath;
      const linePath = path.slice(0, -1);
      const index = path[path.length - 1];
      const tree = structuredClone(state.tree);
      const line = getLineForPath(tree, linePath);
      if (!line || index >= line.length) return state;
      line.splice(index);

      let currentPath: PgnPath | null =
        index > 0 ? [...linePath, index - 1] : null;
      if (linePath.length >= 2 && line.length === 0) {
        const parentLine = getLineForPath(tree, linePath.slice(0, -2));
        const anchorIndex = linePath[linePath.length - 2];
        const variationIndex = linePath[linePath.length - 1];
        const anchor = parentLine?.[anchorIndex];
        anchor?.variations.splice(variationIndex, 1);
        currentPath =
          parentLine && anchor ? [...linePath.slice(0, -2), anchorIndex] : null;
      } else if (index === 0 && linePath.length > 0) {
        currentPath = [
          ...linePath.slice(0, -2),
          linePath[linePath.length - 2],
        ];
      }
      next = { ...state, tree, currentPath };
      break;
    }
    case "promote-variation": {
      const result = promoteSelectedVariation(
        state.tree,
        state.currentPath,
        action.variationIndex,
      );
      if (!result) return state;
      next = { ...state, tree: result.tree, currentPath: result.path };
      break;
    }
    case "flip":
      next = {
        ...state,
        orientation: state.orientation === "white" ? "black" : "white",
      };
      break;
  }

  return next ? commit(state, next) : state;
}

function promoteSelectedVariation(
  currentTree: PgnTree,
  path: PgnPath | null,
  requestedVariationIndex?: number,
): { tree: PgnTree; path: PgnPath } | null {
  if (!path) return null;
  let parentLinePath: PgnPath;
  let anchorIndex: number;
  let variationIndex: number;

  if (path.length >= 3) {
    parentLinePath = path.slice(0, -3);
    anchorIndex = path[path.length - 3];
    variationIndex = path[path.length - 2];
  } else {
    const node = getNodeForPath(currentTree, path);
    if (!node?.variations.length) return null;
    parentLinePath = path.slice(0, -1);
    anchorIndex = path[path.length - 1];
    variationIndex = requestedVariationIndex ?? 0;
  }

  const tree = structuredClone(currentTree);
  const parentLine = getLineForPath(tree, parentLinePath);
  const mainNode = parentLine?.[anchorIndex];
  const promotedLine = mainNode?.variations[variationIndex];
  if (!parentLine || !mainNode || !promotedLine?.length) return null;

  const oldContinuation = parentLine.slice(anchorIndex + 1);
  const otherVariations = mainNode.variations.filter(
    (_variation, index) => index !== variationIndex,
  );
  const promotedNode = promotedLine[0];
  promotedNode.variations = [
    ...promotedNode.variations,
    ...otherVariations,
    [mainNode, ...oldContinuation],
  ];
  parentLine.splice(
    anchorIndex,
    parentLine.length - anchorIndex,
    promotedNode,
    ...promotedLine.slice(1),
  );
  return {
    tree,
    path: [...parentLinePath, anchorIndex],
  };
}

function commit(
  state: StudyEditorState,
  next: EditorSnapshot,
  group: StudyEditorState["lastEditGroup"] = null,
): StudyEditorState {
  return {
    ...next,
    undoStack:
      group && state.lastEditGroup === group
        ? state.undoStack
        : [...state.undoStack, snapshot(state)],
    redoStack: [],
    revision: state.revision + 1,
    lastEditGroup: group,
  };
}

function undo(state: StudyEditorState): StudyEditorState {
  const previous = state.undoStack.at(-1);
  if (!previous) return state;
  return {
    ...previous,
    undoStack: state.undoStack.slice(0, -1),
    redoStack: [...state.redoStack, snapshot(state)],
    revision: state.revision + 1,
    lastEditGroup: null,
  };
}

function redo(state: StudyEditorState): StudyEditorState {
  const next = state.redoStack.at(-1);
  if (!next) return state;
  return {
    ...next,
    undoStack: [...state.undoStack, snapshot(state)],
    redoStack: state.redoStack.slice(0, -1),
    revision: state.revision + 1,
    lastEditGroup: null,
  };
}

function snapshot(state: EditorSnapshot): EditorSnapshot {
  return {
    tree: state.tree,
    orientation: state.orientation,
    currentPath: state.currentPath,
  };
}

function updateNodeAtPath(
  currentTree: PgnTree,
  path: PgnPath,
  update: (node: PgnNode) => boolean,
): PgnTree | null {
  const tree = { ...currentTree, moves: [...currentTree.moves] };
  let line = tree.moves;

  for (let offset = 0; offset < path.length; ) {
    const nodeIndex = path[offset];
    const existing = line[nodeIndex];
    if (!existing) return null;
    const node: PgnNode = {
      ...existing,
      nags: [...existing.nags],
      arrows: [...existing.arrows],
      highlights: [...existing.highlights],
      variations: [...existing.variations],
    };
    line[nodeIndex] = node;
    if (offset === path.length - 1) {
      return update(node) ? tree : null;
    }

    const variationIndex = path[offset + 1];
    const variation = node.variations[variationIndex];
    if (!variation) return null;
    const updatedVariation = [...variation];
    node.variations[variationIndex] = updatedVariation;
    line = updatedVariation;
    offset += 2;
  }
  return null;
}
