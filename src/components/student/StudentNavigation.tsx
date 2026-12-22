"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import AppNav from "@/src/components/navigation/AppNav";
import StudentLiveBanner from "@/src/components/student/StudentLiveBanner";
import { createClient } from "@/supabase/client";
import { shouldShowStudentLiveBanner } from "@/src/lib/live/routes";
import { getStudentPresenceChannelOptions } from "@/src/lib/live/student-presence";
import { useActiveLiveSession } from "@/src/lib/live/useActiveLiveSession";

export default function StudentNavigation({
  name,
  studentId,
  demoMode,
  homeworkCount = 0,
}: {
  name: string;
  studentId: string;
  demoMode: boolean;
  homeworkCount?: number;
}) {
  const pathname = usePathname();
  const {
    session,
    endedMessage,
    notificationsEnabled,
    notificationMessage,
    enableNotifications,
  } = useActiveLiveSession(studentId);

  useEffect(() => {
    if (!studentId) return;

    let active = true;
    const supabase = createClient();
    const channel = supabase.channel(
      `student-presence:${studentId}`,
      getStudentPresenceChannelOptions(studentId),
    );

    void supabase.realtime
      .setAuth()
      .then(() => {
        if (!active) return;
        channel.subscribe(async (status, error) => {
          if (!active) return;
          if (status === "SUBSCRIBED") {
            try {
              const trackStatus = await channel.track({ role: "student" });
              if (active && trackStatus !== "ok") {
                console.error("Could not publish student presence.");
              }
            } catch (cause) {
              console.error("Could not publish student presence.", cause);
            }
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error("Could not connect student presence.", error);
          }
        });
      })
      .catch(() => console.error("Could not connect student presence."));

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [studentId]);

  useEffect(() => {
    if (!studentId) return;
    const currentTitle = document.title.replace(/^\(Live\)\s*/, "");
    document.title = session ? `(Live) ${currentTitle}` : currentTitle;
  }, [pathname, session, studentId]);

  return (
    <>
      <AppNav
        role="student"
        name={name}
        demoMode={demoMode}
        studentHomeworkCount={homeworkCount}
        liveActive={Boolean(session)}
        notificationsEnabled={notificationsEnabled}
        onEnableNotifications={enableNotifications}
      />
      {shouldShowStudentLiveBanner(pathname) && (
        <StudentLiveBanner
          session={session}
          endedMessage={endedMessage}
          notificationsEnabled={notificationsEnabled}
          notificationMessage={notificationMessage}
          onEnableNotifications={enableNotifications}
        />
      )}
    </>
  );
}
