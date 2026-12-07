"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#14171c] font-sans text-[#e8eaed]">
        <main className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-12 sm:px-6">
          <section
            role="alert"
            className="w-full rounded-xl border border-[#6b2f2f] bg-[#2a1a1a] p-5 sm:p-6"
          >
            <h1 className="text-xl font-semibold">ChessStudy could not start</h1>
            <p className="mt-2 text-sm text-[#c4cad2]">
              An unexpected error occurred. Please try again.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[#232932] px-5 text-[#e8eaed] outline-none hover:bg-[#2a2f38] focus-visible:ring-2 focus-visible:ring-[#4fb3a3]"
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
