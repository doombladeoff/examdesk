"use client";

import { useEffect } from "react";
import { pdfWorkerUrl } from "./pdf-worker";

type Connection = { saveData?: boolean };

let started = false;

async function preloadViewer() {
    if (started) return;
    started = true;
    try {
        const [, worker] = await Promise.all([
            import("./pdf-viewer"),
            fetch(pdfWorkerUrl(), { priority: "low" }),
        ]);
        // Файл попадает в кеш браузера, только когда прочитан до конца
        await worker.blob();
    }
    catch {
        // Не страшно: просмотрщик загрузится как обычно, когда студент откроет билет
        started = false;
    }
}

/**
 * Заранее загружает код просмотра билета, когда страница уже готова и браузер свободен.
 * Сам билет не запрашивается: сервер отдаёт его только во время экзамена.
 */
export function usePreloadViewer(enabled: boolean) {
    useEffect(() => {
        const connection = (navigator as Navigator & { connection?: Connection }).connection;
        if (!enabled || connection?.saveData) return;

        // В Safari нет requestIdleCallback
        if (!("requestIdleCallback" in window)) {
            const timer = setTimeout(preloadViewer, 1500);
            return () => clearTimeout(timer);
        }
        const id = requestIdleCallback(() => void preloadViewer(), { timeout: 5000 });
        return () => cancelIdleCallback(id);
    }, [enabled]);
}
