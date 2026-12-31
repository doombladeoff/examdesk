"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { reportTicketOpened } from "@/lib/actions/exam-activity";
import { statusDelay } from "@/utils/exams/status-delay";
import styles from "../home/student-home.module.css";

type ExamStatus = { active: boolean; finished: boolean; name: string; revision?: number };
type Availability = ExamStatus & { canOpen: boolean; examId: string };
const Context = createContext<Availability>({ active: false, finished: false, name: "", canOpen: false, examId: "" });

export function examStatusUrl(examId: string) {
    return `/api/exam/status?examId=${encodeURIComponent(examId)}`;
}

export function ExamAvailability({ initial, assignedName, examId, children }: { initial: ExamStatus; assignedName?: string | null; examId: string; children: ReactNode }) {
    const [status, setStatus] = useState(initial);
    const lastName = useRef(initial.name);
    const lastActive = useRef(initial.active);
    const lastRevision = useRef(initial.revision);
    const wasActive = useRef(initial.active);
    const router = useRouter();
    useEffect(() => {
        let live = true;
        let inFlight = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const controller = new AbortController();
        const refresh = async () => {
            if (document.visibilityState === "hidden" || inFlight) return;
            inFlight = true;
            clearTimeout(timer);
            let failed = false;
            try {
                const res = await fetch(examStatusUrl(examId), { cache: "no-store", signal: controller.signal });
                if (!res.ok) throw new Error();
                const next = await res.json() as ExamStatus;
                if (live && (next.name !== lastName.current || next.active !== lastActive.current || next.revision !== lastRevision.current)) {
                    lastName.current = next.name;
                    lastActive.current = next.active;
                    lastRevision.current = next.revision;
                    // Keep the mounted preview when the exam stops.
                    if (next.active) wasActive.current = true;
                    if (next.active || !wasActive.current) router.refresh();
                }
                if (live) setStatus(next);
            }
            catch {
                failed = true;
                if (live) setStatus(prev => ({ ...prev, active: false }));
            }
            finally {
                inFlight = false;
                // Скрытая вкладка не опрашивает сервер: спросит сразу, когда её откроют
                if (live) timer = setTimeout(refresh, statusDelay({ active: lastActive.current, wasActive: wasActive.current, failed }));
            }
        };
        const onVisibility = () => {
            if (document.visibilityState === "visible") void refresh();
        };
        void refresh();
        window.addEventListener("focus", refresh);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            live = false;
            controller.abort();
            clearTimeout(timer);
            window.removeEventListener("focus", refresh);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [router, examId]);
    const available = { ...status, examId, canOpen: status.active && !!assignedName && assignedName === status.name };
    return <Context value={available}>{children}</Context>;
}

export function useExamAvailability() {
    return useContext(Context);
}

export function StudentExamStatus({ assignedName }: { assignedName?: string | null }) {
    const { active, finished, name } = useExamAvailability();
    const { t } = useI18n();
    return (
        <div className={styles.exam} role="status">
            <Typography type="h1" className={styles.examName}>{name || assignedName || t("home.examTitle")}</Typography>
            <StatusPill tone={active ? "ok" : "neutral"}>
                {t(active ? "home.examActive" : finished ? "home.examFinished" : "home.examInactive")}
            </StatusPill>
        </div>
    );
}

export function ExternalTicketLink({ href }: { href: string }) {
    const { canOpen, examId } = useExamAvailability();
    const { t } = useI18n();
    return (
        <a
            className="btn btn-primary btn-lg"
            href={canOpen ? href : undefined}
            aria-disabled={!canOpen}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => canOpen && void reportTicketOpened(examId).catch(() => {})}
        >
            {t("profile.ticket.open")}
        </a>
    );
}
