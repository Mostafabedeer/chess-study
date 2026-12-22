export type MoveNavigationBoundary = "start" | "end";

export function getMoveNavigationBoundary(
  key: string,
): MoveNavigationBoundary | null {
  if (key === "ArrowUp" || key === "Home") return "start";
  if (key === "ArrowDown" || key === "End") return "end";
  return null;
}