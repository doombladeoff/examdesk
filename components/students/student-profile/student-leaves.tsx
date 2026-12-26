"use client";

import { useState, type CSSProperties } from "react";
import { AppWindow } from "lucide-react";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { Pagination } from "@/components/ui/data/pagination";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import type { LeaveEvent } from "@/types/leave-event";
import { formatDuration } from "@/utils/date/date";
import styles from "./student-profile.module.css";

const PAGE_SIZE = 6;
/** С такой длительности уход выделяется, как и в журнале трекинга. */
const LONG_ABSENCE_MS = 30_000;

/** Когда и почему студент покидал окно экзамена, новые сверху. */
export function StudentLeaves({ events }: { events: LeaveEvent[] }) {
    const { t } = useI18n();
    const [selected, setPage] = useState(1);
    const pages = Math.max(1, Math.ceil(events.length / PAGE_SIZE));
    const page = Math.min(selected, pages);
    const visible = events.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <Section id="student-leaves" title={t("shell.alerts.listTitle")}>
            {/* Неполная последняя страница занимает столько же места, сколько полная */}
            <div className={profile.card} style={{ "--rows": pages > 1 ? PAGE_SIZE : 0 } as CSSProperties}>
                {events.length
                    ? (
                            <ul className={styles.leaves}>
                                {visible.map(event => (
                                    <li key={event.id} className={styles.leave}>
                                        <div className={styles.leaveText}>
                                            <span className={styles.leaveReason}>{t(`shell.alerts.reasons.${event.reason}`)}</span>
                                            <span className={styles.leaveExam}>{event.examName || "—"}</span>
                                        </div>
                                        <Absence event={event} />
                                        <LocalTime iso={event.at} className={styles.leaveTime} />
                                    </li>
                                ))}
                            </ul>
                        )
                    : (
                            <EmptyState icon={AppWindow} title={t("profile.leaves.emptyTitle")}>
                                {t("profile.leaves.emptyText")}
                            </EmptyState>
                        )}
            </div>
            <Pagination page={page} pages={pages} label={t("shell.alerts.pagination")} onChange={setPage} />
        </Section>
    );
}

function Absence({ event: { at, returnedAt } }: { event: LeaveEvent }) {
    const { t, locale } = useI18n();
    if (returnedAt === undefined) return <span className={styles.leaveAbsence}>—</span>;
    if (returnedAt === null) return <span className={styles.leaveAbsence} data-long>{t("shell.alerts.notReturned")}</span>;
    const ms = Date.parse(returnedAt) - Date.parse(at);
    return <span className={styles.leaveAbsence} data-long={ms >= LONG_ABSENCE_MS || undefined}>{formatDuration(ms, locale)}</span>;
}
