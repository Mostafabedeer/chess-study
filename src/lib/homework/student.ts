import {
  parsePgn,
  type PgnPositionReference,
} from "../chess/pgn";
import { findPgnPositionForFenNodes } from "./positions";

export {
  getFirstIncompleteHomeworkItem,
  getStudentHomeworkBadgeCount,
  isStudentHomeworkDueSoon,
  isStudentHomeworkItemComplete,
} from "./student-progress";
export type {
  StudentHomeworkBadgeAssignment,
  StudentHomeworkProgressItem,
  StudentHomeworkStatus,
} from "./student-progress";

export function findPgnPositionForFen(
  pgn: string,
  fen: string,
): PgnPositionReference | null {
  const parsed = parsePgn(pgn);
  if (!parsed.ok) return null;
  return findPgnPositionForFenNodes(parsed.tree.moves, fen);
}