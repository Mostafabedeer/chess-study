"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/supabase/server";
import type { ActionState } from "@/src/lib/data/types";

type SettingsContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  role: "coach" | "student";
  isDemo: boolean;
};

async function getSettingsContext(): Promise<
  SettingsContext | { error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError)
    return { error: "Could not verify your sign-in. Please try again." };
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,is_demo")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return { error: "Could not load your profile. Please try again." };
  }
  if (!profile || (profile.role !== "coach" && profile.role !== "student")) {
    redirect("/login");
  }

  return {
    supabase,
    userId: user.id,
    role: profile.role,
    isDemo: profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  };
}

export async function saveProfileAction(
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const context = await getSettingsContext();
  if ("error" in context) return context;

  const fullName = String(formData.get("fullName") ?? "").trim();
  if (!fullName || fullName.length > 120) {
    return { error: "Enter a name between 1 and 120 characters." };
  }

  const profileUpdate: {
    full_name: string;
    fide_id?: string | null;
  } = { full_name: fullName };

  if (context.role === "coach") {
    const fideId = String(formData.get("fideId") ?? "").trim();
    if (fideId && !/^\d{1,10}$/.test(fideId)) {
      return { error: "FIDE ID must contain 1 to 10 digits." };
    }
    profileUpdate.fide_id = fideId || null;
  }

  const { data: updatedProfile, error } = await context.supabase
    .from("profiles")
    .update(profileUpdate)
    .eq("id", context.userId)
    .select("id")
    .maybeSingle();

  if (error) return { error: "Could not save your profile. Please try again." };
  if (!updatedProfile) {
    return {
      error: "Your profile could not be updated. Please refresh and try again.",
    };
  }

  revalidatePath("/settings");
  return { message: "Profile changes saved." };
}

export async function changePasswordAction(
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const context = await getSettingsContext();
  if ("error" in context) return context;
  if (context.isDemo) {
    return { error: "Password changes are disabled in demo mode." };
  }

  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 8 || password.length > 128) {
    return { error: "Password must be between 8 and 128 characters." };
  }
  if (password !== confirmation) {
    return { error: "The passwords do not match." };
  }

  const { error } = await context.supabase.auth.updateUser({ password });
  if (error)
    return { error: "Could not change your password. Please try again." };

  revalidatePath("/settings");
  return { message: "Password changed successfully." };
}

export async function signOutFromSettingsAction(
  _previousState: ActionState | null,
  _formData: FormData,
): Promise<ActionState> {
  void _previousState;
  void _formData;
  const context = await getSettingsContext();
  if ("error" in context) return context;
  if (context.isDemo) {
    return {
      error: "Use Switch role instead of signing out of a demo account.",
    };
  }

  const { error } = await context.supabase.auth.signOut();
  if (error) return { error: "Could not sign out. Please try again." };

  revalidatePath("/", "layout");
  redirect("/login");
}
