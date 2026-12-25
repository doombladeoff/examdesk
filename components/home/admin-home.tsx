import Link from "next/link";
import { Activity, ChevronRight, ClipboardList, Ticket, Users } from "lucide-react";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import { listExams } from "@/lib/exams/exams";
import styles from "./admin-home.module.css";

/** Главная администратора: что идёт прямо сейчас и переход в разделы. */
export async function AdminHome() {
    const [{ t }, exams] = await Promise.all([getTranslator(), listExams()]);
    const running = exams.filter(exam => exam.active);
    const sections = [
        { href: "/exam", icon: ClipboardList, tone: "blue", title: t("home.exams"), hint: t("home.examPageHint") },
        { href: "/exam/tracking", icon: Activity, tone: "orange", title: t("shell.nav.tracking"), hint: t("home.trackingHint") },
        { href: "/admin/ticket-sets", icon: Ticket, tone: "purple", title: t("ticketSets.title"), hint: t("ticketSets.homeHint") },
        { href: "/admin/students", icon: Users, tone: "green", title: t("shell.nav.students"), hint: t("home.studentsHint") },
    ];

    return (
        <PageStack>
            <PageHeader title={t("home.adminHeading")} />

            <section className={styles.panel} aria-labelledby="running-title">
                <Typography type="h5" as="h2" id="running-title">{t("home.runningNow")}</Typography>
                {running.length
                    ? (
                            <ul className={styles.running}>
                                {running.map(exam => (
                                    <li key={exam.id}>
                                        <Typography type="h4" as="h3" className={styles.examName}>{exam.name}</Typography>
                                        <StatusPill tone="ok">{t("home.examActive")}</StatusPill>
                                    </li>
                                ))}
                            </ul>
                        )
                    : <Typography type="body" color="muted">{t("home.noneRunning")}</Typography>}
            </section>

            <nav className={styles.sections} aria-label={t("home.adminTitle")}>
                {sections.map(({ href, icon: Icon, tone, title, hint }) => (
                    <Link key={href} href={href} className={styles.section}>
                        <span className={styles.icon} data-tone={tone} aria-hidden><Icon size={22} /></span>
                        <span className={styles.text}>
                            <strong>{title}</strong>
                            <span>{hint}</span>
                        </span>
                        <ChevronRight className={styles.arrow} size={18} aria-hidden />
                    </Link>
                ))}
            </nav>
        </PageStack>
    );
}
