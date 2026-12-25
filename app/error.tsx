"use client";

import { RefreshCw, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { useI18n } from "@/i18n/client";

/** Ошибка сервера на любой странице: чаще всего недоступна база. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
    const { t } = useI18n();

    return (
        <section className="card">
            <EmptyState
                icon={ServerCrash}
                title={t("shell.error.title")}
                action={(
                    <Button variant="primary" onClick={() => retry()}>
                        <RefreshCw size={16} aria-hidden />
                        {t("shell.error.retry")}
                    </Button>
                )}
            >
                {t("shell.error.text")}
            </EmptyState>
        </section>
    );
}
