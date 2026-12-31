"use client";

import { useEffect, useState } from "react";
import { createSaveQueue, type SaveState } from "@/utils/saving/save-queue";
import { setUnsaved } from "@/utils/saving/unsaved";

/**
 * Откладывает сохранение до паузы и повторяет его, если не вышло. Пока есть несохранённое, вкладка
 * не закроется без вопроса. save и merge берутся из первого вывода: у другой таблицы свой хук.
 */
export function useDelayedSave<T>(save: (value: T) => Promise<void>, merge: (older: T, newer: T) => T) {
    const [state, setState] = useState<SaveState>("idle");
    const [queue] = useState(() => {
        const key = {};
        return createSaveQueue({ save, merge, onState: setState, onUnsaved: unsaved => setUnsaved(key, unsaved) });
    });

    useEffect(() => {
        queue.setOpen(true);
        const send = () => void queue.flush();
        // Телефон может закрыть скрытую вкладку без предупреждения
        const onVisibility = () => document.visibilityState === "hidden" && send();
        window.addEventListener("online", send);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            window.removeEventListener("online", send);
            document.removeEventListener("visibilitychange", onVisibility);
            queue.setOpen(false);
        };
    }, [queue]);

    return { state, add: queue.add, flush: queue.flush };
}
