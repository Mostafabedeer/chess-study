"use client";

import { useActionState, useState } from "react";
import {
  acceptInviteAction,
  demoSignInAction,
  forgotPasswordAction,
  signInAction,
} from "@/src/lib/auth/actions";
import Link from "next/link";
import { Alert, Button, Field } from "@/src/components/ui";

type ActionState = { error?: string; success?: boolean } | null;

export function LoginForm({ showForgotPassword = true }: { showForgotPassword?: boolean }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_state, formData) => signInAction(formData),
    null,
  );

  return (
    <form action={formAction} className="auth-form">
      {state?.error && <ErrorMessage message={state.error} />}
      <Field
        label="Email"
        inputProps={{
          name: "email",
          type: "email",
          placeholder: "you@example.com",
          autoComplete: "email",
          required: true,
        }}
      />
      <Field
        label="Password"
        inputProps={{
          name: "password",
          type: "password",
          placeholder: "Your password",
          autoComplete: "current-password",
          required: true,
          maxLength: 128,
        }}
      />
      {showForgotPassword && (
        <Link href="/forgot-password" className="auth-form__link">
          Forgot password?
        </Link>
      )}
      <Button
        variant="primary"
        size="46"
        type='submit'
        disabled={pending}
        className="auth-form__button"
      >
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}

export function DemoButtons() {
  return (
    <>
      <div className="auth-demo-divider">
        <div />
        <span>or</span>
        <div />
      </div>
      <div className="auth-demo-buttons">
        <form
          action={async () => {
            await demoSignInAction("coach");
          }}
        >
          <Button
            variant="secondary"
            size="46"
            type='submit'
            className="w-full"
          >
            Try as coach
          </Button>
        </form>
        <form
          action={async () => {
            await demoSignInAction("student");
          }}
        >
          <Button
            variant="secondary"
            size="46"
            type='submit'
            className="w-full"
          >
            Try as student
          </Button>
        </form>
      </div>
    </>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_state, formData) => forgotPasswordAction(formData),
    null,
  );

  return (
    <form action={formAction} className="auth-form">
      {state?.success && (
        <div role="status" className="auth-form__feedback">
          If an account exists for that email, a reset link has been sent.
        </div>
      )}
      {state?.error && <ErrorMessage message={state.error} />}
      <Field
        label="Email"
        inputProps={{
          name: "email",
          type: "email",
          placeholder: "you@example.com",
          autoComplete: "email",
          required: true,
        }}
      />
      <Button
        variant="primary"
        size="46"
        type='submit'
        disabled={pending}
        className="auth-form__button"
      >
        {pending ? "Sending..." : "Send reset link"}
      </Button>
    </form>
  );
}

export function AcceptInviteForm({
  token,
  email,
}: {
  token: string;
  email: string;
}) {
  const [accountMode, setAccountMode] = useState<"create" | "existing">("create");
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_state, formData) => acceptInviteAction(token, formData),
    null,
  );

  return (
    <form action={formAction} className="auth-form">
      {state?.error && <ErrorMessage message={state.error} />}
      <Field
        label="Email"
        inputProps={{
          readOnly: true,
          value: email,
          autoComplete: "email",
        }}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium text-text-soft">Account</legend>
        <label className="flex items-center gap-3 text-sm text-text-soft">
          <input
            type="radio"
            name="accountMode"
            value="create"
            checked={accountMode === "create"}
            onChange={() => setAccountMode("create")}
          />
          Create a new account
        </label>
        <label className="flex items-center gap-3 text-sm text-text-soft">
          <input
            type="radio"
            name="accountMode"
            value="existing"
            checked={accountMode === "existing"}
            onChange={() => setAccountMode("existing")}
          />
          I already have an account
        </label>
      </fieldset>
      <Field
        label={accountMode === "create" ? "Create password" : "Current password"}
        inputProps={{
          name: "password",
          type: "password",
          placeholder: accountMode === "create" ? "At least 8 characters" : "Your current password",
          autoComplete: accountMode === "create" ? "new-password" : "current-password",
          required: true,
          minLength: accountMode === "create" ? 8 : undefined,
          maxLength: 128,
        }}
      />
      <Button
        variant="primary"
        size="46"
        type='submit'
        disabled={pending}
        className="auth-form__button"
      >
        {pending
          ? accountMode === "create" ? "Creating account..." : "Accepting invitation..."
          : accountMode === "create" ? "Create account" : "Sign in and join"}
      </Button>
    </form>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return <Alert title="Please check the form" message={message} />;
}
