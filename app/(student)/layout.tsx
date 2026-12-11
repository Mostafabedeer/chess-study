import Link from "next/link";
import { io } from "next/cache";
import { Suspense, type ReactNode } from "react";
import StudentNavigation from "@/src/components/student/StudentNavigation";
import MobileNavigationMenu from "@/src/components/navigation/MobileNavigationMenu";
import SiteFooter from "@/src/components/SiteFooter";
import { requireStudent } from "@/src/lib/data/students";
import "./student.css";

export const instant = false;

export default function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <div className="student-app-shell">
      <Suspense fallback={<StudentNavigationFallback />}>
        <AuthenticatedStudentNavigation demoMode={demoMode} />
      </Suspense>
      {children}
      <SiteFooter />
    </div>
  );
}

async function AuthenticatedStudentNavigation({
  demoMode,
}: {
  demoMode: boolean;
}) {
  await io();
  const { profile } = await requireStudent();

  return (
    <StudentNavigation
      name={profile.full_name ?? "Student"}
      demoMode={demoMode}
    />
  );
}

function StudentNavigationFallback() {
  return (
    <header
      aria-busy="true"
      className="relative z-50 flex h-14 items-center border-b border-border bg-background px-4 sm:px-6"
    >
      <Link
        href="/my-studies"
        className="mr-6 shrink-0 text-lg font-bold text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        ChessStudy
      </Link>
      <div className="ml-auto hidden h-full items-center lg:flex">
        <Link
          href="/my-studies"
          aria-current="page"
          className="flex h-full items-center border-b-2 border-accent px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          My studies
        </Link>
        <span className="truncate pl-3 text-sm text-text-muted">Student</span>
        <Link
          href="/settings"
          className="ml-2 inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent sm:ml-3 sm:px-3"
        >
          Settings
        </Link>
      </div>
      <MobileNavigationMenu
        role="student"
        name="Student"
        links={[
          { label: "My studies", href: "/my-studies" },
          { label: "Settings", href: "/settings" },
        ]}
      />
    </header>
  );
}
