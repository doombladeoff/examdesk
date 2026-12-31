"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { ClipboardList } from "lucide-react";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { Pagination } from "@/components/ui/data/pagination";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import type { ExamRun } from "@/types/exam-run";
import { formatDuration } from "@/utils/date/date";
import styles from "./teacher-profile.module.css";

const PAGE_SIZE = 8;

/** Экзамены, которые провёл преподаватель, новые сверху. */
export function TeacherRuns({ runs }: { runs: ExamRun[] }) {
    const { t, plural, locale } = useI18n();
    const [selected, setPage] = useState(1);
    const pages = Math.max(1, Math.ceil(runs.length / PAGE_SIZE));
    const page = Math.min(selected, pages);

    return (
        <Section id="teacher-runs" title={t("teachers.runs")}>
            {/* Неполная последняя страница занимает столько же места, сколько полная */}
            <div className={profile.card} style={{ "--rows": pages > 1 ? PAGE_SIZE : 0 } as CSSProperties}>
                {runs.length
                    ? (
                            <ul className={styles.runs}>
                                {runs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ id, name, students, startedAt, finishedAt }) => (
                                    <li key={id} className={styles.run}>
                                        <div className={styles.text}>
                                            <Link href={`/exam/runs/${id}?from=teacher`} className={styles.link}><span className={styles.name} title={name}>{name}</span></Link>
                                            {students !== null && <span className={styles.meta}>{plural("home.studentsPlural", students)}</span>}
                                        </div>
                                        <span className={styles.meta}>
                                            {startedAt ? formatDuration(Date.parse(finishedAt) - Date.parse(startedAt), locale) : "—"}
                                        </span>
                                        <LocalTime iso={startedAt ?? finishedAt} className={styles.time} />
                                    </li>
                                ))}
                            </ul>
                        )
                    : (
                            <EmptyState icon={ClipboardList} title={t("teachers.noRuns")}>
                                {t("teachers.noRunsText")}
                            </EmptyState>
                        )}
            </div>
            <Pagination page={page} pages={pages} label={t("teachers.runs")} onChange={setPage} />
        </Section>
    );
}
