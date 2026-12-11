import { ButtonLink, PageContainer } from "@/src/components/ui";

export default function NotFound() {
  return (
    <PageContainer width="780" className="ui-not-found-page">
      <div>
        <p className="ui-not-found-code">404</p>
        <h1 className="ui-not-found-title">Page not found</h1>
        <p className="ui-not-found-description">
          The page may have moved, or you may not have access to it.
        </p>
        <ButtonLink href="/" className="mt-6">
          Return home
        </ButtonLink>
      </div>
    </PageContainer>
  );
}
