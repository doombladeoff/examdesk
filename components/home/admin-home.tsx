import Link from "next/link";
import { Activity, ChevronRight, ClipboardList, Presentation, Ticket, Users } from "lucide-react";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Section } from "@/components/ui/layout/section";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import { Messages } from "@/i18n/messages-provider";
import { RUNS_PAGE_SIZE, listExamRuns } from "@/lib/exams/exam-runs";
import { listExams } from "@/lib/exams/exams";
import { dayInKyiv } from "@/utils/date/calendar";
import { currentExams, upcomingExams } from "@/utils/exams/plan-exams";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";
import { ExamHistory } from "./exam-history";
import { AttentionList } from "./overview/attention-list";
import { loadAttention, loadRunning, loadUpcoming } from "./overview/load-overview";
import { RunningExams } from "./overview/running-exams";
import { UpcomingExams } from "./overview/upcoming-exams";
import styles from "./admin-home.module.css";

/** Главная администратора: что идёт прямо сейчас, на телефоне переход в разделы, и прошедшие экзамены. */
export async function AdminHome({ page }: { page: number }) {
    const [{ t }, exams, history] = await Promise.all([getTranslator(), listExams(), listExamRuns(page)]);
    const today = dayInKyiv(new Date());
    const [running, attention, upcoming] = await Promise.all([
        loadRunning(exams.filter(exam => exam.active)),
        loadAttention(currentExams(exams, today), today),
        loadUpcoming(upcomingExams(exams, today)),
    ]);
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
                {running.length
                    ? <Messages ns={["home"]}><RunningExams exams={running} /></Messages>
                    : (
                            <div className={styles.panel}>
                                <Typography type="body" color="muted">{t("home.noneRunning")}</Typography>
                            </div>
                        )}
            </Section>

            {attention.length > 0 && <AttentionList exams={attention} />}
            <UpcomingExams exams={upcoming} today={today} />

            <div className={styles.phoneOnly}>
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
            </div>

            <Messages ns={["home"]}>
                <ExamHistory {...history} pageSize={RUNS_PAGE_SIZE} />
            </Messages>
        </PageStack>
    );
}
