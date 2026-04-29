import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "StudyPilot AI",
  description: "Upload lecture material, generate grounded flashcards and quizzes, and follow an adaptive study plan.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <SiteHeader />
          {children}
        </div>
      </body>
    </html>
  );
}
