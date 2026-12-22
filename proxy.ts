import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/src/types/database.types";
import { isCoachRoute, isPublicRoute } from "@/src/lib/auth/route";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/cron/reset-demo") {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  if (!user && !isPublicRoute(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role === "student" && pathname === "/homework") {
      const destination = request.nextUrl.clone();
      destination.pathname = "/student-homework";
      const rewrite = NextResponse.rewrite(destination, { request });
      response.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie));
      return rewrite;
    }

    if (profile?.role === "student" && pathname === "/student-homework") {
      const url = request.nextUrl.clone();
      url.pathname = "/homework";
      return NextResponse.redirect(url);
    }

    if (profile?.role === "student" && isCoachRoute(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/my-studies";
      url.search = "";
      return NextResponse.redirect(url);
    }

    if (isPublicRoute(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = profile?.role === "coach" ? "/dashboard" : "/my-studies";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
