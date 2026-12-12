export type NotificationAvailability =
  | "enabled"
  | "blocked"
  | "permission-required"
  | "unsupported";

export function getNotificationAvailability(
  supported: boolean,
  permission: string,
): NotificationAvailability {
  if (!supported) return "unsupported";
  if (permission === "granted") return "enabled";
  if (permission === "denied") return "blocked";
  return "permission-required";
}

export function getNotificationMessage(
  availability: NotificationAvailability,
): string {
  switch (availability) {
    case "enabled":
      return "You'll get a browser alert when your coach starts a session.";
    case "blocked":
      return "Notifications are blocked. Allow them in your browser's site settings.";
    case "permission-required":
      return "Choose Allow in your browser prompt to enable session alerts.";
    case "unsupported":
      return "Browser notifications aren't available in this browser.";
  }
}