import Link from "next/link";
import { ForgotPasswordForm } from "@/src/lib/auth/auth-forms";

export default function ForgotPasswordPage() {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <main className="flex min-h-[calc(100vh-36px)] items-center justify-center px-4">
      <section className="w-full max-w-[420px] rounded-xl bg-panel px-6 py-8 sm:px-8">
        <h1 className="text-[28px] font-semibold">Reset your password</h1>
        <p className="mt-3 mb-6 text-[15px] text-text-soft">
          {demoMode
            ? "Password resets are disabled in demo mode."
            : "Enter your email and we will send a reset link."}
        </p>
        {demoMode ? (
          <p role="status" className="text-sm text-text-muted">
            Use one of the demo accounts from the sign-in page.
          </p>
        ) : (
          <ForgotPasswordForm />
        )}
        <div className="mt-5 text-center">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
