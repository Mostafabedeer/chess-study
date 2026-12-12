import { ButtonLink, Card } from "@/src/components/ui";
import type { CoachLiveSessionSummary } from "@/src/lib/data/live-sessions";
import { getLiveSessionHref } from "@/src/lib/live/routes";

export default function ActiveSessionBanner({
  session,
}: {
  session: CoachLiveSessionSummary | null;
}) {
  if (!session) return null;

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 border-accent/40 bg-panel-2">
      <p className="text-sm text-text">
        Session in progress with {session.studentName} · Resume
      </p>
      <ButtonLink href={getLiveSessionHref(session)} variant="primary" size="44">
        Resume session
      </ButtonLink>
    </Card>
  );
}