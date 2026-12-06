import { Chess, type Square } from "chess.js";

export interface PgnNode {
  san: string;
  from: Square;
  to: Square;
  fen: string;
  ply: number;
  comment: string;
  nags: number[];
  variations: PgnNode[][];
}

export interface PgnTree {
  headers: Record<string, string>;
  initialFen: string;
  moves: PgnNode[];
  result: string | null;
}

export type PgnParseResult =
  | { ok: true; tree: PgnTree }
  | { ok: false; error: string };

export type PgnPath = number[];

interface ParseFrame {
  game: Chess;
  moves: PgnNode[];
  previousNode: PgnNode | null;
  previousFen: string | null;
  pendingComment: string;
}

const STARTING_FEN = new Chess().fen();
const RESULTS = new Set(["1-0", "0-1", "1/2-1/2", "*"]);
const ANNOTATION_NAGS: Record<string, number> = {
  "!": 1,
  "?": 2,
  "!!": 3,
  "??": 4,
  "!?": 5,
  "?!": 6,
};

export function parsePgn(pgn: string): PgnParseResult {
  try {
    const { headers, body } = splitHeaders(pgn);
    const setupFen = headers.FEN;

    if (headers.SetUp === "1" && !setupFen) {
      return {
        ok: false,
        error: "PGN declares a setup position but has no FEN header.",
      };
    }

    const initialFen = setupFen ?? STARTING_FEN;
    const mainGame = new Chess(initialFen);
    const frames: ParseFrame[] = [
      {
        game: mainGame,
        moves: [],
        previousNode: null,
        previousFen: null,
        pendingComment: "",
      },
    ];
    let result: string | null = null;

    for (const rawToken of tokenize(body)) {
      const frame = frames[frames.length - 1];

      if (rawToken.startsWith("{") || rawToken.startsWith(";")) {
        const comment = rawToken.startsWith("{")
          ? rawToken.slice(1, -1).trim()
          : rawToken.slice(1).trim();
        if (frame.previousNode) {
          frame.previousNode.comment = joinText(
            frame.previousNode.comment,
            comment,
          );
        } else {
          frame.pendingComment = joinText(frame.pendingComment, comment);
        }
        continue;
      }

      if (rawToken === "(") {
        if (!frame.previousNode || !frame.previousFen) {
          throw new Error("A variation must follow a move.");
        }
        frames.push({
          game: new Chess(frame.previousFen),
          moves: [],
          previousNode: null,
          previousFen: null,
          pendingComment: "",
        });
        continue;
      }

      if (rawToken === ")") {
        if (frames.length === 1) {
          throw new Error("Unexpected closing variation parenthesis.");
        }
        const variation = frames.pop()!;
        if (variation.moves.length === 0) {
          throw new Error("A variation cannot be empty.");
        }
        frames[frames.length - 1].previousNode!.variations.push(
          variation.moves,
        );
        continue;
      }

      const token = removeMoveNumber(rawToken);
      if (!token || isMoveNumber(token) || token === "e.p." || token === "ep") {
        continue;
      }
      if (RESULTS.has(token)) {
        result = token;
        continue;
      }

      if (token.startsWith("$")) {
        if (!frame.previousNode) {
          throw new Error("A numeric annotation must follow a move.");
        }
        const nag = Number(token.slice(1));
        if (!Number.isInteger(nag) || nag < 0 || nag > 255) {
          throw new Error(`Invalid numeric annotation: ${token}`);
        }
        frame.previousNode.nags.push(nag);
        continue;
      }

      const { san, nag } = removeAnnotation(token);
      const beforeFen = frame.game.fen();
      const turn = frame.game.turn();
      const fullmove = Number(beforeFen.split(" ")[5] ?? "1");
      const move = frame.game.move(san);
      const node: PgnNode = {
        san: move.san,
        from: move.from,
        to: move.to,
        fen: frame.game.fen(),
        ply: (fullmove - 1) * 2 + (turn === "w" ? 1 : 2),
        comment: frame.pendingComment,
        nags: nag ? [nag] : [],
        variations: [],
      };

      frame.moves.push(node);
      frame.previousNode = node;
      frame.previousFen = beforeFen;
      frame.pendingComment = "";
    }

    if (frames.length !== 1) {
      throw new Error("A variation is missing its closing parenthesis.");
    }

    return {
      ok: true,
      tree: {
        headers,
        initialFen,
        moves: frames[0].moves,
        result,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown PGN error.";
    return { ok: false, error: `Invalid PGN: ${message}` };
  }
}

export function getMainLine(tree: PgnTree): PgnNode[] {
  return tree.moves;
}

export function getNodeForPath(
  tree: PgnTree,
  path: PgnPath,
): PgnNode | null {
  if (path.length === 0 || path.length % 2 === 0) return null;
  const line = getLineForPath(tree, path.slice(0, -1));
  return line?.[path[path.length - 1]] ?? null;
}

export function getNextPath(
  tree: PgnTree,
  path: PgnPath,
): PgnPath | null {
  const linePath = path.slice(0, -1);
  const line = getLineForPath(tree, linePath);
  const nextIndex = path[path.length - 1] + 1;
  return line && nextIndex < line.length ? [...linePath, nextIndex] : null;
}

export function getPreviousPath(
  tree: PgnTree,
  path: PgnPath,
): PgnPath | null {
  if (path.length === 0) return null;
  const linePath = path.slice(0, -1);
  const currentIndex = path[path.length - 1];
  if (currentIndex > 0) return [...linePath, currentIndex - 1];
  if (linePath.length === 0) return null;

  const parentLinePath = linePath.slice(0, -2);
  const anchorIndex = linePath[linePath.length - 2];
  return anchorIndex > 0 ? [...parentLinePath, anchorIndex - 1] : null;
}

export function getNextNode(
  tree: PgnTree,
  path: PgnPath,
): PgnNode | null {
  const nextPath = getNextPath(tree, path);
  return nextPath ? getNodeForPath(tree, nextPath) : null;
}

export function getPreviousNode(
  tree: PgnTree,
  path: PgnPath,
): PgnNode | null {
  const previousPath = getPreviousPath(tree, path);
  return previousPath ? getNodeForPath(tree, previousPath) : null;
}

export function splitPgnGames(pgn: string): string[] {
  const games: string[] = [];
  let currentLines: string[] = [];
  let hasMoves = false;
  let lastLineWasResult = false;
  const lines = pgn.replace(/^\uFEFF/, "").split(/\r?\n/);

  const saveCurrent = () => {
    const game = currentLines.join("\n").trim();
    if (game) games.push(game);
    currentLines = [];
    hasMoves = false;
    lastLineWasResult = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const isHeader = /^\[[A-Za-z0-9_]+\s+"/.test(trimmed);

    if (!trimmed) {
      if (lastLineWasResult) {
        saveCurrent();
      } else {
        currentLines.push(line);
      }
      continue;
    }

    if (isHeader && hasMoves) saveCurrent();
    currentLines.push(line);

    if (trimmed && !isHeader && !trimmed.startsWith("%")) {
      hasMoves = true;
      lastLineWasResult = /(?:^|\s)(?:1-0|0-1|1\/2-1\/2|\*)\s*$/.test(trimmed);
    } else {
      lastLineWasResult = false;
    }
  }

  saveCurrent();
  return games;
}

function getLineForPath(
  tree: PgnTree,
  linePath: PgnPath,
): PgnNode[] | null {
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

function splitHeaders(pgn: string): {
  headers: Record<string, string>;
  body: string;
} {
  const headers: Record<string, string> = {};
  const lines = pgn.replace(/^\uFEFF/, "").split(/\r?\n/);
  let bodyStart = 0;

  while (bodyStart < lines.length) {
    const line = lines[bodyStart].trim();
    if (!line) {
      bodyStart += 1;
      continue;
    }

    const match = line.match(/^\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]$/);
    if (!match) break;
    headers[match[1]] = match[2].replace(/\\(["\\])/g, "$1");
    bodyStart += 1;
  }

  return { headers, body: lines.slice(bodyStart).join("\n") };
}

function tokenize(body: string): string[] {
  return body.match(/\{[^}]*\}|;[^\r\n]*|\(|\)|\$[0-9]+|[^\s{}();]+/g) ?? [];
}

function removeMoveNumber(token: string): string {
  return token.replace(/^\d+\.(?:\.\.)?/, "");
}

function isMoveNumber(token: string): boolean {
  return /^\d+\.(?:\.\.)?$/.test(token);
}

function removeAnnotation(token: string): { san: string; nag?: number } {
  const annotation = token.match(/([!?]+)$/)?.[1];
  return {
    san: annotation ? token.slice(0, -annotation.length) : token,
    nag: annotation ? ANNOTATION_NAGS[annotation] : undefined,
  };
}

function joinText(first: string, second: string): string {
  return [first, second].filter(Boolean).join(" ");
}
