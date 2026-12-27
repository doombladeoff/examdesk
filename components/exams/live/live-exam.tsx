"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarDays, Clock3, Square } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { ElapsedTime } from "@/components/ui/data/elapsed-time";
import { LocalTime } from "@/components/ui/data/local-time";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { FormError } from "@/components/ui/forms/form-error";
import { SearchInput } from "@/components/ui/forms/search-input";
import { PageHeader } from "@/components/ui/layout/page-header";
import { useI18n } from "@/i18n/client";
import { setExamStatus } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import type { ExamActivity } from "@/types/exam-activity";
import { formatDuration } from "@/utils/date/date";
import { formatSchedule } from "@/utils/exams/schedule";
import { matchesTokens, tokenize } from "@/utils/text/search";
import { useExamActivity } from "./use-exam-activity";
import styles from "./live-exam.module.css";

export type LiveStudent = { name: string; email: string; group: string; ticketNumber: number | null };
type Stage = "absent" | "entered" | "opened";
const FILTERS = ["all", "absent", "entered", "opened"] as const;
type Filter = typeof FILTERS[number];

type Props = {
    exam: Pick<Exam, "id" | "name" | "active" | "startedAt" | "finishedAt" | "revision" | "schedule">;
    students: LiveStudent[];
    activity: ExamActivity[];
    /** Время сервера, до которого отметки уже загружены. */
    cursor: string;
};

/** Ход экзамена: кто открыл страницу экзамена и билет. Обновляется, пока экзамен идёт. */
export function LiveExam({ exam, students, activity, cursor }: Props) {
    const { t, locale } = useI18n();
    const { byEmail, offline } = useExamActivity({ exam, activity, cursor });
    const [filter, setFilter] = useState<Filter>("all");
    const [query, setQuery] = useState("");
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();
    const { id, active, startedAt, finishedAt } = exam;

    const rows = useMemo(() => {
        return students.map((student) => {
            const seen = byEmail.get(student.email);
            const stage: Stage = seen?.openedAt ? "opened" : seen?.enteredAt ? "entered" : "absent";
            return { student, stage, at: seen?.openedAt ?? seen?.enteredAt ?? null };
        });
    }, [students, byEmail]);

    // «Увійшли» считает всех вошедших, в том числе открывших билет
    const matches = (stage: Stage, by: Filter) => by === "all" || by === stage || (by === "entered" && stage === "opened");
    const tokens = tokenize(query);
    const visible = rows.flatMap((row, index) =>
        matches(row.stage, filter) && matchesTokens(`${row.student.name} ${row.student.email} ${row.student.group}`, tokens) ? [{ ...row, index }] : []);
    const schedule = formatSchedule(exam.schedule, locale);
    const duration = !active && startedAt && finishedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : 0;

    const finish = () => startTransition(async () => {
        setFailed(false);
        try {
            await setExamStatus(id, false);
        }
        catch { setFailed(true); }
    });

    return (
        <>
            <PageHeader
                title={exam.name}
                action={active && (
                    <Button variant="danger" isPending={pending} onClick={finish}>
                        {!pending && <Square size={16} aria-hidden />}
                        {t("home.finishExam")}
                    </Button>
                )}
            />
            <div className={styles.facts}>
                <StatusPill tone={active ? "ok" : "neutral"}>
                    {t(active ? "home.examActive" : finishedAt ? "home.examFinished" : "home.examInactive")}
                </StatusPill>
                {(active ? startedAt : duration > 0) && (
                    <span>
                        <Clock3 aria-hidden />
                        {active ? <ElapsedTime since={startedAt!} /> : formatDuration(duration, locale)}
                    </span>
                )}
                {schedule && (
                    <span>
                        <CalendarDays aria-hidden />
                        {schedule}
                    </span>
                )}
                <span role="status">{offline && t("home.live.offline")}</span>
            </div>
            <FormError>{failed && t("home.examError")}</FormError>

            <section className={styles.panel} aria-label={t("home.live.title")}>
                <div className={styles.toolbar}>
                    <div className={styles.filters} role="group" aria-label={t("home.live.filter")}>
                        {FILTERS.map(value => (
                            <Button
                                key={value}
                                variant="ghost"
                                unstyled
                                className={styles.filter}
                                aria-pressed={filter === value}
                                onClick={() => setFilter(value)}
                            >
                                <span className={styles.count}>{rows.filter(row => matches(row.stage, value)).length}</span>
                                {t(`home.live.${value}`)}
                            </Button>
                        ))}
                    </div>
                    <SearchInput
                        className={styles.search}
                        value={query}
                        onChange={setQuery}
                        placeholder={t("home.live.search")}
                        label={t("home.live.search")}
                    />
                </div>
                <ol className={styles.list}>
                    {visible.map(({ student, stage, at, index }) => (
                        <li key={index} className={styles.row}>
                            <span className={styles.number}>{index + 1}</span>
                            <div className={styles.person}>
                                <span className={styles.name}>{student.name || student.email || t("shell.alerts.unnamed")}</span>
                                <span className={styles.sub}>{[student.group, student.email].filter(Boolean).join(" · ") || "—"}</span>
                            </div>
                            <span className={styles.ticket} data-empty={student.ticketNumber === null || undefined}>
                                {student.ticketNumber === null ? t("home.live.noTicket") : `№ ${student.ticketNumber}`}
                            </span>
                            <span className={styles.stage} data-stage={stage}>
                                <i aria-hidden />
                                {student.email ? t(`home.live.stage.${stage}`) : t("home.live.noEmail")}
                                {at && <LocalTime iso={at} timeOnly />}
                            </span>
                        </li>
                    ))}
                </ol>
                {visible.length === 0 && <p className={styles.empty}>{t("home.live.nobody")}</p>}
            </section>
        </>
    );
}
