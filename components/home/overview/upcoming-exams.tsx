import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";
import { Section } from "@/components/ui/layout/section";
import { Typography } from "@/components/ui/typography";
import { INTL_TAG } from "@/i18n/config";
import { getTranslator } from "@/i18n/server";
import { shiftDays } from "@/utils/date/calendar";
import type { UpcomingExam } from "./load-overview";
import styles from "./overview.module.css";

const MAX_ROWS = 5;
/** Больше групп в строку не помещается: вместо названий пишется их число. */
const MAX_GROUPS = 3;

/** Экзамены с датой, ближайшие первыми. */
export async function UpcomingExams({ exams, today }: { exams: UpcomingExam[]; today: string }) {
    const { t, plural, locale } = await getTranslator();
    const format = new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "long", weekday: "short", timeZone: "UTC" });
    const day = (date: string) => date === today
        ? t("common.today")
        : date === shiftDays(today, 1)
            ? t("home.overview.tomorrow")
            : format.format(new Date(`${date}T00:00:00Z`));
    const who = ({ students: { total, groups } }: UpcomingExam) => {
        if (!total) return t("home.overview.problems.noStudents");
        const names = groups.map(group => group.name).filter(Boolean);
        return [
            names.length > MAX_GROUPS ? plural("home.groupsPlural", names.length) : names.join(", "),
            plural("home.studentsPlural", total),
        ].filter(Boolean).join(" · ");
    };

    return (
        <Section id="upcoming-title" title={t("home.overview.upcoming")}>
            <ul className={styles.list}>
                {exams.slice(0, MAX_ROWS).map(exam => (
                    <li key={exam.id}>
                        <Link className={styles.row} href={`/exam/${exam.id}/edit`} prefetch={false}>
                            <CalendarDays className={styles.icon} strokeWidth={1.75} aria-hidden />
                            <span className={styles.planned}>
                                <span className={styles.when}>
                                    <span className={styles.day}>{day(exam.schedule.date!)}</span>
                                    {exam.schedule.start && <span className={styles.note}>{`${exam.schedule.start}–${exam.schedule.end}`}</span>}
                                </span>
                                <span className={styles.text}>
                                    <span className={styles.name}>{exam.name}</span>
                                    <span className={styles.note}>{who(exam)}</span>
                                </span>
                            </span>
                            <ChevronRight className={styles.arrow} size={18} aria-hidden />
                        </Link>
                    </li>
                ))}
                {exams.length > MAX_ROWS && (
                    <li><Link className={styles.more} href="/exam">{t("home.overview.more", { n: exams.length - MAX_ROWS })}</Link></li>
                )}
                {exams.length === 0 && (
                    <li className={styles.empty}><Typography type="body" color="muted">{t("home.overview.noUpcoming")}</Typography></li>
                )}
            </ul>
        </Section>
    );
}
