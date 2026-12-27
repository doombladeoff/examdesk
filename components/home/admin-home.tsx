import Link from "next/link";
import { Activity, ChevronRight, ClipboardList, ListChecks, Presentation, Ticket, Users } from "lucide-react";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Section } from "@/components/ui/layout/section";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import { Messages } from "@/i18n/messages-provider";
import { RUNS_PAGE_SIZE, listExamRuns } from "@/lib/exams/exam-runs";
import { listExams } from "@/lib/exams/exams";
import { cn } from "@/utils/styles/cn";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";
import { ExamHistory } from "./exam-history";
import styles from "./admin-home.module.css";

/** Главная администратора: что идёт прямо сейчас, переход в разделы и прошедшие экзамены. */
export async function AdminHome({ page }: { page: number }) {
    const [{ t }, exams, history] = await Promise.all([getTranslator(), listExams(), listExamRuns(page)]);
    const running = exams.filter(exam => exam.active);
    const sections = [
        { href: "/exam", icon: ClipboardList, title: t("home.exams"), hint: t("home.examPageHint") },
        ...(LEAVE_TRACKING_ENABLED ? [{ href: "/exam/tracking", icon: Activity, title: t("shell.nav.tracking"), hint: t("home.trackingHint") }] : []),
        { href: "/admin/ticket-sets", icon: Ticket, title: t("ticketSets.title"), hint: t("ticketSets.homeHint") },
        { href: "/admin/students", icon: Users, title: t("shell.nav.students"), hint: t("home.studentsHint") },
        { href: "/admin/teachers", icon: Presentation, title: t("shell.nav.teachers"), hint: t("teachers.pageHint") },
    ];

    return (
        <PageStack>
            <PageHeader title={t("home.adminHeading")} />

            <Section id="running-title" title={t("home.runningNow")}>
                <div className={styles.panel}>
                    {running.length
                        ? (
                                <ul className={styles.running}>
                                    {running.map(exam => (
                                        <li key={exam.id}>
                                            <Typography type="h5" as="h3" className={styles.examName}>{exam.name}</Typography>
                                            <StatusPill tone="ok">{t("home.examActive")}</StatusPill>
                                            <Link className={cn("btn btn-secondary", styles.live)} href={`/exam/${exam.id}/live`} prefetch={false}>
                                                <ListChecks size={16} aria-hidden />
                                                {t("home.live.title")}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )
                        : <Typography type="body" color="muted">{t("home.noneRunning")}</Typography>}
                </div>
            </Section>

            <Section id="actions-title" title={t("home.quickActions")}>
                <nav className={styles.sections} aria-labelledby="actions-title">
                    {sections.map(({ href, icon: Icon, title, hint }) => (
                        <Link key={href} href={href} className={styles.section}>
                            <Icon className={styles.icon} strokeWidth={1.75} aria-hidden />
                            <span className={styles.text}>
                                <strong>{title}</strong>
                                <span>{hint}</span>
                            </span>
                            <ChevronRight className={styles.arrow} size={18} aria-hidden />
                        </Link>
                    ))}
                </nav>
            </Section>

            <Messages ns={["home"]}>
                <ExamHistory {...history} pageSize={RUNS_PAGE_SIZE} />
            </Messages>
        </PageStack>
    );
}
