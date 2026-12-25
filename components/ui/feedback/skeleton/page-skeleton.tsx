"use client";

import { useI18n } from "@/i18n/client";
import { Skeleton, sk } from ".";

/** Заготовка страницы на время загрузки: заголовок и карточка со строками. */
export function PageSkeleton({ rows = 3 }: { rows?: number }) {
    const { t } = useI18n();

    return (
        <div className={sk.page} role="status" aria-busy="true">
            <span className="sr-only">{t("common.loading")}</span>
            <Skeleton className={sk.pageTitle} />
            <div className={sk.pageCard}>
                {Array.from({ length: rows }, (_, i) => (
                    <div key={i} className={sk.pageRow}>
                        <Skeleton className={sk.line} style={{ width: `${45 - i * 8}%` }} />
                        <Skeleton className={sk.pill} />
                    </div>
                ))}
            </div>
        </div>
    );
}
