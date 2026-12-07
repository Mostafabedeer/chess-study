import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border px-4 py-4 text-center text-sm text-text-muted sm:px-6">
      <Link
        href="/about"
        className="inline-flex min-h-11 items-center text-accent underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
      >
        About and licenses
      </Link>
    </footer>
  );
}
