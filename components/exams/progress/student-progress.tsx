"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/actions/button";
import { LocalTime } from "@/components/ui/data/local-time";
import { SearchInput } from "@/components/ui/forms/search-input";
import { useI18n } from "@/i18n/client";
import type { ExamActivity } from "@/types/exam-activity";
import { matchesTokens, tokenize } from "@/utils/text/search";
import styles from "./student-progress.module.css";

export type ProgressStudent = { name: string; email: string; group: string; ticketNumber: number | null };
type Stage = "absent" | "entered" | "opened";
const FILTERS = ["all", "absent", "entered", "opened"] as const;
type Filter = typeof FILTERS[number];

type Props = {
    students: ProgressStudent[];
    /** Отметки по почте студента. */
    byEmail: ReadonlyMap<string, ExamActivity>;
    /** Экзамен завершён: показать и вход, и открытие билета, а не только последнее. */
    finished?: boolean;
};

/** Студенты экзамена: кто вошёл и кто открыл билет, с фильтром и поиском. */
export function StudentProgress({ students, byEmail, finished = false }: Props) {
    const { t } = useI18n();
    const [filter, setFilter] = useState<Filter>("all");
    const [query, setQuery] = useState("");

    const rows = useMemo(() => {
        return students.map((student) => {
            const seen = byEmail.get(student.email);
            const stage: Stage = seen?.openedAt ? "opened" : seen?.enteredAt ? "entered" : "absent";
            return { student, stage, at: seen?.openedAt ?? seen?.enteredAt ?? null, enteredAt: seen?.enteredAt ?? null };
        });
    }, [students, byEmail]);

    // «Увійшли» считает всех вошедших, в том числе открывших билет
    const matches = (stage: Stage, by: Filter) => by === "all" || by === stage || (by === "entered" && stage === "opened");
    const tokens = tokenize(query);
    const visible = rows.flatMap((row, index) =>
        matches(row.stage, filter) && matchesTokens(`${row.student.name} ${row.student.email} ${row.student.group}`, tokens) ? [{ ...row, index }] : []);

    return (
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
                {visible.map(({ student, stage, at, enteredAt, index }) => (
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
                            <span>
                                {student.email ? t(finished && stage === "absent" ? "home.report.absent" : `home.live.stage.${stage}`) : t("home.live.noEmail")}
                                {" "}
                                {at && <LocalTime iso={at} timeOnly />}
                                {finished && stage === "opened" && enteredAt && (
                                    <span className={styles.earlier}>
                                        {t("home.live.stage.entered")}
                                        {" "}
                                        <LocalTime iso={enteredAt} timeOnly />
                                    </span>
                                )}
                            </span>
                        </span>
                    </li>
                ))}
            </ol>
            {visible.length === 0 && <p className={styles.empty}>{t("home.live.nobody")}</p>}
        </section>
    );
}
