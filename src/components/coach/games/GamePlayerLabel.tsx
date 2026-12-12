export default function GamePlayerLabel({
  name,
  elo,
  color,
  clock,
}: {
  name: string | null;
  elo: number | null;
  color: "white" | "black";
  clock: string | null;
}) {
  return (
    <div className='game-player-label flex w-full max-w-[720px] items-center justify-between gap-3 rounded-xl border border-border bg-panel px-4 py-1'>
      <div className='flex min-w-0 items-center gap-3'>
        <span
          aria-hidden='true'
          className={`h-2 w-2 shrink-0 rounded-full border ${
            color === "black"
              ? "border-text-muted bg-black"
              : "border-border bg-white"
          }`}
        />
        <span className='min-w-0 truncate text-sm font-medium'>
          {name || "Unknown"}
        </span>
        {elo !== null && (
          <span className='shrink-0 text-sm text-text-muted'>({elo})</span>
        )}
      </div>
      {clock !== null && (
        <span
          aria-label={`${color} remaining time ${clock}`}
          className='shrink-0 rounded bg-background px-2 py-0.5 font-mono text-xs text-text'
        >
          {clock}
        </span>
      )}
    </div>
  );
}
