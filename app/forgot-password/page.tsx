import Link from "next/link";
import AuthShell from "@/src/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/src/lib/auth/auth-forms";

export default function ForgotPasswordPage() {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <AuthShell
      title="Reset your password"
      subtitle={
        demoMode
          ? "Password resets are disabled in demo mode."
          : "Enter your email and we will send a reset link."
      }
    >
      {demoMode ? (
        <p role="status" className="auth-form__feedback">
          Use one of the demo accounts from the sign-in page.
        </p>
      ) : (
        <ForgotPasswordForm />
      )}
      <div className="auth-card__back-link">
        <Link href="/login" className="auth-form__link">
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
