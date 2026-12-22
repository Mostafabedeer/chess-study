export interface LocalDateTime {
  date: string;
  time: string;
}

export function getLocalDateTime(value: string | null, timeZone: string): LocalDateTime {
  if (!value) return { date: "", time: "" };
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return { date: "", time: "" };

  try {
    const parts = getZonedParts(date, timeZone);
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      time: `${parts.hour}:${parts.minute}`,
    };
  } catch {
    return { date: "", time: "" };
  }
}

export function localDateTimeToUtc(
  date: string,
  time: string,
  timeZone: string,
): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match || !timeMatch) return null;

  const [, yearText, monthText, dayText] = match;
  const [, hourText, minuteText] = timeMatch;
  const target = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
    hour: Number(hourText),
    minute: Number(minuteText),
  };
  const targetUtc = Date.UTC(
    target.year,
    target.month - 1,
    target.day,
    target.hour,
    target.minute,
  );
  const checkDate = new Date(targetUtc);
  if (
    checkDate.getUTCFullYear() !== target.year ||
    checkDate.getUTCMonth() + 1 !== target.month ||
    checkDate.getUTCDate() !== target.day ||
    target.hour > 23 ||
    target.minute > 59
  ) {
    return null;
  }

  try {
    let guess = targetUtc;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const actual = getZonedParts(new Date(guess), timeZone);
      const representedUtc = Date.UTC(
        Number(actual.year),
        Number(actual.month) - 1,
        Number(actual.day),
        Number(actual.hour),
        Number(actual.minute),
      );
      const correction = targetUtc - representedUtc;
      if (correction === 0) return new Date(guess).toISOString();
      guess += correction;
    }
  } catch {
    return null;
  }

  return null;
}

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function formatHomeworkDueDate(value: string | null, timeZone: string): string {
  if (!value) return "No due date";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "No due date";

  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }
}

function getZonedParts(date: Date, timeZone: string): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
}