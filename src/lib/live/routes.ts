export interface LiveSessionRouteData {
  id: string;
  studyId: string;
  studentId: string;
  chapterId: string | null;
}

export function shouldShowStudentLiveBanner(pathname: string): boolean {
  return !/^\/live\/[^/]+\/?$/.test(pathname);
}

export function getLiveSessionHref(session: LiveSessionRouteData): string {
  const params = new URLSearchParams({ student: session.studentId });
  if (session.chapterId) params.set("chapter", session.chapterId);
  params.set("live", session.id);
  return `/session/${session.studyId}?${params.toString()}`;
}