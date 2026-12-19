import type { Metadata } from "next";
import "./globals.css";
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
            <main id="main" className="container content">
              {children}
            </main>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
