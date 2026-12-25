"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { useEffect, useId, useState, useTransition } from "react";
import { Activity, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Clock3, CloudOff, Hourglass, Trash2, UserRound } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import type { LeaveEvent } from "@/types/leave-event";
import { LocalTime } from "@/components/ui/data/local-time";
import { clearLeaveEvents } from "@/lib/actions/leave-events";
import { formatDuration, formatRelative } from "@/utils/date/date";
import { dropLeaveEvents, useLeaveFeed } from "./leave-store";
import styles from "./leave-events-list.module.css";

const PAGE_SIZE = 10;
/** С такой длительности уход выделяется в списке. */
const LONG_ABSENCE_MS = 30_000;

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
    const [clearing, startClearing] = useTransition();
    const [clearFailed, setClearFailed] = useState(false);
    const [page, setPage] = useState(1);
    const pages = Math.max(1, Math.ceil(events.length / PAGE_SIZE));
    const currentPage = Math.min(page, pages);
    const visibleEvents = events.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const loading = events.length === 0 && status !== "ready" && status !== "error";
    /** Полосы-заглушки читаются как загрузка, поэтому без событий вместо них сообщение. */
    const empty = events.length === 0 && !loading;
    const panelId = useId();
    const titleId = useId();

    const clear = () => startClearing(async () => {
        setClearFailed(false);
        try {
            dropLeaveEvents(await clearLeaveEvents());
            setPage(1);
            setConfirmOpen(false);
        }
        catch { setClearFailed(true); }
    });

    return (
        <section className={styles.panel} aria-labelledby={titleId}>
            <div className={styles.toolbar}>
                <div className={styles.headText}>
                    <div className={styles.titleLine}>
                        <Typography type="h4" as="h2" id={titleId}>{t("shell.alerts.listTitle")}</Typography>
                        <span className={styles.count}>{events.length}</span>
                    </div>
                    <span className={styles.hint}>{t("shell.alerts.listHint")}</span>
                </div>
                <div className={styles.tools}>
                    {events.length > 0 && (
                        <Button
                            variant="danger-soft"
                            onClick={() => {
                                setClearFailed(false);
                                setConfirmOpen(true);
                            }}
                        >
                            <Trash2 size={16} aria-hidden />
                            {t("shell.alerts.clearLog")}
                        </Button>
                    )}
                    <Button
                        variant="default"
                        className={styles.toggle}
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpen(!open)}
                    >
                        {t(open ? "shell.alerts.collapse" : "shell.alerts.expand")}
                        <ChevronDown className={styles.chevron} aria-hidden />
                    </Button>
                </div>
            </div>

            <div id={panelId} hidden={!open}>
                {loading && <span className="sr-only" role="status">{t("shell.alerts.listLoading")}</span>}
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
                                        <Hourglass aria-hidden />
                                        {t("shell.alerts.absence")}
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
                            {empty && (
                                <tr>
                                    <td colSpan={5} className={styles.emptyCell}>
                                        <div className={styles.emptyContent}>
                                            <EmptyState
                                                icon={status === "error" ? CloudOff : Activity}
                                                title={t(status === "error" ? "shell.alerts.listError" : "shell.alerts.listEmpty")}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            )}
                            {!empty && Array.from({ length: PAGE_SIZE - visibleEvents.length }, (_, index) => (
                                <tr key={`empty-${index}`} className={styles.placeholder} aria-hidden="true">
                                    <td>
                                        <span />
                                        <span />
                                    </td>
                                    <td><span /></td>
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
                pending={clearing}
                description={t("shell.alerts.clearDescription")}
            >
                <FormError>{clearFailed && t("shell.alerts.clearError")}</FormError>
                <DialogActions>
                    <Button type="button" variant="tertiary" data-autofocus disabled={clearing} onClick={() => setConfirmOpen(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button type="button" variant="danger" isPending={clearing} onClick={clear}>
                        {!clearing && <Trash2 size={16} aria-hidden />}
                        {t("shell.alerts.clearLog")}
                    </Button>
                </DialogActions>
            </Dialog>
        </section>
    );
}

/** Секундная потеря фокуса не должна выглядеть так же, как несколько минут в другой вкладке. */
function Absence({ event }: { event: LeaveEvent }) {
    const { t, locale } = useI18n();
    if (event.returnedAt === undefined) return <td className={styles.absence}>—</td>;
    if (event.returnedAt === null) return <td className={styles.absence} data-long>{t("shell.alerts.notReturned")}</td>;

    const ms = Date.parse(event.returnedAt) - Date.parse(event.at);
    return <td className={styles.absence} data-long={ms >= LONG_ABSENCE_MS || undefined}>{formatDuration(ms, locale)}</td>;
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
            <Absence event={event} />
            <td className={styles.when}>
                <LocalTime iso={event.at} seconds className={styles.time} />
                <span className={styles.ago}>
                    {formatRelative(event.at, locale, t("common.justNow"), now)}
                </span>
            </td>
        </tr>
    );
}
