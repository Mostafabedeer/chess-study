"use client";

import AppNav from "@/src/components/navigation/AppNav";

export default function StudentNavigation({
  name,
  demoMode,
}: {
  name: string;
  demoMode: boolean;
}) {
  return <AppNav role="student" name={name} demoMode={demoMode} />;
}
