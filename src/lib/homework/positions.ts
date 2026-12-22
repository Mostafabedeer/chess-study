export interface FenMoveNode {
  ply: number;
  san: string;
  fen: string;
  variations: FenMoveNode[][];
}

export interface FenPositionReference {
  ply: number;
  san: string;
  fen: string;
}

export function findPgnPositionForFenNodes(
  nodes: FenMoveNode[],
  fen: string,
): FenPositionReference | null {
  for (const node of nodes) {
    if (node.fen === fen) return { ply: node.ply, san: node.san, fen: node.fen };
    for (const variation of node.variations) {
      const position = findPgnPositionForFenNodes(variation, fen);
      if (position) return position;
    }
  }
  return null;
}