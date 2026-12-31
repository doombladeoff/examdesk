"use client";

import { useEffect } from "react";
import { setUnsaved } from "@/utils/saving/unsaved";

/** active: в поле есть введённое, но ещё не отправленное. Закрытие вкладки его потеряло бы. */
export function useUnsaved(active: boolean) {
    useEffect(() => {
        if (!active) return;
        const key = {};
        setUnsaved(key, true);
        return () => setUnsaved(key, false);
    }, [active]);
}
