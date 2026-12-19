export function hasStudentPresence(state: unknown): boolean {
  if (!state || typeof state !== "object" || Array.isArray(state)) return false;

  return Object.values(state).some(
    (presences) =>
      Array.isArray(presences) &&
      presences.some(
        (presence) =>
          presence !== null &&
          typeof presence === "object" &&
          "role" in presence &&
          presence.role === "student",
      ),
  );
}

export function getStudentPresenceChannelOptions(key: string) {
  return {
    config: {
      private: true,
      presence: { key, enabled: true },
    },
  } as const;
}