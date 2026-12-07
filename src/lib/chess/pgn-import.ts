import { parsePgn, type PgnNode } from "@/src/lib/chess/pgn";

export interface PgnGameInput {
  gameNumber: number;
  pgn: string;
}

export interface ImportedPgnGame extends PgnGameInput {
  white: string | null;
  black: string | null;
  whiteElo: number | null;
  blackElo: number | null;
  result: string;
  event: string | null;
  date: string | null;
  year: number | null;
  eco: string | null;
  opening: string | null;
  startFen: string | null;
  fingerprint: string;
}

export type PgnGameParseResult =
  | { ok: true; game: ImportedPgnGame }
  | { ok: false; gameNumber: number; reason: string };

export async function parsePgnGame(
  pgn: string,
  gameNumber: number,
): Promise<PgnGameParseResult> {
  const parsed = parsePgn(pgn);
  if (!parsed.ok) {
    return {
      ok: false,
      gameNumber,
      reason: parsed.error.replace(/^Invalid PGN:\s*/, ""),
    };
  }
  if (parsed.tree.moves.length === 0) {
    return {
      ok: false,
      gameNumber,
      reason: "The game contains no moves.",
    };
  }

  const headers = parsed.tree.headers;
  const { date, year } = normalizeDate(headers.Date);
  const white = normalizeText(headers.White);
  const black = normalizeText(headers.Black);
  const result =
    normalizeResult(headers.Result) ?? normalizeResult(parsed.tree.result) ?? "*";
  const moveText = serializeCanonicalLine(parsed.tree.moves);
  const fingerprint = await fingerprintGame({
    white,
    black,
    date,
    year,
    result,
    moveText,
  });

  return {
    ok: true,
    game: {
      gameNumber,
      pgn: pgn.trim(),
      white,
      black,
      whiteElo: normalizeElo(headers.WhiteElo),
      blackElo: normalizeElo(headers.BlackElo),
      result,
      event: normalizeText(headers.Event),
      date,
      year,
      eco: normalizeText(headers.ECO)?.toUpperCase() ?? null,
      opening: normalizeText(headers.Opening),
      startFen: headers.FEN ?? null,
      fingerprint,
    },
  };
}

function normalizeText(value: string | undefined): string | null {
  const normalized = value?.trim().replace(/\s+/g, " ");
  return normalized || null;
}

function normalizeElo(value: string | undefined): number | null {
  const normalized = value?.trim();
  if (!normalized || !/^\d{1,5}$/.test(normalized)) return null;
  const rating = Number(normalized);
  return Number.isSafeInteger(rating) ? rating : null;
}

function normalizeResult(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized &&
    ["1-0", "0-1", "1/2-1/2", "*"].includes(normalized)
    ? normalized
    : null;
}

function normalizeDate(value: string | undefined): {
  date: string | null;
  year: number | null;
} {
  const match = value?.trim().match(/^(\d{4})\.(\d{2}|\?\?)\.(\d{2}|\?\?)$/);
  if (!match) return { date: null, year: null };

  const year = Number(match[1]);
  if (year < 1 || year > 9999) return { date: null, year: null };
  if (match[2] === "??" || match[3] === "??") {
    return { date: null, year };
  }

  const month = Number(match[2]);
  const day = Number(match[3]);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  ) {
    return { date: null, year };
  }

  return {
    date: `${match[1]}-${match[2]}-${match[3]}`,
    year,
  };
}

function serializeCanonicalLine(nodes: PgnNode[]): string {
  return nodes
    .map((node) => {
      const variations = node.variations
        .map((variation) => `(${serializeCanonicalLine(variation)})`)
        .join(" ");
      return variations ? `${node.san} ${variations}` : node.san;
    })
    .join(" ");
}

async function fingerprintGame({
  white,
  black,
  date,
  year,
  result,
  moveText,
}: {
  white: string | null;
  black: string | null;
  date: string | null;
  year: number | null;
  result: string;
  moveText: string;
}): Promise<string> {
  const content = JSON.stringify([
    white?.toLowerCase() ?? "",
    black?.toLowerCase() ?? "",
    date ?? year ?? "",
    result,
    moveText,
  ]);
  if (!globalThis.crypto?.subtle) {
    throw new Error("SHA-256 is unavailable in this environment.");
  }

  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(content),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
