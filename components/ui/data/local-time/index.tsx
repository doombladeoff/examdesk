"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/client";
import { formatDateTime } from "@/utils/date/date";

const subscribe = () => () => {};

type Props = {
    iso: string;
    /** Показать секунды (журнал событий). */
    seconds?: boolean;
    /** Только время: дата понятна и так. */
    timeOnly?: boolean;
    className?: string;
};

/**
 * Дата и время в часовом поясе того, кто смотрит. Сервер этот пояс не знает:
 * до гидратации стоит невидимая заготовка той же ширины, поэтому нет ни
 * расхождения разметки, ни показа неверного времени.
 */
export function LocalTime({ iso, seconds = false, timeOnly = false, className }: Props) {
    const { locale } = useI18n();
    const ready = useSyncExternalStore(subscribe, () => true, () => false);

    return (
        <time dateTime={iso} className={className} style={ready ? undefined : { visibility: "hidden" }}>
            {formatDateTime(iso, locale, { seconds, timeOnly, timeZone: ready ? undefined : "UTC" })}
        </time>
    );
}
