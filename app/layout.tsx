import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";
import { switchDemoRoleAction } from "@/src/lib/auth/actions";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-inter",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-newsreader",
});

export const metadata: Metadata = {
  title: "ChessStudy",
  description: "Chess studies for coaches and students",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-text">
        {demoMode && (
          <div className="demo-banner flex h-9 w-full items-center justify-between bg-accent px-4 text-sm font-medium text-accent-text sm:px-6">
            <span>
              <span className="hidden sm:inline">Demo mode: sample data, resets every night</span>
              <span className="sm:hidden">Demo mode</span>
            </span>
            <form action={switchDemoRoleAction}>
              <button type="submit" className="h-9 underline underline-offset-2">
                Switch role
              </button>
            </form>
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
