"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/src/lib/supabase/server";
import { getCurrentProfile, homeForRole } from "@/src/lib/auth/profile";
import { createAdminClient } from "@/src/lib/supabase/admin";

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is incorrect." };

  const profile = await getCurrentProfile(supabase);
  revalidatePath("/", "layout");
  redirect(profile ? homeForRole(profile.role) : "/login");
}

export async function forgotPasswordAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ??
    `${headerStore.get("x-forwarded-proto") ?? "http"}://${headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "localhost"}`;

  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/login`,
  });

  return { success: true };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function acceptInviteAction(token: string, formData: FormData) {
  const password = String(formData.get("password") ?? "");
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
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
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

  const { error: updateError } = await admin
    .from("invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id)
    .is("accepted_at", null);

  if (updateError) {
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
