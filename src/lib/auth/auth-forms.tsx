"use client";

import { useActionState } from "react";
import {
  acceptInviteAction,
  demoSignInAction,
  forgotPasswordAction,
  signInAction,
} from "@/src/lib/auth/actions";

type ActionState = { error?: string; success?: boolean } | null;

export function LoginForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_state, formData) => signInAction(formData),
    null,
  );

  return (
    <form action={formAction} className='flex flex-col gap-4'>
      {state?.error && <ErrorMessage message={state.error} />}
      <Field
        label='Email'
        name='email'
        type='email'
        placeholder='you@example.com'
      />
      <Field
        label='Password'
        name='password'
        type='password'
        placeholder='Your password'
      />
      <button
        type='submit'
        disabled={pending}
        className='h-11.5 rounded-lg bg-accent font-semibold text-accent-text disabled:opacity-60'
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

export function DemoButtons() {
  return (
    <>
      <div className='my-4 flex items-center gap-3 text-sm text-text-muted'>
        <div className='h-px flex-1 bg-border' />
        <span>or</span>
        <div className='h-px flex-1 bg-border' />
      </div>
      <div className='grid grid-cols-2 gap-3'>
        <form
          action={async () => {
            await demoSignInAction("coach");
          }}
        >
          <button
            type='submit'
            className='h-[46px] w-full rounded-lg bg-panel-2 text-text'
          >
            Try as coach
          </button>
        </form>
        <form
          action={async () => {
            await demoSignInAction("student");
          }}
        >
          <button
            type='submit'
            className='h-[46px] w-full rounded-lg bg-panel-2 text-text'
          >
            Try as student
          </button>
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
    <form action={formAction} className='flex flex-col gap-4'>
      {state?.success && (
        <div role='status' className='rounded-lg border border-accent/40 bg-panel-2 px-4 py-3 text-sm text-text-soft'>
          If an account exists for that email, a reset link has been sent.
        </div>
      )}
      {state?.error && <ErrorMessage message={state.error} />}
      <Field
        label='Email'
        name='email'
        type='email'
        placeholder='you@example.com'
      />
      <button
        type='submit'
        disabled={pending}
        className='h-[46px] rounded-lg bg-accent font-semibold text-accent-text disabled:opacity-60'
      >
        {pending ? "Sending..." : "Send reset link"}
      </button>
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
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_state, formData) => acceptInviteAction(token, formData),
    null,
  );

  return (
    <form action={formAction} className='flex flex-col gap-4'>
      {state?.error && <ErrorMessage message={state.error} />}
      <label className='flex flex-col gap-2 text-[15px] text-text-soft'>
        Email
        <input
          readOnly
          value={email}
          className='h-[46px] rounded-lg border border-border bg-panel px-4 text-text-muted'
        />
      </label>
      <Field
        label='Create password'
        name='password'
        type='password'
        placeholder='At least 8 characters'
        minLength={8}
        maxLength={128}
      />
      <button
        type='submit'
        disabled={pending}
        className='h-[46px] rounded-lg bg-accent font-semibold text-accent-text disabled:opacity-60'
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type,
  placeholder,
  minLength,
  maxLength,
}: {
  label: string;
  name: string;
  type: string;
  placeholder: string;
  minLength?: number;
  maxLength?: number;
}) {
  return (
    <label className='flex flex-col gap-2 text-[15px] text-text-soft'>
      {label}
      <input
        required
        name={name}
        type={type}
        minLength={minLength}
        maxLength={maxLength ?? (type === "password" ? 128 : undefined)}
        placeholder={placeholder}
        className='h-[46px] rounded-lg border border-border bg-panel px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent'
      />
    </label>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      role='alert'
      className='rounded-lg border border-error-border bg-error-bg px-4 py-3 text-sm text-text'
    >
      {message}
    </div>
  );
}
