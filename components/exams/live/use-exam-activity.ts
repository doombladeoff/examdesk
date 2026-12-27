"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ExamActivity } from "@/types/exam-activity";

const POLL_MS = 10_000;

export type ActivitySource = {
    exam: { id: string; active: boolean; revision: number };
    /** Отметки, загруженные вместе со страницей. */
    activity: ExamActivity[];
    /** Время сервера, до которого отметки уже загружены. */
    cursor: string;
};

/** Отметки студентов по почте. Обновляются, пока экзамен идёт и вкладка видна. */
export function useExamActivity({ exam: { id, active, revision }, activity, cursor }: ActivitySource) {
    const router = useRouter();
    const [updates, setUpdates] = useState<ExamActivity[]>([]);
    const [offline, setOffline] = useState(false);

    useEffect(() => {
        if (!active) return;
        let live = true;
        let inFlight = false;
        let since = cursor;

        const poll = async () => {
            if (inFlight || document.visibilityState === "hidden") return;
            inFlight = true;
            try {
                const res = await fetch(`/api/exam/activity?${new URLSearchParams({ examId: id, since })}`, { cache: "no-store" });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const next = await res.json() as { active: boolean; revision: number; activity: ExamActivity[]; cursor: string };
                if (!live) return;
                since = next.cursor;
                setOffline(false);
                if (next.activity.length) {
                    setUpdates(known => [...new Map([...known, ...next.activity].map(item => [item.email, item])).values()]);
                }
                // Экзамен завершили или изменили список: остальное загрузит сервер
                if (!next.active || next.revision !== revision) router.refresh();
            }
            catch {
                if (live) setOffline(true);
            }
            finally {
                inFlight = false;
            }
        };
        const timer = setInterval(poll, POLL_MS);
        document.addEventListener("visibilitychange", poll);
        return () => {
            live = false;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", poll);
        };
    }, [active, cursor, id, revision, router]);

    const byEmail = useMemo(() => new Map([...activity, ...updates].map(item => [item.email, item])), [activity, updates]);
    return { byEmail, offline };
}
