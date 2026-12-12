export interface LiveShape {
  orig: string;
  dest?: string;
  brush: string;
}

export interface LiveBadge {
  square: string;
  symbol: string;
}

export interface LiveStateInput {
  chapterId: string;
  path: number[] | null;
  fen: string;
  lastMove: [string, string] | null;
  orientation: "white" | "black";
  shapes: LiveShape[];
  badge: LiveBadge | null;
  tempLine: string[];
}

export interface LiveStatePayload extends LiveStateInput {
  seq: number;
  sharing: true;
}

export interface LiveSharingPausedPayload {
  sharing: false;
  seq?: number;
}

export type LiveStateEventPayload =
  | LiveStatePayload
  | LiveSharingPausedPayload;

export type LiveRequestStatePayload = Record<string, never>;

export interface LiveEndedPayload {
  reason: string;
}

export interface LivePresence {
  role: "coach" | "student";
  name?: string;
  detached?: boolean;
  lookingAround?: boolean;
}

export interface StudentLiveSessionSummary {
  id: string;
  studyId: string;
  chapterId: string | null;
  coachId: string;
  coachName: string;
  studyTitle: string;
  startedAt: string;
  updatedAt: string;
}

export const LIVE_SESSION_IDLE_MS = 3 * 60 * 60 * 1000;