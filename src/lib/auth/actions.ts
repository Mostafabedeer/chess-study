"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/supabase/server";
import { getCurrentProfile, homeForRole } from "@/src/lib/auth/profile";
import type { ActionState } from "@/src/lib/data/types";
import { createAdminClient } from "@/supabase/admin";

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length === 0 ||
    password.length > 1024
  ) {
    return { error: "Email or password is incorrect." };
  }
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is incorrect." };

  const profile = await getCurrentProfile(supabase);
  revalidatePath("/", "layout");
  redirect(profile ? homeForRole(profile.role) : "/login");
}

export async function forgotPasswordAction(formData: FormData) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return { error: "Password resets are disabled in demo mode." };
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredSiteUrl) {
    return {
      error: "Password reset is not configured. Please contact your coach.",
    };
  }

  let siteOrigin: string;
  try {
    const siteUrl = new URL(configuredSiteUrl);
    if (
      !["http:", "https:"].includes(siteUrl.protocol) ||
      siteUrl.username ||
      siteUrl.password
    ) {
      return {
        error: "Password reset is not configured. Please contact your coach.",
      };
    }
    siteOrigin = siteUrl.origin;
  } catch {
    return {
      error: "Password reset is not configured. Please contact your coach.",
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteOrigin}/login`,
  });
  if (error) {
    return { error: "Could not send the reset link. Please try again later." };
  }

  return { success: true };
}

export async function signOutAction(
  _previousState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  void _previousState;
  void _formData;
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true" || profile?.is_demo) {
    return {
      error: "Use Switch role instead of signing out of a demo account.",
    };
  }

  const { error } = await supabase.auth.signOut();
  if (error) return { error: "Could not sign out. Please try again." };
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function acceptInviteAction(token: string, formData: FormData) {
  const accountMode = String(formData.get("accountMode") ?? "");
  const password = String(formData.get("password") ?? "");
  if (typeof token !== "string" || token.length < 20 || token.length > 200) {
    return { error: "This invitation link is invalid." };
  }
  if (accountMode !== "create" && accountMode !== "existing") {
    return { error: "Choose whether to create an account or use an existing account." };
  }
  if (
    password.length === 0 ||
    password.length > 128 ||
    (accountMode === "create" && password.length < 8)
  ) {
    return {
      error: accountMode === "create"
        ? "Password must be between 8 and 128 characters."
        : "Enter your current password.",
    };
  }
  const admin = createAdminClient();

  const { data: invite, error: inviteError } = await admin
    .from("invites")
    .select("id,email,full_name,accepted_at,expires_at")
    .eq("token", token)
    .maybeSingle();

  if (inviteError || !invite) {
    return { error: "This invitation link is invalid." };
  }
  if (invite.accepted_at) {
    return { error: "This invitation has already been used." };
  }
  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    return { error: "This invitation link has expired." };
  }

  const supabase = await createClient();
  if (accountMode === "existing") {
    const { data: signedIn, error: signInError } =
      await supabase.auth.signInWithPassword({
        email: invite.email,
        password,
      });
    if (signInError || !signedIn.user) {
      return { error: "The email or password is incorrect." };
    }
    if (
      signedIn.user.email?.trim().toLowerCase() !==
      invite.email.trim().toLowerCase()
    ) {
      await supabase.auth.signOut();
      return { error: "Sign in with the email address on this invitation." };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", signedIn.user.id)
      .maybeSingle();
    if (profileError || !profile) {
      await supabase.auth.signOut();
      return { error: "Could not verify this student account. Please try again." };
    }
    if (profile.role !== "student") {
      await supabase.auth.signOut();
      return { error: "Only a student account can accept this invitation." };
    }
  } else {
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: invite.email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: invite.full_name,
        },
      });

    if (createError || !created.user) {
      return {
        error: "We could not create this account. If you already have an account, choose the existing-account option.",
      };
    }
  }

  const { data: acceptedInvite, error: updateError } = await admin
    .from("invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id)
    .is("accepted_at", null)
    .select("id")
    .maybeSingle();

  if (updateError || !acceptedInvite) {
    if (accountMode === "existing") await supabase.auth.signOut();
    return {
      error:
        "The invitation could not be marked as accepted. It may already have been used.",
    };
  }

  if (accountMode === "create") {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: invite.email,
      password,
    });
    if (signInError) {
      return { error: "Account created. Please sign in with your new password." };
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/students");
  revalidatePath("/homework/new");
  redirect("/my-studies");
}

export async function demoSignInAction(role: "coach" | "student") {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    redirect("/login");
  }
  if (role !== "coach" && role !== "student") {
    return { error: "Choose a valid demo role." };
  }

  const email =
    role === "coach"
      ? process.env.DEMO_COACH_EMAIL
      : process.env.DEMO_STUDENT_EMAIL;
  const password =
    role === "coach"
      ? process.env.DEMO_COACH_PASSWORD
      : process.env.DEMO_STUDENT_PASSWORD;

  if (!email || !password) {
    return { error: "Demo account is not configured." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Could not sign in to the demo account." };

  revalidatePath("/", "layout");
  redirect(role === "coach" ? "/dashboard" : "/my-studies");
}

export async function switchDemoRoleAction() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    redirect("/login");
  }

  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);
  await supabase.auth.signOut();

  const nextRole = profile?.role === "coach" ? "student" : "coach";
  const email =
    nextRole === "coach"
      ? process.env.DEMO_COACH_EMAIL
      : process.env.DEMO_STUDENT_EMAIL;
  const password =
    nextRole === "coach"
      ? process.env.DEMO_COACH_PASSWORD
      : process.env.DEMO_STUDENT_PASSWORD;

  if (!email || !password) {
    redirect("/login");
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login");

  revalidatePath("/", "layout");
  redirect(nextRole === "coach" ? "/dashboard" : "/my-studies");
}
