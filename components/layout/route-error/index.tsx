"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";

const Alert = dynamic(() => import("@/components/ui/feedback/alert").then(mod => mod.Alert));

const MESSAGES: Record<string, { title: MessageKey; text: MessageKey }> = {
    forbidden: {
        title: "shell.routeError.forbiddenTitle",
        text: "shell.routeError.forbiddenText",
    },
};

/**
 * Показывает ошибку из ?error=… прямо на странице и убирает параметр
 * из адреса: после обновления сообщение не появится снова,
 * а в строке остаётся чистый «/».
 */
export function RouteError({ code }: { code?: string }) {
    const { t } = useI18n();
    const message = code ? MESSAGES[code] : undefined;

    useEffect(() => {
        if (!message) return;

        const url = new URL(window.location.href);
        if (!url.searchParams.has("error")) return;

        url.searchParams.delete("error");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }, [message]);

    if (!message) return null;

    return <Alert title={t(message.title)}>{t(message.text)}</Alert>;
}
