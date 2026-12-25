"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MonitorOff, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { LeaveEvent } from "@/types/leave-event";
import { LocalTime } from "@/components/ui/data/local-time";
import { onLeaveArrivals, startLeavePolling } from "./leave-store";
import styles from "./leave-alerts.module.css";

const MAX_TOASTS = 4;
const TOAST_MS = 12_000;

/**
 * Запускает опрос событий и показывает уведомления справа внизу. Монтируется один раз
 * в layout и только для администратора (см. LeaveAlertsGate).
 */
export function LeaveAlerts() {
    const { t } = useI18n();
    const [toasts, setToasts] = useState<LeaveEvent[]>([]);

    useEffect(() => startLeavePolling(), []);

    useEffect(
        () =>
            onLeaveArrivals(events =>
            // Остаются последние MAX_TOASTS; полный список всегда есть на главной
                setToasts(prev => [...prev, ...events].slice(-MAX_TOASTS))),
        [],
    );

    const dismiss = useCallback((id: string) =>
        setToasts(prev => prev.filter(e => e.id !== id)), []);

    return (
        <div
            className={styles.region}
            role="region"
            aria-label={t("shell.alerts.region")}
            aria-live="polite"
        >
            {toasts.map(event => (
                <Toast key={event.id} event={event} onClose={dismiss} />
            ))}
        </div>
    );
}

function Toast({ event, onClose }: { event: LeaveEvent; onClose: (id: string) => void }) {
    const { t } = useI18n();
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const paused = hovered || focused;
    const remaining = useRef(TOAST_MS);

    // Закрывается сам; пока на нём курсор или фокус, таймер стоит
    useEffect(() => {
        if (paused) return;
        const started = performance.now();
        const id = setTimeout(() => onClose(event.id), remaining.current);
        return () => {
            clearTimeout(id);
            remaining.current = Math.max(0, remaining.current - (performance.now() - started));
        };
    }, [paused, onClose, event.id]);

    return (
        <div
            className={styles.toast}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
            }}
        >
            <span className={styles.icon} aria-hidden>
                <MonitorOff />
            </span>

            <div className={styles.content}>
                <Typography type="body" className={styles.title}>{t("shell.alerts.toastTitle")}</Typography>

                {/* Студент из списка экзамена не имеет своей страницы в «Студентах» */}
                {event.examId
                    ? <span className={styles.name}>{event.name || t("shell.alerts.unnamed")}</span>
                    : (
                            <Link
                                href={`/admin/students/${encodeURIComponent(event.studentId)}`}
                                prefetch={false}
                                className={styles.name}
                                onClick={() => onClose(event.id)}
                                title={t("shell.alerts.openStudent")}
                            >
                                {event.name || t("shell.alerts.unnamed")}
                            </Link>
                        )}

                <dl className={styles.meta}>
                    <dt>{t("shell.alerts.email")}</dt>
                    <dd>{event.email || "—"}</dd>
                    <dt>{t("shell.alerts.uid")}</dt>
                    <dd className={styles.mono}>{event.uid}</dd>
                    <dt>{t("shell.alerts.time")}</dt>
                    <dd>
                        <LocalTime iso={event.at} seconds />
                    </dd>
                </dl>

                <Typography type="body" className={styles.reason}>
                    {t(`shell.alerts.reasons.${event.reason}`)}
                </Typography>
            </div>

            <Button
                variant="ghost"
                unstyled
                type="button"
                className={styles.close}
                onClick={() => onClose(event.id)}
                aria-label={t("shell.alerts.closeToast")}
            >
                <X size={16} aria-hidden />
            </Button>
            <span
                className={styles.countdown}
                aria-hidden="true"
                style={{ animationDuration: `${TOAST_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
            />
        </div>
    );
}
