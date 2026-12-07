import { Chess, type Square } from "chess.js";

export interface PgnNode {
  san: string;
  from: Square;
  to: Square;
  fen: string;
  ply: number;
  comment: string;
  nags: number[];
  arrows: PgnArrow[];
  highlights: PgnHighlight[];
  variations: PgnNode[][];
}

export type PgnAnnotationColor = "green" | "red" | "yellow" | "blue";

export interface PgnArrow {
  from: Square;
  to: Square;
  color: PgnAnnotationColor;
}

export interface PgnHighlight {
  square: Square;
  color: PgnAnnotationColor;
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

export interface PgnPositionReference {
  ply: number;
  san: string;
  fen: string;
}

interface ParseFrame {
  game: Chess;
  moves: PgnNode[];
  previousNode: PgnNode | null;
  previousFen: string | null;
  pendingComment: string;
  pendingArrows: PgnArrow[];
  pendingHighlights: PgnHighlight[];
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
        pendingArrows: [],
        pendingHighlights: [],
      },
    ];
    let result: string | null = null;

    for (const rawToken of tokenize(body)) {
      const frame = frames[frames.length - 1];

      if (rawToken.startsWith("{") || rawToken.startsWith(";")) {
        const rawComment = rawToken.startsWith("{")
          ? rawToken.slice(1, -1).trim()
          : rawToken.slice(1).trim();
        const { comment, arrows, highlights } = parseComment(rawComment);
        if (frame.previousNode) {
          frame.previousNode.comment = joinText(
            frame.previousNode.comment,
            comment,
          );
          frame.previousNode.arrows.push(...arrows);
          frame.previousNode.highlights.push(...highlights);
        } else {
          frame.pendingComment = joinText(frame.pendingComment, comment);
          frame.pendingArrows.push(...arrows);
          frame.pendingHighlights.push(...highlights);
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
          pendingArrows: [],
          pendingHighlights: [],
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
        if (frames.length === 1) result = token;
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
        arrows: frame.pendingArrows,
        highlights: frame.pendingHighlights,
        variations: [],
      };

      frame.moves.push(node);
      frame.previousNode = node;
      frame.previousFen = beforeFen;
      frame.pendingComment = "";
      frame.pendingArrows = [];
      frame.pendingHighlights = [];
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

export function getPathForPosition(
  tree: PgnTree,
  position: PgnPositionReference,
): PgnPath | null {
  function findInLine(line: PgnNode[], linePath: PgnPath): PgnPath | null {
    for (let index = 0; index < line.length; index += 1) {
      const node = line[index];
      const path = [...linePath, index];
      if (
        node.ply === position.ply &&
        node.san === position.san &&
        node.fen === position.fen
      ) {
        return path;
      }

      for (let variationIndex = 0; variationIndex < node.variations.length; variationIndex += 1) {
        const variationPath = findInLine(
          node.variations[variationIndex],
          [...path, variationIndex],
        );
        if (variationPath) return variationPath;
      }
    }

    return null;
  }

  return findInLine(tree.moves, []);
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

export function getLineForPath(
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

export function treeToPgn(
  tree: PgnTree,
  headers: Record<string, string> = tree.headers,
): string {
  const isSetupPosition =
    tree.initialFen !== STARTING_FEN || Object.hasOwn(headers, "FEN");
  const result = tree.result ?? headers.Result ?? "*";
  const outputHeaders = { ...headers };
  if ("Result" in outputHeaders) outputHeaders.Result = result;

  if (isSetupPosition) {
    outputHeaders.SetUp = "1";
    outputHeaders.FEN = tree.initialFen;
  } else {
    delete outputHeaders.SetUp;
    delete outputHeaders.FEN;
  }

  const headerLines = Object.entries(outputHeaders)
    .map(
      ([key, value]) =>
        `[${key} "${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`,
    )
    .join("\n");
  const moves = serializeLine(tree.moves);
  return `${headerLines}\n\n${moves}${moves ? " " : ""}${result}`.trim();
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

    if (
      isHeader &&
      (hasMoves ||
        (/^\[Event\s+"/.test(trimmed) &&
          currentLines.some((currentLine) => /^\s*\[Event\s+"/.test(currentLine))))
    ) {
      saveCurrent();
    }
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
  return (
    body.match(/\{(?:\\.|[^\\}])*\}|;[^\r\n]*|\(|\)|\$[0-9]+|[^\s{}();]+/g) ??
    []
  );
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

function parseComment(comment: string): {
  comment: string;
  arrows: PgnArrow[];
  highlights: PgnHighlight[];
} {
  const arrows: PgnArrow[] = [];
  const highlights: PgnHighlight[] = [];
  const visibleComment = comment
    .replace(/\[%cal\s+([^\]]*)\]/gi, (_match, values: string) => {
      for (const value of values.split(",")) {
        const match = value.trim().match(/^([GRYB])([a-h][1-8])([a-h][1-8])$/i);
        if (match) {
          arrows.push({
            color: annotationColor(match[1]),
            from: match[2] as Square,
            to: match[3] as Square,
          });
        }
      }
      return " ";
    })
    .replace(/\[%csl\s+([^\]]*)\]/gi, (_match, values: string) => {
      for (const value of values.split(",")) {
        const match = value.trim().match(/^([GRYB])([a-h][1-8])$/i);
        if (match) {
          highlights.push({
            color: annotationColor(match[1]),
            square: match[2] as Square,
          });
        }
      }
      return " ";
    })
    .replace(/\\([\\{}])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return { comment: visibleComment, arrows, highlights };
}

function annotationColor(letter: string): PgnAnnotationColor {
  switch (letter.toUpperCase()) {
    case "G":
      return "green";
    case "R":
      return "red";
    case "Y":
      return "yellow";
    default:
      return "blue";
  }
}

function serializeLine(line: PgnNode[]): string {
  const tokens: string[] = [];
  for (const node of line) {
    const moveNumber =
      node.ply % 2 === 1
        ? `${Math.ceil(node.ply / 2)}.`
        : `${node.ply / 2}...`;
    tokens.push(moveNumber, node.san);
    for (const nag of node.nags) tokens.push(serializeNag(nag));

    const comment = serializeComment(node);
    if (comment) tokens.push(comment);
    for (const variation of node.variations) {
      tokens.push(`(${serializeLine(variation)})`);
    }
  }
  return tokens.join(" ");
}

function serializeNag(nag: number): string {
  return `$${nag}`;
}

function serializeComment(node: PgnNode): string {
  const directives: string[] = [];
  if (node.arrows.length) {
    directives.push(
      `[%cal ${node.arrows.map((arrow) => `${annotationLetter(arrow.color)}${arrow.from}${arrow.to}`).join(",")}]`,
    );
  }
  if (node.highlights.length) {
    directives.push(
      `[%csl ${node.highlights.map((highlight) => `${annotationLetter(highlight.color)}${highlight.square}`).join(",")}]`,
    );
  }

  const text = [node.comment.trim(), ...directives].filter(Boolean).join(" ");
  if (!text) return "";
  return `{${text.replace(/\\/g, "\\\\").replace(/[{}]/g, "\\$&")}}`;
}

function annotationLetter(color: PgnAnnotationColor): string {
  switch (color) {
    case "green":
      return "G";
    case "red":
      return "R";
    case "yellow":
      return "Y";
    case "blue":
      return "B";
  }
}
