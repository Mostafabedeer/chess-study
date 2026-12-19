"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import AppNav from "@/src/components/navigation/AppNav";
import StudentLiveBanner from "@/src/components/student/StudentLiveBanner";
import { createClient } from "@/supabase/client";
import { shouldShowStudentLiveBanner } from "@/src/lib/live/routes";
import { useActiveLiveSession } from "@/src/lib/live/useActiveLiveSession";

export default function StudentNavigation({
  name,
  studentId,
  demoMode,
}: {
  name: string;
  studentId: string;
  demoMode: boolean;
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
    const channel = supabase.channel(`student-presence:${studentId}`, {
      config: { private: true, presence: { key: studentId } },
    });

    void supabase.realtime
      .setAuth()
      .then(() => {
        if (!active) return;
        channel.subscribe((status) => {
          if (active && status === "SUBSCRIBED") {
            void channel.track({ role: "student" });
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
