"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { Eye } from "lucide-react";
import TicketPreview from "@/components/tickets/pdf-viewer/ticket-preview";
import { usePreloadViewer } from "@/components/tickets/pdf-viewer/use-preload-viewer";
import { useI18n } from "@/i18n/client";
import { today } from "@/utils/date/calendar";
import { shouldPreloadViewer } from "@/utils/tickets/should-preload-viewer";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";
import { useLeaveGuard } from "./use-leave-guard";
import styles from "./student-profile.module.css";
import { examStatusUrl, useExamAvailability } from "./exam-availability";

type Session = {
    opened: boolean;
    /** Номер открытия: растёт при каждом нажатии, чтобы повторное нажатие снова прокручивало к билету. */
    nonce: number;
    open: () => void;
};

const TicketSessionContext = createContext<Session | null>(null);

function useTicketSession() {
    const ctx = useContext(TicketSessionContext);
    if (!ctx) throw new Error("Нет TicketSessionProvider");
    return ctx;
}

/**
 * Состояние «студент открыл билет», общее для кнопки в панели билета и для предпросмотра.
 * Пока билет не открыт, предпросмотр не показывается и ничего не загружается.
 */
export function TicketSessionProvider({ children }: { children: ReactNode }) {
    const [nonce, setNonce] = useState(0);
    const open = useCallback(() => setNonce(n => n + 1), []);
    const value = useMemo(
        () => ({ opened: nonce > 0, nonce, open }),
        [nonce, open],
    );

    return (
        <TicketSessionContext value={value}>{children}</TicketSessionContext>
    );
}

/** Главная кнопка панели билета: открывает предпросмотр на странице, а не внешнюю ссылку. */
export function OpenTicketButton({ date, disabled = false }: { /** День экзамена: в этот день просмотр загружается заранее. */ date: string | null; disabled?: boolean }) {
    const { t } = useI18n();
    const { open } = useTicketSession();
    const { canOpen, name, examId } = useExamAvailability();
    usePreloadViewer(shouldPreloadViewer({ canOpen, date, today: today() }));

    return (
        <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={disabled || !canOpen}
            onClick={async () => {
                try {
                    const res = await fetch(examStatusUrl(examId), { cache: "no-store" });
                    if (res.ok) {
                        const status = await res.json();
                        if (status.active === true && status.name === name) open();
                    }
                }
                catch { /* Статус недоступен */ }
            }}
        >
            <Eye size={16} aria-hidden />
            {t("profile.ticket.open")}
        </Button>
    );
}

/**
 * Предпросмотр билета для студента. С момента открытия включается контроль окна.
 * Кнопка «Открыть в новой вкладке» здесь же: если PDF не загрузится, билет всё равно доступен.
 */
export function StudentPreview({ version }: { version: string }) {
    const { t } = useI18n();
    const { opened, nonce } = useTicketSession();
    const { canOpen, examId } = useExamAvailability();
    const { reportExternal } = useLeaveGuard(LEAVE_TRACKING_ENABLED && opened && canOpen, examId);
    const ref = useRef<HTMLElement>(null);

    useEffect(() => {
        if (!nonce) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        ref.current?.scrollIntoView({
            behavior: reduce ? "auto" : "smooth",
            block: "start",
        });
    }, [nonce]);

    if (!opened) return null;

    return (
        <section
            ref={ref}
            className={styles.previewSection}
            aria-labelledby="ticket-preview"
        >
            <div className={styles.previewHead}>
                <Typography type="body-xs" as="h2" id="ticket-preview" className="eyebrow">
                    {t("profile.preview.title")}
                </Typography>
            </div>

            {LEAVE_TRACKING_ENABLED && <Typography type="body" className={styles.notice}>{t("profile.exam.notice")}</Typography>}
            <TicketPreview version={version} examId={examId} immediate externalHref={canOpen ? `/student/exam/${encodeURIComponent(examId)}/ticket` : undefined} onOpenExternal={LEAVE_TRACKING_ENABLED && canOpen ? reportExternal : undefined} />
        </section>
    );
}
