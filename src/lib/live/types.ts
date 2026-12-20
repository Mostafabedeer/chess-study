export interface LiveShape {
  orig: string;
  dest?: string;
  brush: string;
  by: "coach" | "student";
}

export interface LiveBadge {
  square: string;
  symbol: string;
}

export interface LiveAnnotationVisibility {
  chapterId: string;
  path: number[] | null;
  fen: string;
  hidden: boolean;
  visibleShapes: LiveShape[] | null;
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
  annotationVisibility?: LiveAnnotationVisibility;
  studentControl?: boolean;
}

export interface LiveStatePayload extends LiveStateInput {
  seq: number;
  sharing: true;
  studentControl: boolean;
}

export type LiveActionRequest =
  | {
      kind: "move";
      from: string;
      to: string;
      promotion?: "q" | "r" | "b" | "n";
    }
  | {
      kind: "shapes";
      shapes: Omit<LiveShape, "by">[];
    }
  | {
      kind: "goto";
      path: number[] | null;
    };

export type LiveActionPayload = LiveActionRequest & {
  actionId: string;
  baseFen: string;
};

export type LiveRejectedReason =
  | "not_allowed"
  | "illegal"
  | "stale"
  | "paused"
  | "rate_limited";

export interface LiveRejectedPayload {
  actionId: string;
  reason: LiveRejectedReason;
}

export interface LiveControlNoticePayload {
  message: "Your coach is not ready yet";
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
  studentControl: boolean;
}

export const LIVE_SESSION_IDLE_MS = 3 * 60 * 60 * 1000;