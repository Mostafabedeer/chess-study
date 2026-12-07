"use client";

import { useActionState } from "react";
import { signOutAction } from "@/src/lib/auth/actions";
import type { ActionState } from "@/src/lib/data/types";

export default function SignOutForm({
  className = "",
}: {
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    signOutAction,
    {},
  );

  return (
    <form action={formAction} className={className}>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
      >
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {state.error && (
        <span role="alert" className="ml-2 text-sm text-text">
          {state.error}
        </span>
      )}
    </form>
  );
}
