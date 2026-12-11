import { notFound, redirect } from "next/navigation";
import UiShowcase from "@/src/components/ui/UiShowcase";
import PageContainer from "@/src/components/ui/PageContainer";
import { getCurrentProfile } from "@/src/lib/auth/profile";
import { createClient } from "@/supabase/server";

export default async function UiDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);
  if (!profile) redirect("/login");
  if (profile.role !== "coach") redirect("/my-studies");

  return (
    <PageContainer width="1100">
      <UiShowcase />
    </PageContainer>
  );
}