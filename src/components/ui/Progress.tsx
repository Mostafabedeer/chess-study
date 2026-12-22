export function ProgressBar({
  value,
  max = 100,
  label = "Progress",
}: {
  value: number;
  max?: number;
  label?: string;
}) {
  const progress = getProgress(value, max);

  return (
    <div
      className="ui-progress-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={progress.max}
      aria-valuenow={progress.value}
    >
      <div
        className="ui-progress-bar__fill"
        style={{ width: `${progress.percentage}%` }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  max = 100,
  label = "Progress",
  displayLabel,
}: {
  value: number;
  max?: number;
  label?: string;
  displayLabel?: string;
}) {
  const progress = getProgress(value, max);

  return (
    <span
      className="ui-progress-ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={progress.max}
      aria-valuenow={progress.value}
    >
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <circle className="ui-progress-ring__track" cx="21" cy="21" r="17" />
        <circle
          className="ui-progress-ring__value"
          cx="21"
          cy="21"
          r="17"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - progress.percentage}
        />
      </svg>
      <span className="ui-progress-ring__label">
        {displayLabel ?? `${Math.round(progress.percentage)}%`}
      </span>
    </span>
  );
}

function getProgress(value: number, max: number) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isFinite(value)
    ? Math.min(Math.max(value, 0), safeMax)
    : 0;

  return {
    max: safeMax,
    value: safeValue,
    percentage: (safeValue / safeMax) * 100,
  };
}