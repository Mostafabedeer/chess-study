import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/supabase/admin";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return Response.json({ ok: true, skipped: true });
  }

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      { error: "Cron endpoint is not configured." },
      { status: 503 },
    );
  }

  const provided = authorization.startsWith("Bearer ")
    ? Buffer.from(authorization.slice("Bearer ".length))
    : Buffer.alloc(0);
  const expected = Buffer.from(secret);
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { error } = await createAdminClient().rpc("reset_demo_data" as never);
    if (error) {
      console.error("Demo data reset failed.", error);
      return Response.json(
        { error: "Demo data reset failed." },
        { status: 500 },
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Demo data reset failed.", error);
    return Response.json(
      { error: "Demo data reset failed." },
      { status: 500 },
    );
  }
}