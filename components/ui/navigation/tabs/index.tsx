"use client";

import { useRef, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/actions/button";
import styles from "./tabs.module.css";

type Props<T extends string> = {
    /** Название набора вкладок для скринридера. */
    label: string;
    items: { value: T; label: string; count?: number }[];
    value: T;
    onChange: (value: T) => void;
    /** Начало id: вкладка получает `${id}-tab-…`, её содержимое `${id}-panel-…`. */
    id: string;
};

/** Переключатель разделов одной страницы. Стрелки переходят между вкладками. */
export function Tabs<T extends string>({ label, items, value, onChange, id }: Props<T>) {
    const list = useRef<HTMLDivElement>(null);

    const onKeyDown = (event: KeyboardEvent) => {
        const index = items.findIndex(item => item.value === value);
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const position = (next + items.length) % items.length;
        onChange(items[position].value);
        list.current?.querySelectorAll<HTMLElement>("[role=tab]")[position]?.focus();
    };

    return (
        <div ref={list} role="tablist" aria-label={label} className={styles.tabs} onKeyDown={onKeyDown}>
            {items.map(item => (
                <Button
                    key={item.value}
                    unstyled
                    role="tab"
                    id={`${id}-tab-${item.value}`}
                    aria-controls={`${id}-panel-${item.value}`}
                    aria-selected={item.value === value}
                    tabIndex={item.value === value ? 0 : -1}
                    className={styles.tab}
                    onClick={() => onChange(item.value)}
                >
                    {item.label}
                    {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
                </Button>
            ))}
        </div>
    );
}
