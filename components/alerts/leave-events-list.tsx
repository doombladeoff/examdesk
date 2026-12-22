"use client";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Activity, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Clock3, PanelsTopLeft, Trash2, UserRound } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import type { LeaveEvent } from "@/types/leave-event";
import { formatDateTimeLocal, formatRelative } from "@/utils/date";
import { useLeaveFeed } from "./leave-store";
import styles from "./leave-events-list.module.css";

const PAGE_SIZE = 10;

/** Время для подписей «5 минут назад»: обновляется само, не только при новом событии. */
function useNow(intervalMs: number) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(id);
    }, [intervalMs]);
    return now;
}

/** Журнал переключений окон на главной странице администратора: новые сверху. */
export function LeaveEventsList() {
    const { t } = useI18n();
    const { status, events } = useLeaveFeed();
    const now = useNow(30_000);
    const [open, setOpen] = useState(true);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [page, setPage] = useState(1);
    const pages = Math.max(1, Math.ceil(events.length / PAGE_SIZE));
    const currentPage = Math.min(page, pages);
    const visibleEvents = events.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const panelId = useId();
    const titleId = useId();

    return (
        <section className={styles.panel} aria-labelledby={titleId}>
            <div className={styles.toolbar}>
                <div className={styles.head}>
                    <span className={styles.sectionIcon} aria-hidden><PanelsTopLeft size={22} /></span>
                    <div className={styles.headText}>
                        <div className={styles.titleLine}>
                            <Typography type="h4" as="h2" id={titleId} className={styles.title}>{t("shell.alerts.listTitle")}</Typography>
                            <span className={styles.count}>{events.length}</span>
                        </div>
                        <span className={styles.hint}>{t("shell.alerts.listHint")}</span>
                    </div>
                    <Button
                        variant="default"
                        type="button"
                        className={styles.toggleLabel}
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpen(!open)}
                    >
                        {t(open ? "shell.alerts.collapse" : "shell.alerts.expand")}
                        <ChevronDown className={styles.chevron} aria-hidden />
                    </Button>
                </div>
                {events.length > 0 && (
                    <Button type="button" variant="danger" onClick={() => setConfirmOpen(true)}>
                        <Trash2 size={16} aria-hidden />
                        {t("shell.alerts.clearLog")}
                    </Button>
                )}
            </div>

            <div id={panelId} hidden={!open}>
                {events.length === 0
                    ? (
                            <div className={styles.state} role="status">
                                <Typography type="body-sm" color="muted">
                                    {status === "error"
                                        ? t("shell.alerts.listError")
                                        : status === "ready"
                                            ? t("shell.alerts.listEmpty")
                                            : t("shell.alerts.listLoading")}
                                </Typography>
                            </div>
                        )
                    : null}
                <div className={styles.tableScroll}>
                    <table className={styles.table} aria-labelledby={titleId}>
                        <thead>
                            <tr>
                                <th scope="col">
                                    <span className={styles.columnTitle}>
                                        <UserRound aria-hidden />
                                        {t("shell.alerts.student")}
                                    </span>
                                </th>
                                <th scope="col">
                                    <span className={styles.columnTitle}>
                                        <ClipboardList aria-hidden />
                                        {t("shell.alerts.exam")}
                                    </span>
                                </th>
                                <th scope="col">
                                    <span className={styles.columnTitle}>
                                        <Activity aria-hidden />
                                        {t("shell.alerts.reason")}
                                    </span>
                                </th>
                                <th scope="col">
                                    <span className={styles.columnTitle}>
                                        <Clock3 aria-hidden />
                                        {t("shell.alerts.time")}
                                    </span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleEvents.map(event => <Row key={event.id} event={event} now={now} />)}
                            {Array.from({ length: PAGE_SIZE - visibleEvents.length }, (_, index) => (
                                <tr key={`empty-${index}`} className={styles.placeholder} aria-hidden="true">
                                    <td>
                                        <span />
                                        <span />
                                    </td>
                                    <td><span /></td>
                                    <td><span /></td>
                                    <td>
                                        <span />
                                        <span />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {pages > 1 && (
                    <nav className={styles.pagination} aria-label={t("shell.alerts.pagination")}>
                        <Button
                            type="button"
                            variant="default"
                            disabled={currentPage === 1}
                            onClick={() => setPage(currentPage - 1)}
                            aria-label={t("shell.alerts.previous")}
                        >
                            <ChevronLeft size={16} aria-hidden />
                        </Button>
                        <span aria-live="polite">
                            {currentPage}
                            {" "}
                            /
                            {pages}
                        </span>
                        <Button
                            type="button"
                            variant="default"
                            disabled={currentPage === pages}
                            onClick={() => setPage(currentPage + 1)}
                            aria-label={t("shell.alerts.next")}
                        >
                            <ChevronRight size={16} aria-hidden />
                        </Button>
                    </nav>
                )}
            </div>
            <Dialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title={t("shell.alerts.clearTitle")}
                tone="danger"
                description={t("shell.alerts.clearDescription")}
            >
                <DialogActions>
                    <Button type="button" variant="tertiary" data-autofocus onClick={() => setConfirmOpen(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button type="button" variant="danger" onClick={() => setConfirmOpen(false)}>
                        <Trash2 size={16} aria-hidden />
                        {t("shell.alerts.clearLog")}
                    </Button>
                </DialogActions>
            </Dialog>
        </section>
    );
}

function Row({ event, now }: { event: LeaveEvent; now: number }) {
    const { t, locale } = useI18n();
    const name = event.name || t("shell.alerts.unnamed");

    return (
        <tr className={styles.row}>
            <td className={styles.who}>
                {event.examId
                    ? <span className={styles.name}>{name}</span>
                    : (
                            <Link
                                href={`/admin/students/${encodeURIComponent(event.studentId)}`}
                                prefetch={false}
                                className={styles.name}
                                title={t("shell.alerts.openStudent")}
                            >
                                {name}
                            </Link>
                        )}
                <span className={styles.sub}>{event.email || "—"}</span>
            </td>
            <td className={styles.exam}>{event.examName || "—"}</td>
            <td className={styles.reason}>{t(`shell.alerts.reasons.${event.reason}`)}</td>
            <td className={styles.when}>
                <time dateTime={event.at} className={styles.time}>
                    {formatDateTimeLocal(event.at, locale)}
                </time>
                <span className={styles.ago}>
                    {formatRelative(event.at, locale, t("common.justNow"), now)}
                </span>
            </td>
        </tr>
    );
}
