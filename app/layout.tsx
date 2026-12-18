import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { DashboardNavServer } from "@/components/layout/dashboard-nav/dashboard-nav-server";
import { DashboardNavSkeleton } from "@/components/layout/dashboard-nav/dashboard-nav-skeleton";
import { Header } from "@/components/layout/header";
import MotionProvider from "@/components/layout/providers/motion-provider";
import ThemeProvider from "@/components/layout/providers/theme-provider";

export const metadata: Metadata = {
  title: { default: "ExamDesk", template: "%s · ExamDesk" },
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <MotionProvider>
            <Header />
            <main className="page dashboard">
              <Suspense fallback={<DashboardNavSkeleton />}>
                <DashboardNavServer />
              </Suspense>
              <div className="content">{children}</div>
            </main>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
