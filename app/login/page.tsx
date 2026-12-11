import AuthShell from "@/src/components/auth/AuthShell";
import { DemoButtons, LoginForm } from "@/src/lib/auth/auth-forms";

export default function LoginPage() {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <AuthShell title="Sign in" subtitle="Welcome back.">
      <LoginForm showForgotPassword={!demoMode} />
      {demoMode && <DemoButtons />}
      <p className="auth-card__note">
        Students receive an invite link from their coach.
      </p>
    </AuthShell>
  );
}
