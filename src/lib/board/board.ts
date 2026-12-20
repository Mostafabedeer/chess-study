import type { Square } from "chess.js";
import "@/src/styles/board/chess-board.css";

export { Chessboard, defaultPieces } from "react-chessboard";
export { defaultArrowOptions } from "react-chessboard";
export type {
  Arrow,
  ChessboardOptions,
  PieceRenderObject,
  SquareHandlerArgs,
} from "react-chessboard";

export type BoardOrientation = "white" | "black";
export type BoardBrush = "green" | "red" | "blue" | "yellow";
export type BoardShapeOwner = "coach" | "student";

export interface BoardShape {
  orig: Square;
  dest?: Square;
  brush?: BoardBrush | string;
  by?: BoardShapeOwner;
}