"use client";

import { Button } from "@/components/ui/button";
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
import { useI18n } from "@/i18n/client";
import { useLeaveGuard } from "./use-leave-guard";
import styles from "./student-profile.module.css";
import { useExamAvailability } from "./exam-availability";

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
export function OpenTicketButton({ disabled = false }: { disabled?: boolean }) {
    const { t } = useI18n();
    const { open } = useTicketSession();
    const { canOpen, name, examId } = useExamAvailability();

    return (
        <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={disabled || !canOpen}
            onClick={async () => {
                try {
                    const res = await fetch(examId ? `/api/exam/status?examId=${encodeURIComponent(examId)}` : "/api/exam/status", { cache: "no-store" });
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
export function StudentPreview({
    fileId,
    pageNumber,
}: {
    fileId: string;
    pageNumber: number;
}) {
    const { t } = useI18n();
    const { opened, nonce } = useTicketSession();
    const { canOpen, examId } = useExamAvailability();
    const { leaves, reportExternal } = useLeaveGuard(opened && canOpen, examId);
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
            className={styles.panel}
            aria-labelledby="ticket-preview"
        >
            <div className={styles.previewHead}>
                <Typography type="body-xs" as="h2" id="ticket-preview" className="eyebrow">
                    {t("profile.preview.title")}
                </Typography>
            </div>

            <Typography type="body" className={styles.notice}>{t("profile.exam.notice")}</Typography>
            {leaves > 0 && (
                <Typography type="body" className={styles.warning} role="status">
                    {t("profile.exam.warning", { n: leaves })}
                </Typography>
            )}

            <TicketPreview fileId={fileId} examId={examId} pageNumber={pageNumber} immediate allowOpenExternal={canOpen} onOpenExternal={canOpen ? reportExternal : undefined} />
        </section>
    );
}
