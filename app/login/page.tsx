import Link from "next/link";
import { DemoButtons, LoginForm } from "@/src/lib/auth/auth-forms";

export default function LoginPage() {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <main className="flex min-h-[calc(100vh-36px)] items-center justify-center px-4">
      <section className="w-full max-w-[420px] rounded-xl bg-panel px-6 py-8 shadow-[0_20px_60px_rgba(0,0,0,.25)] sm:px-8">
        <h1 className="text-2xl font-semibold">ChessStudy</h1>
        <p className="mt-3 mb-5 text-[15px] text-text-soft">Sign in to your studies</p>
        <LoginForm />
        {demoMode && <DemoButtons />}
        {!demoMode && (
          <div className="mt-5 text-center">
            <Link
              href="/forgot-password"
              className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        )}
        <p className="mt-5 text-center text-sm text-text-muted">
          Students receive an invite link from their coach.
        </p>
      </section>
    </main>
  );
}
