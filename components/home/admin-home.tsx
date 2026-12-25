import Link from "next/link";
import { Activity, ChevronRight, ClipboardList, Users } from "lucide-react";
import { PageHeader, PageStack } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import { listExams } from "@/lib/exams";
import styles from "./admin-home.module.css";

/** Главная администратора: что идёт прямо сейчас и переход в разделы. */
export async function AdminHome() {
    const [{ t }, exams] = await Promise.all([getTranslator(), listExams()]);
    const running = exams.filter(exam => exam.active && !exam.deleting);
    const sections = [
        { href: "/exam", icon: ClipboardList, title: t("home.exams"), hint: t("home.examPageHint") },
        { href: "/exam/tracking", icon: Activity, title: t("shell.nav.tracking"), hint: t("home.trackingHint") },
        { href: "/admin/students", icon: Users, title: t("shell.nav.students"), hint: t("home.studentsHint") },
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
                {sections.map(({ href, icon: Icon, title, hint }) => (
                    <Link key={href} href={href} className={styles.section}>
                        <Icon className={styles.icon} size={22} aria-hidden />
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
