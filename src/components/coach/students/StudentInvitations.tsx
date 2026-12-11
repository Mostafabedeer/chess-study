"use client";

import { useActionState, useState, useTransition } from "react";
import Dialog from "@/src/components/ui/Dialog";
import Button from "@/src/components/ui/Button";
import {
  inviteStudentAction,
  revokeInviteAction,
  type InviteStudentState,
} from "@/src/lib/data/student-actions";
import type { Tables } from "@/src/types/database.types";

type PendingInvite = Pick<
  Tables<"invites">,
  "id" | "email" | "full_name" | "token" | "expires_at"
>;

export function InviteStudentDialog({ demoMode }: { demoMode: boolean }) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  if (demoMode) return null;

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="44"
        onClick={() => {
          setFormKey((key) => key + 1);
          setOpen(true);
        }}
        className="student-invite-trigger w-full"
      >
        <span aria-hidden="true">+</span> Invite student
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Invite a student"
      >
        <InviteStudentForm key={formKey} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

function InviteStudentForm({ onCancel }: { onCancel: () => void }) {
  const [state, formAction, pending] = useActionState<
    InviteStudentState,
    FormData
  >(inviteStudentAction, null);

  return (
    <div>
      <p className="mb-5 text-text-muted">
        They can use the link to join and view your studies.
      </p>
      {state?.error && <InlineError>{state.error}</InlineError>}
      {state?.inviteUrl ? (
        <div className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-2 text-sm text-text-soft">
            Invitation link
            <input
              aria-label="Invitation link"
              readOnly
              value={state.inviteUrl}
              onFocus={(event) => event.currentTarget.select()}
              className={inputClass}
            />
          </label>
          <CopyLinkButton value={state.inviteUrl} />
          <p className="text-sm text-text-muted">
            Email is not configured, copy the link and send it yourself.
          </p>
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-5">
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Email
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              placeholder="student@example.com"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-2 text-[15px] text-text-soft">
            Name (optional)
            <input
              name="fullName"
              autoComplete="name"
              maxLength={120}
              placeholder="Student name"
              className={inputClass}
            />
          </label>
          <p className="text-sm text-text-muted">
            Email is not configured, copy the link and send it yourself.
          </p>
          <div className="invite-form__actions">
            <Button type="button" variant="secondary" size="44" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="44" disabled={pending}>
              {pending ? "Creating invite..." : "Send invite"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export function PendingInvitations({
  invites,
  siteOrigin,
  demoMode,
}: {
  invites: PendingInvite[];
  siteOrigin: string;
  demoMode: boolean;
}) {
  if (invites.length === 0) return null;

  return (
    <section className="coach-pending-invites">
      <h2 className="coach-pending-invites__heading">
        Pending invites
      </h2>
      <ul className="coach-pending-invites__list">
        {invites.map((invite) => (
          <PendingInvitation
            key={invite.id}
            invite={invite}
            inviteUrl={
              siteOrigin
                ? `${siteOrigin}/accept-invite/${invite.token}`
                : null
            }
            demoMode={demoMode}
          />
        ))}
      </ul>
    </section>
  );
}

function PendingInvitation({
  invite,
  inviteUrl,
  demoMode,
}: {
  invite: PendingInvite;
  inviteUrl: string | null;
  demoMode: boolean;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function revoke() {
    if (!window.confirm(`Revoke the invitation for ${invite.email}?`)) return;
    setError("");
    startTransition(async () => {
      const result = await revokeInviteAction(invite.id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <li className="coach-pending-invite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-text">{invite.full_name || invite.email}</p>
          {invite.full_name && (
            <p className="text-sm text-text-muted">{invite.email}</p>
          )}
          <p className="mt-1 text-xs text-text-muted">Invited</p>
          {inviteUrl && (
            <a
              href={inviteUrl}
              className="mt-2 block break-all text-xs text-accent underline underline-offset-2"
            >
              {inviteUrl}
            </a>
          )}
        </div>
        <div className="flex gap-2">
          {inviteUrl && <CopyLinkButton value={inviteUrl} compact />}
          {!demoMode && (
            <Button
              type="button"
              variant="secondary"
              size="44"
              disabled={pending}
              onClick={revoke}
            >
              {pending ? "Revoking..." : "Revoke"}
            </Button>
          )}
        </div>
      </div>
      {error && <InlineError className="mt-2">{error}</InlineError>}
    </li>
  );
}

function CopyLinkButton({
  value,
  compact = false,
}: {
  value: string;
  compact?: boolean;
}) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Link copied.");
    } catch {
      setMessage("Copy failed. Select the link and copy it manually.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant={compact ? "secondary" : "primary"}
        size="44"
        onClick={copy}
      >
        Copy link
      </Button>
      {message && (
        <span role="status" className="text-sm text-text-soft">
          {message}
        </span>
      )}
    </div>
  );
}

function InlineError({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      role="alert"
      className={`rounded-lg border border-error-border bg-error-bg px-3 py-2 text-sm text-text ${className}`}
    >
      {children}
    </p>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
