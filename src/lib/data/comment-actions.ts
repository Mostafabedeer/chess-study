"use server";

import { revalidatePath } from "next/cache";
import { getPathForPosition, parsePgn } from "@/src/lib/chess/pgn";
import { isUuid, requireCoach, validateText } from "@/src/lib/data/studies";
import { requireStudent } from "@/src/lib/data/students";
import type { PgnPositionReference } from "@/src/lib/chess/pgn";

export interface CommentActionState {
  error?: string;
  sent?: boolean;
}

export async function addStudentCommentAction(
  chapterId: string,
  position: PgnPositionReference,
  parentId: string | null,
  _previousState: CommentActionState | null,
  formData: FormData,
): Promise<CommentActionState | null> {
  const { supabase, user } = await requireStudent();
  if (!isUuid(chapterId) || (parentId !== null && !isUuid(parentId))) {
    return { error: "This chapter or comment is no longer available." };
  }
  if (
    !Number.isSafeInteger(position.ply) ||
    position.ply < 1 ||
    !position.san ||
    position.san.length > 32 ||
    !position.fen ||
    position.fen.length > 128
  ) {
    return { error: "Select a valid move before sending a comment." };
  }

  const body = validateText(formData, "body", "Comment", 2000, false).value;
  if (!body) return null;

  const { data: chapter, error: chapterError } = await supabase
    .from("chapters")
    .select("id,study_id,pgn")
    .eq("id", chapterId)
    .maybeSingle();
  if (chapterError) {
    throw new Error(`Could not check chapter access: ${chapterError.message}`);
  }
  if (!chapter) {
    return { error: "This chapter is no longer available to you." };
  }

  const { data: assignment, error: assignmentError } = await supabase
    .from("assignments")
    .select("study_id")
    .eq("student_id", user.id)
    .eq("study_id", chapter.study_id)
    .maybeSingle();
  if (assignmentError) {
    throw new Error(`Could not check study access: ${assignmentError.message}`);
  }
  if (!assignment) {
    return { error: "You can only comment on studies shared with you." };
  }

  const parsedPgn = parsePgn(chapter.pgn);
  if (!parsedPgn.ok || !getPathForPosition(parsedPgn.tree, position)) {
    return { error: "This move is no longer available in the chapter." };
  }

  if (parentId) {
    const { data: parent, error: parentError } = await supabase
      .from("comments")
      .select("id,chapter_id,author_id,parent_id,ply,san,fen")
      .eq("id", parentId)
      .maybeSingle();
    if (parentError) {
      throw new Error(`Could not check comment thread: ${parentError.message}`);
    }
    if (!parent || parent.chapter_id !== chapter.id) {
      return { error: "You can only reply within your own comment thread." };
    }

    let belongsToStudent = parent.author_id === user.id;
    if (!belongsToStudent && parent.parent_id) {
      const { data: root, error: rootError } = await supabase
        .from("comments")
        .select("id,author_id,chapter_id")
        .eq("id", parent.parent_id)
        .maybeSingle();
      if (rootError) {
        throw new Error(`Could not check comment thread: ${rootError.message}`);
      }
      belongsToStudent =
        root?.author_id === user.id && root.chapter_id === chapter.id;
    }

    if (
      !belongsToStudent ||
      parent.ply !== position.ply ||
      parent.san !== position.san ||
      parent.fen !== position.fen
    ) {
      return { error: "You can only reply within your own comment thread." };
    }
  }

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: rateLimitError } = await supabase
    .from("comments")
    .select("id", { count: "exact", head: true })
    .eq("author_id", user.id)
    .gte("created_at", since);
  if (rateLimitError) {
    throw new Error(`Could not check comment limit: ${rateLimitError.message}`);
  }
  if ((count ?? 0) >= 20) {
    return {
      error: "You have reached the 20-comment hourly limit. Please try again later.",
    };
  }

  const { error: insertError } = await supabase.from("comments").insert({
    chapter_id: chapter.id,
    author_id: user.id,
    parent_id: parentId,
    ply: position.ply,
    san: position.san,
    fen: position.fen,
    body,
  });
  if (insertError) {
    if (insertError.code === "P0001") {
      return {
        error: "You have reached the 20-comment hourly limit. Please try again later.",
      };
    }
    throw new Error(`Could not send comment: ${insertError.message}`);
  }

  revalidatePath(`/my-studies/${chapter.study_id}`);
  return { sent: true };
}

export async function replyToStudentCommentAction(
  commentId: string,
  _previousState: CommentActionState | null,
  formData: FormData,
): Promise<CommentActionState> {
  if (!isUuid(commentId)) return { error: "This comment is no longer available." };
  const body = validateText(formData, "body", "Reply", 2000, false).value;
  const { supabase, user } = await requireCoach();
  if (!body) return {};
  const { data: original, error: commentError } = await supabase
    .from("comments")
    .select("id,chapter_id,author_id,parent_id,ply,san,fen")
    .eq("id", commentId)
    .maybeSingle();
  if (commentError) {
    throw new Error(`Could not load student comment: ${commentError.message}`);
  }
  if (!original || original.parent_id !== null || original.author_id === user.id) {
    return { error: "This student comment is no longer available to reply to." };
  }

  const { data: chapter, error: chapterError } = await supabase
    .from("chapters")
    .select("id,study_id")
    .eq("id", original.chapter_id)
    .maybeSingle();
  if (chapterError) {
    throw new Error(`Could not check chapter access: ${chapterError.message}`);
  }
  if (!chapter) return { error: "This chapter is no longer available." };

  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id")
    .eq("id", chapter.study_id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (studyError) {
    throw new Error(`Could not check study access: ${studyError.message}`);
  }
  if (!study) return { error: "You can only reply to comments on your studies." };

  const { data: student, error: studentError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", original.author_id)
    .eq("role", "student")
    .maybeSingle();
  if (studentError) {
    throw new Error(`Could not check comment author: ${studentError.message}`);
  }
  if (!student) return { error: "This comment was not written by a student." };

  const { data: replies, error: replyError } = await supabase
    .from("comments")
    .select("id")
    .eq("parent_id", original.id)
    .eq("author_id", user.id)
    .limit(1);
  if (replyError) {
    throw new Error(`Could not check existing replies: ${replyError.message}`);
  }
  if (replies.length > 0) return { error: "This comment has already been answered." };

  const { error: insertError } = await supabase.from("comments").insert({
    chapter_id: original.chapter_id,
    author_id: user.id,
    parent_id: original.id,
    ply: original.ply,
    san: original.san,
    fen: original.fen,
    body,
  });
  if (insertError) {
    throw new Error(`Could not send reply: ${insertError.message}`);
  }

  revalidatePath("/comments");
  revalidatePath("/dashboard");
  revalidatePath("/my-studies", "layout");
  return { sent: true };
}
