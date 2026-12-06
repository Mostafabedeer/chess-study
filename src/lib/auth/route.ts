export const publicRoutes = ["/login", "/forgot-password"];

export const coachRoutes = [
  "/dashboard",
  "/studies",
  "/games",
  "/students",
  "/comments",
  "/session",
  "/settings",
];

export function isPublicRoute(pathname: string) {
  return (
    publicRoutes.includes(pathname) ||
    pathname === "/accept-invite" ||
    pathname.startsWith("/accept-invite/")
  );
}

export function isCoachRoute(pathname: string) {
  return coachRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
