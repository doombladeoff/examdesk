import type { Metadata } from "next";
import "./globals.css";
import "./typography.css";
import { Suspense } from "react";
import { LeaveAlertsGate } from "@/components/alerts/leave-alerts-gate";
import { Header } from "@/components/layout/header";
import ThemeProvider from "@/components/layout/providers/theme-provider";
import { Messages } from "@/i18n/messages-provider";
import { getLocale } from "@/i18n/server";
import { DashboardNavServer } from "@/components/layout/dashboard-nav/dashboard-nav-server";
import styles from "./layout.module.css";

export const metadata: Metadata = {
    title: { default: "ExamDesk", template: "%s · ExamDesk" },
    robots: { index: false, follow: false },
};

export default async function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const locale = await getLocale();

    return (
        <html lang={locale} suppressHydrationWarning>
            <body>
                <ThemeProvider>
                    {/* Общие тексты для клиентских компонентов шапки и диалогов;
                страницы дополняют их своими разделами */}
                    <Messages ns={["common", "shell"]}>
                        <Header />
                        <div className={styles.workspace}>
                            <Suspense fallback={null}>
                                <DashboardNavServer />
                            </Suspense>
                            <main id="main" className={`${styles.main} content`}>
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
