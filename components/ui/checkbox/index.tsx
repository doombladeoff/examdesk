"use client";

import { useEffect, useRef } from "react";
import styles from "./checkbox.module.css";

type Props = {
    checked: boolean;
    /** Часть вариантов выбрана (чекбокс «выбрать все»). */
    indeterminate?: boolean;
    onChange: (checked: boolean) => void;
    /** Подпись. По умолчанию её слышит только скринридер. */
    label: string;
    /** Показать подпись справа: нажатие на текст тоже переключает. */
    showLabel?: boolean;
    disabled?: boolean;
};

export function Checkbox({
    checked,
    indeterminate = false,
    onChange,
    label,
    showLabel = false,
    disabled,
}: Props) {
    const ref = useRef<HTMLInputElement>(null);

    // indeterminate есть только как свойство DOM, атрибута у него нет
    useEffect(() => {
        if (ref.current) ref.current.indeterminate = indeterminate;
    }, [indeterminate]);

    return (
        <label className={showLabel ? styles.labelled : styles.plate}>
            <input
                ref={ref}
                type="checkbox"
                className={styles.box}
                checked={checked}
                disabled={disabled}
                aria-label={showLabel ? undefined : label}
                onChange={e => onChange(e.target.checked)}
            />
            {showLabel && <span>{label}</span>}
        </label>
    );
}
