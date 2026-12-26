import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
// Палитра сайта. Прежняя синяя тема: "./palettes/blue.css"
import "./palettes/mono.css";
import "./typography.css";
import { Suspense } from "react";
import { LeaveAlertsGate } from "@/components/tracking/leave-alerts-gate";
import { Header } from "@/components/layout/header";
import ThemeProvider from "@/components/layout/providers/theme-provider";
import { Messages } from "@/i18n/messages-provider";
import { getLocale, getTranslator } from "@/i18n/server";
import { DashboardNavServer } from "@/components/layout/dashboard-nav/dashboard-nav-server";
import styles from "./layout.module.css";

const inter = Inter({ subsets: ["cyrillic", "latin"], variable: "--font-inter", display: "swap" });

export const viewport: Viewport = {
    viewportFit: "cover",
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#fbfbfd" },
        { media: "(prefers-color-scheme: dark)", color: "#1c1c1e" },
    ],
};

export const metadata: Metadata = {
    title: { default: "ExamDesk", template: "%s · ExamDesk" },
    robots: { index: false, follow: false },
    // Запасной app/favicon.ico Next.js подключает сам. Прежние синие иконки: public/site-icon.{svg,png,ico}
    icons: {
        icon: { url: "/site-icon-mono.svg", sizes: "any", type: "image/svg+xml" },
        apple: { url: "/site-icon-mono.png", sizes: "180x180", type: "image/png" },
    },
};

export default async function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const locale = await getLocale();
    const { t } = await getTranslator();

    return (
        <html lang={locale} className={inter.variable} suppressHydrationWarning>
            <body>
                <ThemeProvider>
                    {/* Общие тексты для клиентских компонентов шапки и диалогов;
                страницы дополняют их своими разделами */}
                    <Messages ns={["common", "shell"]}>
                        <a href="#main" className="skip-link">{t("shell.skip")}</a>
                        <Header />
                        <div className={styles.workspace}>
                            <Suspense fallback={null}>
                                <DashboardNavServer />
                            </Suspense>
                            <main id="main" tabIndex={-1} className={`${styles.main} content`}>
                                {children}
                            </main>
                        </div>
                        {/* Уведомления только администратору; не задерживают первый кадр */}
                        <Suspense fallback={null}>
                            <LeaveAlertsGate />
                        </Suspense>
                    </Messages>
                </ThemeProvider>
            </body>
        </html>
    );
}
