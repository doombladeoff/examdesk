"use client";

import { useState, type CSSProperties } from "react";
import { FileText, LogIn, Play, Square } from "lucide-react";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { Pagination } from "@/components/ui/data/pagination";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import type { RunEvent } from "@/utils/exams/run-events";
import styles from "./exam-report.module.css";

const PAGE_SIZE = 10;
const ICONS = { start: Play, enter: LogIn, open: FileText, finish: Square };

/** Лента экзамена: кто и когда вошёл и открыл билет, от запуска до завершения. */
export function RunEvents({ events }: { events: RunEvent[] }) {
    const { t } = useI18n();
    const [page, setPage] = useState(1);
    const pages = Math.ceil(events.length / PAGE_SIZE);
    const first = (page - 1) * PAGE_SIZE;

    return (
        <Section id="report-events" title={t("home.live.title")}>
            {/* Неполная последняя страница занимает столько же места, сколько полная */}
            <div className={`${profile.card} ${styles.eventsCard}`} style={{ "--rows": pages > 1 ? PAGE_SIZE : 0 } as CSSProperties}>
                <ol className={styles.events}>
                    {events.slice(first, first + PAGE_SIZE).map(({ type, at, name }, index) => {
                        const Icon = ICONS[type];
                        return (
                            <li key={first + index} className={styles.event}>
                                <Icon size={16} aria-hidden />
                                <span className={styles.eventText}>
                                    <span className={styles.eventName} title={name ?? undefined}>{t(`home.report.events.${type}`)}</span>
                                    {name && <span className={styles.eventBy} title={name}>{name}</span>}
                                </span>
                                <LocalTime iso={at} seconds timeOnly className={styles.eventTime} />
                            </li>
                        );
                    })}
                </ol>
            </div>
            <Pagination page={page} pages={pages} label={t("home.live.title")} onChange={setPage} />
        </Section>
    );
}
