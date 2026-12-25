"use client";

import { Button } from "@/components/ui/actions/button";
import { Search, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import styles from "./search-input.module.css";

type Props = {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    /** Подпись для скринридера: видимой подписи у поля нет. */
    label: string;
    className?: string;
};

/** Поле поиска с лупой слева и кнопкой «Очистить» справа. */
export function SearchInput({
    value,
    onChange,
    placeholder,
    label,
    className,
}: Props) {
    const { t } = useI18n();

    return (
        <div className={cn(styles.root, className)}>
            <Search className={styles.icon} aria-hidden />
            <input
                className={cn("input", styles.input)}
                type="search"
                placeholder={placeholder}
                aria-label={label}
                value={value}
                onChange={e => onChange(e.target.value)}
            />
            {value && (
                <Button
                    variant="ghost"
                    unstyled
                    type="button"
                    className={styles.clear}
                    onClick={() => onChange("")}
                    aria-label={t("common.clearSearch")}
                >
                    <X aria-hidden />
                </Button>
            )}
        </div>
    );
}
