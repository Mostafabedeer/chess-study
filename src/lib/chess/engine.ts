import { Chess, type PieceSymbol, type Square } from "chess.js";

export type EngineScore =
  | { type: "cp"; value: number }
  | { type: "mate"; value: number };

export interface EngineMove {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
}

export interface EngineLine {
  multipv: number;
  depth: number;
  score: EngineScore;
  principalVariation: string;
  bestMove: EngineMove;
}

export interface EngineAnalysisOptions {
  multiPv: number;
  depth: number;
}

export interface StockfishEngine {
  start(): Promise<void>;
  setPosition(fen: string): void;
  analyse(options: EngineAnalysisOptions): void;
  stop(): void;
  destroy(): void;
}

export function parseUciInfoLine(
  line: string,
  fen: string,
): EngineLine | null {
  if (!line.startsWith("info ")) return null;

  const depth = Number(line.match(/\bdepth\s+(\d+)\b/)?.[1]);
  const multiPv = Number(line.match(/\bmultipv\s+(\d+)\b/)?.[1] ?? 1);
  const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)\b/);
  const pvMatch = line.match(/\bpv\s+(.+)$/);
  if (
    !Number.isSafeInteger(depth) ||
    depth < 1 ||
    !Number.isSafeInteger(multiPv) ||
    multiPv < 1 ||
    !scoreMatch ||
    !pvMatch
  ) {
    return null;
  }

  let game: Chess;
  try {
    game = new Chess(fen);
  } catch {
    return null;
  }

  const scoreValue = Number(scoreMatch[2]);
  const whiteScoreValue = game.turn() === "w" ? scoreValue : -scoreValue;
  const score: EngineScore = {
    type: scoreMatch[1] as EngineScore["type"],
    value: whiteScoreValue,
  };
  const moves: string[] = [];
  let bestMove: EngineMove | null = null;

  for (const [index, uciMove] of pvMatch[1].trim().split(/\s+/).entries()) {
    const moveMatch = uciMove.match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/);
    if (!moveMatch) break;

    const sideToMove = game.turn();
    const moveNumber = Number(game.fen().split(" ")[5] ?? "1");
    try {
      const move = game.move({
        from: moveMatch[1] as Square,
        to: moveMatch[2] as Square,
        ...(moveMatch[3]
          ? { promotion: moveMatch[3] as PieceSymbol }
          : {}),
      });
      if (!bestMove) {
        bestMove = {
          from: move.from,
          to: move.to,
          ...(move.promotion ? { promotion: move.promotion } : {}),
        };
      }
      const prefix =
        sideToMove === "w"
          ? `${moveNumber}.`
          : index === 0
            ? `${moveNumber}...`
            : "";
      moves.push(`${prefix}${prefix ? " " : ""}${move.san}`);
    } catch {
      break;
    }
  }

  if (moves.length === 0 || !bestMove) return null;

  return {
    multipv: multiPv,
    depth,
    score,
    principalVariation: moves.join(" "),
    bestMove,
  };
}

export function formatEngineScore(score: EngineScore): string {
  if (score.type === "mate") {
    return score.value > 0
      ? `M${score.value}`
      : `-M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
}

class WorkerStockfishEngine implements StockfishEngine {
  private readonly worker: Worker;
  private startPromise: Promise<void> | null = null;
  private resolveStart: (() => void) | null = null;
  private rejectStart: ((error: Error) => void) | null = null;
  private startTimeout: ReturnType<typeof setTimeout> | null = null;
  private started = false;
  private destroyed = false;
  private searching = false;
  private currentFen: string | null = null;
  private analysisFen: string | null = null;
  private pendingAnalysis: EngineAnalysisOptions | null = null;
  private readonly lines = new Map<number, EngineLine>();
  private readonly onLines: (lines: EngineLine[]) => void;
  private readonly onFailure: (reason: string) => void;

  constructor(
    onLines: (lines: EngineLine[]) => void,
    onFailure: (reason: string) => void,
  ) {
    this.onLines = onLines;
    this.onFailure = onFailure;
    this.worker = new Worker("/engine/stockfish-19-lite-single.js");
    this.worker.addEventListener("message", this.handleMessage);
    this.worker.addEventListener("error", this.handleError);
  }

  start(): Promise<void> {
    if (this.started) return Promise.resolve();
    if (this.startPromise) return this.startPromise;

    this.startPromise = new Promise((resolve, reject) => {
      this.resolveStart = resolve;
      this.rejectStart = reject;
      this.startTimeout = setTimeout(
        () => this.failStart(new Error("Stockfish did not become ready in time.")),
        15000,
      );
      this.worker.postMessage("uci");
    });

    return this.startPromise;
  }

  setPosition(fen: string): void {
    new Chess(fen);
    this.currentFen = fen;
  }

  analyse(options: EngineAnalysisOptions): void {
    if (!this.started || this.destroyed) {
      throw new Error("Stockfish is not ready.");
    }
    if (
      !Number.isSafeInteger(options.multiPv) ||
      options.multiPv < 1 ||
      options.multiPv > 3
    ) {
      throw new Error("MultiPV must be between 1 and 3.");
    }
    if (
      !Number.isSafeInteger(options.depth) ||
      options.depth < 1 ||
      options.depth > 40
    ) {
      throw new Error("Depth must be between 1 and 40.");
    }
    if (!this.currentFen) {
      throw new Error("Set a position before starting analysis.");
    }

    this.pendingAnalysis = options;
    if (this.searching) {
      this.worker.postMessage("stop");
      return;
    }
    this.startPendingAnalysis();
  }

  stop(): void {
    this.pendingAnalysis = null;
    if (this.searching && !this.destroyed) {
      this.worker.postMessage("stop");
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.pendingAnalysis = null;
    this.clearStartTimeout();
    if (!this.started) {
      this.failStart(new Error("Stockfish was stopped before it became ready."));
    } else {
      this.worker.postMessage("quit");
    }
    this.worker.removeEventListener("message", this.handleMessage);
    this.worker.removeEventListener("error", this.handleError);
    this.worker.terminate();
  }

  private readonly handleMessage = (event: MessageEvent<string>) => {
    const line = String(event.data).trim();
    if (line === "uciok") {
      this.worker.postMessage("isready");
      return;
    }
    if (line === "readyok") {
      this.clearStartTimeout();
      this.started = true;
      this.resolveStart?.();
      this.resolveStart = null;
      this.rejectStart = null;
      return;
    }
    if (line.startsWith("info ") && this.searching && this.analysisFen) {
      const parsed = parseUciInfoLine(line, this.analysisFen);
      if (parsed) {
        this.lines.set(parsed.multipv, parsed);
        this.onLines([...this.lines.values()].sort(
          (left, right) => left.multipv - right.multipv,
        ));
      }
      return;
    }
    if (line.startsWith("bestmove") && this.searching) {
      this.searching = false;
      this.startPendingAnalysis();
    }
  };

  private readonly handleError = (event: ErrorEvent) => {
    const reason = event.message || "The Stockfish worker failed.";
    this.onFailure(reason);
    this.failStart(new Error(reason));
  };

  private startPendingAnalysis(): void {
    if (!this.pendingAnalysis || !this.currentFen || this.destroyed) return;
    const options = this.pendingAnalysis;
    this.pendingAnalysis = null;
    this.analysisFen = this.currentFen;
    this.lines.clear();
    this.onLines([]);
    this.worker.postMessage(`setoption name MultiPV value ${options.multiPv}`);
    this.worker.postMessage(`position fen ${this.analysisFen}`);
    this.worker.postMessage(`go depth ${options.depth}`);
    this.searching = true;
  }

  private failStart(error: Error): void {
    this.clearStartTimeout();
    this.rejectStart?.(error);
    this.resolveStart = null;
    this.rejectStart = null;
  }

  private clearStartTimeout(): void {
    if (this.startTimeout !== null) {
      clearTimeout(this.startTimeout);
      this.startTimeout = null;
    }
  }
}

export function createStockfishEngine(
  onLines: (lines: EngineLine[]) => void,
  onFailure: (reason: string) => void,
): StockfishEngine {
  return new WorkerStockfishEngine(onLines, onFailure);
}
