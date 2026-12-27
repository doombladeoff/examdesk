"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import styles from "./live-exam.module.css";

const POLL_MS = 10_000;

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
    const router = useRouter();
    const [updates, setUpdates] = useState<ExamActivity[]>([]);
    const [offline, setOffline] = useState(false);
    const [filter, setFilter] = useState<Filter>("all");
    const [query, setQuery] = useState("");
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();
    const { id, active, revision, startedAt, finishedAt } = exam;

    useEffect(() => {
        if (!active) return;
        let live = true;
        let inFlight = false;
        let since = cursor;

        const poll = async () => {
            if (inFlight || document.visibilityState === "hidden") return;
            inFlight = true;
            try {
                const res = await fetch(`/api/exam/activity?${new URLSearchParams({ examId: id, since })}`, { cache: "no-store" });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const next = await res.json() as { active: boolean; revision: number; activity: ExamActivity[]; cursor: string };
                if (!live) return;
                since = next.cursor;
                setOffline(false);
                if (next.activity.length) {
                    setUpdates(known => [...new Map([...known, ...next.activity].map(item => [item.email, item])).values()]);
                }
                // Экзамен завершили или изменили список: остальное загрузит сервер
                if (!next.active || next.revision !== revision) router.refresh();
            }
            catch {
                if (live) setOffline(true);
            }
            finally {
                inFlight = false;
            }
        };
        const timer = setInterval(poll, POLL_MS);
        document.addEventListener("visibilitychange", poll);
        return () => {
            live = false;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", poll);
        };
    }, [active, cursor, id, revision, router]);

    const rows = useMemo(() => {
        const byEmail = new Map([...activity, ...updates].map(item => [item.email, item]));
        return students.map((student) => {
            const seen = byEmail.get(student.email);
            const stage: Stage = seen?.openedAt ? "opened" : seen?.enteredAt ? "entered" : "absent";
            return { student, stage, at: seen?.openedAt ?? seen?.enteredAt ?? null };
        });
    }, [students, activity, updates]);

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
