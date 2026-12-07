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
  const password = String(formData.get("password") ?? "");
  if (typeof token !== "string" || token.length < 20 || token.length > 200) {
    return { error: "This invitation link is invalid." };
  }
  if (password.length < 8 || password.length > 128) {
    return { error: "Password must be between 8 and 128 characters." };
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
    return { error: "We could not create this account. It may already exist." };
  }

  const { data: acceptedInvite, error: updateError } = await admin
    .from("invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id)
    .is("accepted_at", null)
    .select("id")
    .maybeSingle();

  if (updateError || !acceptedInvite) {
    return {
      error:
        "The account was created, but the invitation could not be marked as accepted.",
    };
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: invite.email,
    password,
  });
  if (signInError) {
    return { error: "Account created. Please sign in with your new password." };
  }

  revalidatePath("/", "layout");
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
