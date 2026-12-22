"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LeaveReason } from "@/types/leave-event";

/** Вернулся быстрее этого: не считаем уходом (дребезг фокуса, системные подсказки). */
const CONFIRM_MS = 300;
/** Не чаще одного сообщения в секунду с одного клиента. */
const MIN_GAP_MS = 1000;
/** После «Открыть в новой вкладке» следующий уход уже объяснён и не сообщается повторно. */
const SUPPRESS_MS = 3000;

function send(reason: LeaveReason, examId?: string) {
    // keepalive: запрос уходит, даже если вкладку скрывают или закрывают
    void fetch("/api/exam/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, examId }),
        keepalive: true,
    }).catch(() => {});
}

/**
 * Следит, остаётся ли студент в окне, и сообщает преподавателю, когда он его покинул
 * (сменил вкладку, свернул окно, перешёл в другое приложение). Включается только при
 * active: у нас это момент, когда студент открыл предпросмотр билета.
 *
 * Один уход даёт одно сообщение: blur и visibilitychange приходят вместе, а пока
 * студент не вернулся, повторов нет.
 */
export function useLeaveGuard(active: boolean, examId?: string) {
    const [leaves, setLeaves] = useState(0);
    const suppressUntil = useRef(0);

    useEffect(() => {
        if (!active) return;

        let away = false;
        let pending: ReturnType<typeof setTimeout> | undefined;
        let lastSent = 0;

        const isAway = () =>
            document.visibilityState === "hidden" || !document.hasFocus();

        const confirm = () => {
            pending = undefined;
            if (!isAway()) return; // вернулся, пока ждали подтверждения

            away = true;
            if (Date.now() < suppressUntil.current) return;

            const now = Date.now();
            if (now - lastSent < MIN_GAP_MS) return;
            lastSent = now;

            setLeaves(n => n + 1);
            send(document.visibilityState === "hidden" ? "hidden" : "blur", examId);
        };

        const onLeave = () => {
            if (away || pending) return;
            pending = setTimeout(confirm, CONFIRM_MS);
        };

        const onBack = () => {
            if (isAway()) return;
            if (pending) {
                clearTimeout(pending);
                pending = undefined;
            }
            away = false;
        };

        const onVisibility = () =>
            document.visibilityState === "hidden" ? onLeave() : onBack();

        window.addEventListener("blur", onLeave);
        window.addEventListener("focus", onBack);
        document.addEventListener("visibilitychange", onVisibility);

        return () => {
            if (pending) clearTimeout(pending);
            window.removeEventListener("blur", onLeave);
            window.removeEventListener("focus", onBack);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [active, examId]);

    /** Студент открывает билет в новой вкладке: сообщаем об этом сами и не дублируем уход. */
    const reportExternal = useCallback(() => {
        suppressUntil.current = Date.now() + SUPPRESS_MS;
        send("external", examId);
    }, [examId]);

    return { leaves, reportExternal };
}
