"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  saveProfileAction,
  signOutFromSettingsAction,
} from "@/src/lib/data/settings-actions";
import { switchDemoRoleAction } from "@/src/lib/auth/actions";
import type { ActionState } from "@/src/lib/data/types";
import { Alert, Button, Card, Field } from "@/src/components/ui";

function ActionFeedback({ state }: { state: ActionState }) {
  if (state.error) {
    return (
      <Alert title="Could not complete the request" message={state.error} />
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
      <Card as="section" className="settings-card">
        <h2 className="text-xl font-semibold">Profile</h2>
        <form action={submitProfile} className="mt-5 flex flex-col gap-5">
          <Field
            label="Name"
            inputProps={{
              name: "fullName",
              type: "text",
              autoComplete: "name",
              maxLength: 120,
              required: true,
              defaultValue: fullName,
            }}
          />
          {role === "coach" && (
            <Field
              label="FIDE ID"
              inputProps={{
                name: "fideId",
                type: "text",
                inputMode: "numeric",
                autoComplete: "off",
                maxLength: 10,
                pattern: "[0-9]{1,10}",
                defaultValue: fideId ?? "",
              }}
            />
          )}
          <Field
            label="Email"
            inputProps={{
              type: "email",
              autoComplete: "email",
              readOnly: true,
              value: email,
            }}
          />
          <ActionFeedback state={profileState} />
          <Button type="submit" disabled={profilePending}>
            {profilePending ? "Saving..." : "Save changes"}
          </Button>
        </form>
      </Card>

      <div className="flex flex-col gap-6">
        {!isDemo && (
          <Card as="section" className="settings-card">
            <h2 className="text-xl font-semibold">Change password</h2>
            <form action={submitPassword} className="mt-5 flex flex-col gap-5">
              <Field
                label="New password"
                inputProps={{
                  name: "password",
                  type: "password",
                  autoComplete: "new-password",
                  minLength: 8,
                  maxLength: 128,
                  required: true,
                }}
              />
              <Field
                label="Confirm new password"
                inputProps={{
                  name: "confirmation",
                  type: "password",
                  autoComplete: "new-password",
                  minLength: 8,
                  maxLength: 128,
                  required: true,
                }}
              />
              <ActionFeedback state={passwordState} />
              <Button variant="secondary" type="submit" disabled={passwordPending}>
                {passwordPending ? "Changing..." : "Change password"}
              </Button>
            </form>
          </Card>
        )}

        <Card as="section" className="settings-card">
          <h2 className="text-xl font-semibold">Account</h2>
          <p className="mt-2 text-sm text-text-muted">
            Signed in as {role}.
          </p>
          {isDemo ? (
            <form action={switchDemoRoleAction} className="mt-4">
              <Button variant="secondary" type="submit">
                Switch role
              </Button>
            </form>
          ) : (
            <form action={submitSignOut} className="mt-4">
              {signOutState?.error && (
                <p role="alert" className="mb-3 text-sm text-text">
                  {signOutState.error}
                </p>
              )}
              <Button
                variant="secondary"
                type="submit"
                disabled={signOutPending}
              >
                {signOutPending ? "Signing out..." : "Sign out"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

