"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import styles from "./pagination.module.css";

type Props = {
    page: number;
    pages: number;
    /** Название навигации для скринридера. */
    label: string;
    disabled?: boolean;
    onChange: (page: number) => void;
};

/** Переход между страницами списка. Если страница одна, ничего не показывает. */
export function Pagination({ page, pages, label, disabled = false, onChange }: Props) {
    const { t } = useI18n();
    if (pages <= 1) return null;

    return (
        <nav className={styles.pagination} aria-label={label}>
            <Button disabled={disabled || page === 1} onClick={() => onChange(page - 1)} aria-label={t("common.previousPage")}>
                <ChevronLeft size={16} aria-hidden />
            </Button>
            <span aria-live="polite">{`${page} / ${pages}`}</span>
            <Button disabled={disabled || page === pages} onClick={() => onChange(page + 1)} aria-label={t("common.nextPage")}>
                <ChevronRight size={16} aria-hidden />
            </Button>
        </nav>
    );
}
