import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/src/types/database.types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export async function getCurrentProfile(
  supabase: SupabaseClient<Database>,
): Promise<Profile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return data;
}

export function homeForRole(role: Profile["role"] | undefined) {
  return role === "coach" ? "/dashboard" : "/my-studies";
}
