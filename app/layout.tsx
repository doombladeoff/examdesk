import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "./globals.css";
import ThemeProvider from "@/components/theme-provider";
import { getSession } from "@/lib/session";
import { getIsAdmin } from "@/lib/auth";
import { DashboardNav } from "./dashboard-nav";
import styles from "./home.module.css";
import { SiteHeader } from "@/components/header";
const onest = Onest({
  subsets: ["latin", "cyrillic"],
  variable: "--font-onest",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ExamDesk",
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  const isAdmin = session ? await getIsAdmin(session.uid) : false;

  return (
    <html lang="uk" suppressHydrationWarning>
      <body className={onest.variable}>
        <ThemeProvider>
          <main className="shell">
            <SiteHeader />

            <div className={styles.dashboard}>
              <DashboardNav isAdmin={isAdmin} />
              {children}
            </div>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
