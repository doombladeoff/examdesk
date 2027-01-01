import Link from "next/link";
import { CalendarDays, ClipboardList, GraduationCap, Radio, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/data/avatar";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { StudentAssignment } from "@/lib/exams/exams";
import type { Student } from "@/types/student";
import { dayInKyiv } from "@/utils/date/calendar";
import { formatNearDay } from "@/utils/date/near-day";
import { upcomingExams } from "@/utils/exams/plan-exams";
import { keepHyphens } from "@/utils/text/keep-hyphens";
import styles from "./student-header.module.css";

/** Шапка кабинета: кто вошёл, его группа и что ждёт дальше. exams: только непрошедшие экзамены. */
export async function StudentHeader({ student, groups, exams, examPath }: { student: Student; groups: string[]; exams: StudentAssignment[]; examPath: string }) {
    const { t, locale } = await getTranslator();
    const today = dayInKyiv(new Date());
    const running = exams.find(exam => exam.active);
    const next = running ? undefined : upcomingExams(exams, today)[0];
    const day = next?.schedule.date && formatNearDay(next.schedule.date, today, locale, {
        today: t("common.today"),
        tomorrow: t("home.overview.tomorrow"),
    });

    return (
        <header className={styles.card}>
            <div className={styles.person}>
                <Avatar size="xl" name={student.name} email={student.email} photo={student.photo} eager />
                <div className={styles.personText}>
                    <Typography type="h1" className={styles.name}>{student.name || t("profile.noName")}</Typography>
                    <Typography type="body" color="muted" className={styles.email}>{student.email}</Typography>
                </div>
            </div>
            <dl className={styles.facts}>
                <Fact icon={GraduationCap} label={t("profile.groupSelf")}>
                    {keepHyphens(groups.join(", ")) || <span className={styles.none}>{t("home.cabinet.noGroup")}</span>}
                </Fact>
                {running
                    ? (
                            <Fact icon={Radio} live label={t("home.cabinet.running")}>
                                <Link className={styles.link} href={`${examPath}/${running.id}`}>{running.name}</Link>
                            </Fact>
                        )
                    : (
                            <Fact icon={CalendarDays} label={t("home.cabinet.next")} note={next?.name}>
                                {next
                                    ? [day, next.schedule.start && `${next.schedule.start}–${next.schedule.end}`].filter(Boolean).join(", ")
                                    : <span className={styles.none}>{t(exams.length ? "home.cabinet.noDate" : "home.cabinet.noNext")}</span>}
                            </Fact>
                        )}
                <Fact icon={ClipboardList} label={t("home.cabinet.assigned")}>{exams.length}</Fact>
            </dl>
        </header>
    );
}

function Fact({ icon: Icon, label, note, live = false, children }: {
    icon: LucideIcon;
    label: string;
    note?: string;
    /** Происходит прямо сейчас. */
    live?: boolean;
    children: ReactNode;
}) {
    return (
        <div className={styles.fact} data-live={live || undefined}>
            <dt>
                <Icon aria-hidden />
                {label}
            </dt>
            <dd>{children}</dd>
            {note && <dd className={styles.note}>{note}</dd>}
        </div>
    );
}
