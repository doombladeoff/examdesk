"use client";

import { useCallback, useEffect, useRef } from "react";
import type { LeaveReason } from "@/types/leave-event";

/** Вернулся быстрее этого: не считаем уходом (дребезг фокуса, системные подсказки). */
const CONFIRM_MS = 300;
/** После «Открыть в новой вкладке» следующий уход уже объяснён и не сообщается повторно. */
const SUPPRESS_MS = 3000;
/** Сеть после сна или смены Wi-Fi поднимается не сразу. */
const RETRY_MS = [1000, 3000];

const storageKey = (examId: string) => `examdesk:leave:${examId}`;

/** Незакрытый уход помнит браузер: студент мог закрыть вкладку и открыть билет заново. */
function remember(examId: string, id: string | null) {
    try {
        if (id) localStorage.setItem(storageKey(examId), id);
        else localStorage.removeItem(storageKey(examId));
    }
    catch { /* хранилище запрещено */ }
}

function recall(examId: string) {
    try {
        return localStorage.getItem(storageKey(examId));
    }
    catch {
        return null;
    }
}

function request(method: "POST" | "PATCH", body: object) {
    // keepalive: запрос уходит, даже если вкладку скрывают или закрывают
    return fetch("/api/exam/leave", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
    });
}

/** Сообщает об уходе и возвращает его id: по нему потом записывается возвращение. */
async function sendLeave(reason: LeaveReason, examId: string): Promise<string | null> {
    try {
        const res = await request("POST", { reason, examId });
        if (res.status !== 200) return null;
        const { id } = await res.json() as { id: string };
        remember(examId, id);
        return id;
    }
    catch {
        return null;
    }
}

async function sendReturn(id: string, examId: string) {
    for (let attempt = 0; ; attempt++) {
        try {
            const res = await request("PATCH", { id, examId });
            if (res.status < 500) {
                // За время запроса студент мог уйти снова: новую запись не трогаем
                if (recall(examId) === id) remember(examId, null);
                return;
            }
        }
        catch { /* нет сети */ }
        if (attempt >= RETRY_MS.length) return;
        await new Promise(resolve => setTimeout(resolve, RETRY_MS[attempt]));
    }
}

/**
 * Следит, остаётся ли студент в окне, и сообщает преподавателю, когда он его покинул
 * (сменил вкладку, свернул окно, перешёл в другое приложение) и когда вернулся.
 * Длительность считает сервер по своим часам. Включается только при active:
 * у нас это момент, когда студент открыл предпросмотр билета.
 *
 * Один уход даёт одно сообщение: blur и visibilitychange приходят вместе, а пока
 * студент не вернулся, повторов нет.
 */
export function useLeaveGuard(active: boolean, examId: string) {
    const suppressUntil = useRef(0);
    const away = useRef(false);
    /** Уход, у которого ещё не записано возвращение. */
    const current = useRef<Promise<string | null> | null>(null);

    /** Возвращение уходит после ответа на уход: раньше записывать его некуда. */
    const close = useCallback(() => {
        const leave = current.current;
        current.current = null;
        void leave?.then(id => id ? sendReturn(id, examId) : undefined);
    }, [examId]);

    useEffect(() => {
        if (!active) return;

        let pending: ReturnType<typeof setTimeout> | undefined;

        const isAway = () =>
            document.visibilityState === "hidden" || !document.hasFocus();

        // Прошлый уход остался открытым: вкладку перезагрузили или на время пропала связь
        const unfinished = recall(examId);
        if (unfinished) {
            current.current = Promise.resolve(unfinished);
            if (isAway()) away.current = true;
            else close();
        }

        const confirm = () => {
            pending = undefined;
            if (!isAway()) return; // вернулся, пока ждали подтверждения

            away.current = true;
            // Уход уже записан кнопкой «Открыть в новой вкладке»: его и закроет возвращение
            if (current.current && Date.now() < suppressUntil.current) return;
            current.current = sendLeave(document.visibilityState === "hidden" ? "hidden" : "blur", examId);
        };

        const onLeave = () => {
            if (away.current || pending) return;
            pending = setTimeout(confirm, CONFIRM_MS);
        };

        const onBack = () => {
            if (isAway()) return;
            if (pending) {
                clearTimeout(pending);
                pending = undefined;
            }
            if (!away.current) return;
            away.current = false;
            close();
        };

        const onVisibility = () =>
            document.visibilityState === "hidden" ? onLeave() : onBack();

        window.addEventListener("blur", onLeave);
        window.addEventListener("focus", onBack);
        document.addEventListener("visibilitychange", onVisibility);

        return () => {
            if (pending) clearTimeout(pending);
            away.current = false;
            current.current = null;
            window.removeEventListener("blur", onLeave);
            window.removeEventListener("focus", onBack);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [active, examId, close]);

    /** Студент открывает билет в новой вкладке: сообщаем об этом сами и не дублируем уход. */
    const reportExternal = useCallback(() => {
        suppressUntil.current = Date.now() + SUPPRESS_MS;
        const leave = sendLeave("external", examId);
        current.current = leave;
        // Браузер мог не открыть вкладку: тогда студент никуда не уходил
        setTimeout(() => {
            if (!away.current && current.current === leave) close();
        }, SUPPRESS_MS);
    }, [examId, close]);

    return { reportExternal };
}
