"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/client";
import { formatDuration } from "@/utils/date/date";

const MINUTE_MS = 60_000;

function subscribe(update: () => void) {
    const id = setInterval(update, 10_000);
    return () => clearInterval(id);
}

/**
 * Сколько минут прошло с момента since, обновляется само. Часы берутся у браузера,
 * поэтому до гидратации стоит невидимая заготовка (как в LocalTime).
 */
export function ElapsedTime({ since }: { since: string }) {
    const { locale } = useI18n();
    const minutes = useSyncExternalStore(
        subscribe,
        () => Math.max(1, Math.floor((Date.now() - Date.parse(since)) / MINUTE_MS)),
        () => null,
    );

    return (
        <span style={minutes === null ? { visibility: "hidden" } : undefined}>
            {formatDuration((minutes ?? 1) * MINUTE_MS, locale)}
        </span>
    );
}
