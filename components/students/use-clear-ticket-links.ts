"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { MessageKey } from "@/i18n/types";
import type { ClearLinkEvent } from "@/types/ticket-links";

export type RowStatus = {
    state: "queued" | "running" | "done" | "error";
    /** Ключ причины ошибки: переводится при показе, поэтому следует за сменой языка. */
    message?: MessageKey;
};

export type Run = {
    phase: "running" | "finished";
    total: number;
    done: number;
    failed: number;
};

const REASONS = {
    not_found: "students.run.notFound",
    failed: "students.run.failed",
} as const satisfies Record<string, MessageKey>;

const HTTP_ERRORS: Record<number, MessageKey> = {
    401: "students.run.expired",
    403: "students.run.forbidden",
};

/** Читает NDJSON-поток и вызывает onEvent на каждую строку по мере прихода. */
async function readEvents(
    body: ReadableStream<Uint8Array>,
    onEvent: (event: ClearLinkEvent) => void,
) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newline: number;
        while ((newline = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            if (line) onEvent(JSON.parse(line) as ClearLinkEvent);
        }
    }
}

/**
 * Массовое удаление ссылок на билеты. Состояние каждой строки (в очереди,
 * выполняется, готово, ошибка) обновляется по событиям потока с сервера.
 */
export function useClearTicketLinks() {
    const router = useRouter();
    const [rows, setRows] = useState<Record<string, RowStatus>>({});
    const [run, setRun] = useState<Run | null>(null);

    const reset = useCallback(() => {
        setRows({});
        setRun(null);
    }, []);

    /** Возвращает id студентов, у которых ссылка удалена. */
    const start = useCallback(
        async (ids: string[]): Promise<string[]> => {
            const known = new Set(ids);
            const settled = new Map<string, boolean>(); // id → успех
            let failed = 0;

            setRows(Object.fromEntries(ids.map(id => [id, { state: "queued" }])));
            setRun({ phase: "running", total: ids.length, done: 0, failed: 0 });

            const settle = (id: string, status: RowStatus) => {
                if (!known.has(id) || settled.has(id)) return;
                const ok = status.state === "done";
                settled.set(id, ok);
                if (!ok) failed++;
                setRows(prev => ({ ...prev, [id]: status }));
                setRun({
                    phase: "running",
                    total: ids.length,
                    done: settled.size - failed,
                    failed,
                });
            };

            const failRemaining = (message: MessageKey) => {
                for (const id of ids) settle(id, { state: "error", message });
            };

            try {
                const res = await fetch("/api/students/ticket-links", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ids }),
                });

                if (!res.ok || !res.body) {
                    failRemaining(HTTP_ERRORS[res.status] ?? "students.run.serverError");
                }
                else {
                    await readEvents(res.body, (event) => {
                        if (!known.has(event.id)) return;
                        if (event.state === "running") {
                            setRows(prev => ({ ...prev, [event.id]: { state: "running" } }));
                        }
                        else if (event.state === "done") {
                            settle(event.id, { state: "done" });
                        }
                        else {
                            settle(event.id, {
                                state: "error",
                                message: REASONS[event.reason],
                            });
                        }
                    });
                }
            }
            catch {
                failRemaining("students.run.offline");
            }

            // Поток закончился, а по кому-то ответа нет (обрыв, таймаут функции)
            failRemaining("students.run.noResponse");

            setRun(r => r && { ...r, phase: "finished" });
            router.refresh(); // список подтянет новое состояние «есть ли ссылка»

            return ids.filter(id => settled.get(id));
        },
        [router],
    );

    return { rows, run, start, reset };
}
