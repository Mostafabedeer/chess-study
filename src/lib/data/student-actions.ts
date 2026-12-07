"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/supabase/server";
import { isUuid } from "@/src/lib/data/studies";
import type { ActionState } from "@/src/lib/data/types";

type CoachContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  isDemo: boolean;
};

async function getCoachContext(): Promise<CoachContext | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return { error: "Please sign in as a coach." };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,is_demo")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return { error: `Could not verify your account: ${profileError.message}` };
  }
  if (profile?.role !== "coach") {
    return { error: "Only a coach can manage students and study access." };
  }

  return {
    supabase,
    userId: user.id,
    isDemo: profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  };
}

export type InviteStudentState = {
  error?: string;
  inviteUrl?: string;
} | null;

export async function inviteStudentAction(
  _previousState: InviteStudentState,
  formData: FormData,
): Promise<InviteStudentState> {
  const context = await getCoachContext();
  if ("error" in context) return context;
  if (context.isDemo) return { error: "Invites are disabled in demo mode." };

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (fullName.length > 120) {
    return { error: "Name must be 120 characters or fewer." };
  }

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredSiteUrl) {
    return { error: "Set NEXT_PUBLIC_SITE_URL before creating invitations." };
  }

  let siteOrigin: string;
  try {
    const siteUrl = new URL(configuredSiteUrl);
    if (
      !["http:", "https:"].includes(siteUrl.protocol) ||
      siteUrl.username ||
      siteUrl.password
    ) {
      return { error: "NEXT_PUBLIC_SITE_URL must be a valid http(s) URL." };
    }
    siteOrigin = siteUrl.origin;
  } catch {
    return { error: "NEXT_PUBLIC_SITE_URL must be a valid http(s) URL." };
  }

  const { data: accountExists, error: accountError } =
    await context.supabase.rpc("invite_email_has_account", {
      p_email: email,
    });
  if (accountError) {
    return {
      error: `Could not check whether that email already has an account: ${accountError.message}`,
    };
  }
  if (accountExists) {
    return { error: "An account already exists for that email." };
  }

  const { data: pendingInvites, error: pendingError } = await context.supabase
    .from("invites")
    .select("id,email,expires_at")
    .eq("invited_by", context.userId)
    .is("accepted_at", null);

  if (pendingError) {
    return {
      error: `Could not check pending invitations: ${pendingError.message}`,
    };
  }

  for (const invite of pendingInvites) {
    if (invite.email.toLowerCase() !== email) continue;
    if (new Date(invite.expires_at).getTime() > Date.now()) {
      return { error: "There is already a pending invitation for that email." };
    }

    const { error: expiredInviteError } = await context.supabase
      .from("invites")
      .delete()
      .eq("id", invite.id);
    if (expiredInviteError) {
      return {
        error: `Could not clear the expired invitation: ${expiredInviteError.message}`,
      };
    }
  }

  const { data: invite, error: inviteError } = await context.supabase
    .from("invites")
    .insert({
      email,
      full_name: fullName || null,
      invited_by: context.userId,
    })
    .select("token")
    .single();

  if (inviteError) {
    if (inviteError.code === "23505") {
      return { error: "There is already a pending invitation for that email." };
    }
    return { error: `Could not create the invitation: ${inviteError.message}` };
  }

  revalidatePath("/students");
  return {
    inviteUrl: `${siteOrigin}/accept-invite/${invite.token}`,
  };
}

export async function revokeInviteAction(
  inviteId: string,
): Promise<ActionState> {
  const context = await getCoachContext();
  if ("error" in context) return context;
  if (context.isDemo)
    return { error: "Invitations cannot be revoked in demo mode." };
  if (!isUuid(inviteId)) return { error: "Invalid invitation." };

  const { data: deletedInvite, error } = await context.supabase
    .from("invites")
    .delete()
    .eq("id", inviteId)
    .eq("invited_by", context.userId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not revoke invitation: ${error.message}` };
  if (!deletedInvite) return { error: "Invitation not found." };

  revalidatePath("/students");
  return { message: "Invitation revoked." };
}

export async function setStudentStudyAssignmentAction(
  studyId: string,
  studentId: string,
  assign: boolean,
): Promise<ActionState> {
  const context = await getCoachContext();
  if ("error" in context) return context;
  if (!isUuid(studyId) || !isUuid(studentId) || typeof assign !== "boolean") {
    return { error: "Invalid study or student." };
  }
  if (!assign && context.isDemo) {
    return { error: "Assignments cannot be removed in demo mode." };
  }

  const [
    { data: study, error: studyError },
    { data: student, error: studentError },
  ] = await Promise.all([
    context.supabase
      .from("studies")
      .select("id")
      .eq("id", studyId)
      .eq("owner_id", context.userId)
      .maybeSingle(),
    context.supabase
      .from("profiles")
      .select("id")
      .eq("id", studentId)
      .eq("role", "student")
      .maybeSingle(),
  ]);

  if (studyError)
    return { error: `Could not verify study: ${studyError.message}` };
  if (!study) return { error: "Study not found." };
  if (studentError) {
    return { error: `Could not verify student: ${studentError.message}` };
  }
  if (!student) return { error: "Student not found." };

  const result = assign
    ? await context.supabase
        .from("assignments")
        .upsert(
          { study_id: studyId, student_id: studentId },
          { onConflict: "study_id,student_id", ignoreDuplicates: true },
        )
    : await context.supabase
        .from("assignments")
        .delete()
        .eq("study_id", studyId)
        .eq("student_id", studentId);

  if (result.error) {
    return {
      error: `Could not ${assign ? "assign" : "unassign"} study: ${result.error.message}`,
    };
  }

  revalidatePath("/students");
  revalidatePath("/studies");
  revalidatePath(`/studies/${studyId}/edit`);
  return { message: assign ? "Study assigned." : "Study unassigned." };
}

export async function updateStudyAssignmentsAction(
  studyId: string,
  studentIds: string[],
): Promise<ActionState> {
  const context = await getCoachContext();
  if ("error" in context) return context;
  if (
    !isUuid(studyId) ||
    !Array.isArray(studentIds) ||
    studentIds.length > 500
  ) {
    return { error: "Invalid study or student selection." };
  }

  const selectedIds = [...new Set(studentIds)];
  if (selectedIds.some((studentId) => !isUuid(studentId))) {
    return { error: "Invalid student selection." };
  }

  const [
    { data: study, error: studyError },
    { data: currentAssignments, error: assignmentError },
  ] = await Promise.all([
    context.supabase
      .from("studies")
      .select("id")
      .eq("id", studyId)
      .eq("owner_id", context.userId)
      .maybeSingle(),
    context.supabase
      .from("assignments")
      .select("student_id")
      .eq("study_id", studyId),
  ]);

  if (studyError)
    return { error: `Could not verify study: ${studyError.message}` };
  if (!study) return { error: "Study not found." };
  if (assignmentError) {
    return {
      error: `Could not check current assignments: ${assignmentError.message}`,
    };
  }

  if (
    context.isDemo &&
    currentAssignments.some(
      (assignment) => !selectedIds.includes(assignment.student_id),
    )
  ) {
    return { error: "Assignments cannot be removed in demo mode." };
  }

  if (selectedIds.length > 0) {
    const { data: students, error: studentsError } = await context.supabase
      .from("profiles")
      .select("id")
      .eq("role", "student")
      .in("id", selectedIds);

    if (studentsError) {
      return {
        error: `Could not verify selected students: ${studentsError.message}`,
      };
    }
    if (students.length !== selectedIds.length) {
      return { error: "Every selected account must be a student." };
    }
  }

  const { error: updateError } = await context.supabase.rpc(
    "set_study_assignments",
    {
      p_study: studyId,
      p_student_ids: selectedIds,
    },
  );

  if (updateError) {
    return { error: `Could not update study sharing: ${updateError.message}` };
  }

  revalidatePath("/students");
  revalidatePath("/studies");
  revalidatePath(`/studies/${studyId}/edit`);
  return { message: "Study sharing updated." };
}
