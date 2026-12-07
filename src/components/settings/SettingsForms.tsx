"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  saveProfileAction,
  signOutFromSettingsAction,
} from "@/src/lib/data/settings-actions";
import { switchDemoRoleAction } from "@/src/lib/auth/actions";
import type { ActionState } from "@/src/lib/data/types";

export default function SettingsForms({
  role,
  fullName,
  fideId,
  email,
  isDemo,
}: {
  role: "coach" | "student";
  fullName: string;
  fideId: string | null;
  email: string;
  isDemo: boolean;
}) {
  const profileAction = saveProfileAction.bind(null);
  const [profileState, submitProfile, profilePending] = useActionState<
    ActionState,
    FormData
  >(profileAction, {});

  const [passwordState, submitPassword, passwordPending] = useActionState<
    ActionState,
    FormData
  >(changePasswordAction, {});

  const [signOutState, submitSignOut, signOutPending] = useActionState<
    ActionState,
    FormData
  >(signOutFromSettingsAction, {});

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.9fr)]">
      <section className="rounded-xl border border-border bg-panel p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Profile</h2>
        <form action={submitProfile} className="mt-5 flex flex-col gap-5">
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            Name
            <input
              name="fullName"
              type="text"
              autoComplete="name"
              maxLength={120}
              required
              defaultValue={fullName}
              className={inputClass}
            />
          </label>
          {role === "coach" && (
            <label className="flex flex-col gap-2 text-sm text-text-soft">
              FIDE ID
              <input
                name="fideId"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                pattern="[0-9]{1,10}"
                defaultValue={fideId ?? ""}
                className={inputClass}
              />
            </label>
          )}
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            Email
            <input
              type="email"
              autoComplete="email"
              readOnly
              value={email}
              className={`${inputClass} text-text-muted`}
            />
          </label>
          <ActionFeedback state={profileState} />
          <button type="submit" disabled={profilePending} className={primaryButton}>
            {profilePending ? "Saving..." : "Save changes"}
          </button>
        </form>
      </section>

      <div className="flex flex-col gap-6">
        {!isDemo && (
          <section className="rounded-xl border border-border bg-panel p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Change password</h2>
            <form action={submitPassword} className="mt-5 flex flex-col gap-5">
              <label className="flex flex-col gap-2 text-sm text-text-soft">
                New password
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-text-soft">
                Confirm new password
                <input
                  name="confirmation"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  className={inputClass}
                />
              </label>
              <ActionFeedback state={passwordState} />
              <button
                type="submit"
                disabled={passwordPending}
                className={secondaryButton}
              >
                {passwordPending ? "Changing..." : "Change password"}
              </button>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-border bg-panel p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Account</h2>
          <p className="mt-2 text-sm text-text-muted">
            Signed in as {role}.
          </p>
          {isDemo ? (
            <form action={switchDemoRoleAction} className="mt-4">
              <button type="submit" className={secondaryButton}>
                Switch role
              </button>
            </form>
          ) : (
            <form action={submitSignOut} className="mt-4">
              {signOutState?.error && (
                <p role="alert" className="mb-3 text-sm text-text">
                  {signOutState.error}
                </p>
              )}
              <button
                type="submit"
                disabled={signOutPending}
                className={secondaryButton}
              >
                {signOutPending ? "Signing out..." : "Sign out"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

function ActionFeedback({ state }: { state: ActionState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-lg border border-error-border bg-error-bg px-3 py-2 text-sm text-text">
        {state.error}
      </p>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="text-sm text-text-soft">
        {state.message}
      </p>
    );
  }
  return null;
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-accent read-only:cursor-not-allowed read-only:bg-panel-2";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-5 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
