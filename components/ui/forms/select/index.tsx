"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { cn } from "@/utils/styles/cn";
import { matchesTokens, tokenize } from "@/utils/text/search";
import styles from "./select.module.css";

type Props = {
    label: string;
    value: string;
    options: readonly { value: string; label: string }[];
    disabled?: boolean;
    /** Строка поиска над вариантами: для длинных списков. */
    search?: { placeholder: string; empty: string };
    onChange: (value: string) => void;
};

/** Поле с выпадающим списком. Меню выглядит как в переключателе языка, а не как системное. */
export function Select({ label, value, options, disabled, search, onChange }: Props) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const tokens = tokenize(query);
    const shown = tokens.length ? options.filter(option => matchesTokens(option.label, tokens)) : options;
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const id = useId();

    useEffect(() => {
        if (!open) return;
        const selected = root.current?.querySelector<HTMLElement>("[aria-selected=\"true\"]");
        // Фокус на поле поиска, а выбранный вариант просто прокручивается в видимую часть
        const input = root.current?.querySelector<HTMLInputElement>("input");
        if (input) {
            input.focus();
            const list = selected?.parentElement;
            if (selected && list) list.scrollTop = selected.offsetTop - list.offsetTop - list.clientHeight / 2;
        }
        else selected?.focus();
        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    const show = () => {
        setQuery("");
        setOpen(true);
    };

    const close = () => {
        setOpen(false);
        trigger.current?.focus();
    };

    const onKeyDown = (event: KeyboardEvent) => {
        const { key } = event;
        if (key === "Escape" && open) {
            event.preventDefault();
            close();
            return;
        }
        if (!open) {
            if (key !== "ArrowDown" && key !== "ArrowUp") return;
            event.preventDefault();
            show();
            return;
        }
        const typing = event.target instanceof HTMLInputElement;
        const items = Array.from(root.current?.querySelectorAll<HTMLElement>("[role=\"option\"]") ?? []);
        const index = items.indexOf(document.activeElement as HTMLElement);
        let next: HTMLElement | undefined;
        if (typing && key === "Enter") {
            // Enter берёт первый найденный вариант, а не отправляет форму
            event.preventDefault();
            if (tokens.length) items[0]?.click();
            return;
        }
        if (typing && key !== "ArrowDown" && key !== "ArrowUp") return;
        // Стрелка вверх с первого варианта возвращает в поиск
        if (key === "ArrowUp" && index === 0) next = root.current?.querySelector<HTMLInputElement>("input") ?? items.at(-1);
        else if (key === "ArrowDown") next = items[(index + 1) % items.length];
        else if (key === "ArrowUp") next = items.at(Math.max(index, 0) - 1);
        else if (key === "Home") next = items[0];
        else if (key === "End") next = items.at(-1);
        else if (key.length === 1 && key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
            // Буква переводит к следующему пункту, который с неё начинается
            next = [...items.slice(index + 1), ...items.slice(0, index + 1)]
                .find(item => item.textContent?.trim().toLowerCase().startsWith(key.toLowerCase()));
        }
        else return;
        event.preventDefault();
        next?.focus();
    };

    return (
        <div className={styles.field}>
            <label className="field" id={`${id}-label`} htmlFor={id}>{label}</label>
            <div
                ref={root}
                className={styles.root}
                onKeyDown={onKeyDown}
                onBlur={(event) => {
                    // Без relatedTarget фокус никуда не ушёл: например, нажали на полосу прокрутки
                    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
                }}
            >
                <Button
                    ref={trigger}
                    id={id}
                    type="button"
                    variant="ghost"
                    unstyled
                    className={cn("input", styles.trigger)}
                    aria-labelledby={`${id}-label ${id}-value`}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={`${id}-list`}
                    disabled={disabled}
                    onClick={() => open ? setOpen(false) : show()}
                >
                    <span id={`${id}-value`} className={styles.value}>{options.find(option => option.value === value)?.label}</span>
                    <ChevronDown className={styles.chevron} aria-hidden />
                </Button>
                <div className={styles.menu} data-open={open}>
                    {search && (
                        <div className={styles.search}>
                            <Search size={16} aria-hidden />
                            <input
                                className={styles.searchInput}
                                placeholder={search.placeholder}
                                aria-label={search.placeholder}
                                aria-controls={`${id}-list`}
                                autoComplete="off"
                                value={query}
                                onChange={event => setQuery(event.target.value)}
                            />
                        </div>
                    )}
                    <div id={`${id}-list`} className={styles.options} role="listbox" aria-labelledby={`${id}-label`}>
                        {shown.map(option => (
                            <Button
                                key={option.value}
                                type="button"
                                variant="ghost"
                                unstyled
                                role="option"
                                tabIndex={-1}
                                aria-selected={option.value === value}
                                className={styles.option}
                                onClick={() => {
                                    close();
                                    if (option.value !== value) onChange(option.value);
                                }}
                            >
                                <span>{option.label}</span>
                                {option.value === value && <Check size={16} aria-hidden />}
                            </Button>
                        ))}
                    </div>
                    {search && <p className={styles.empty} role="status">{open && shown.length === 0 && search.empty}</p>}
                </div>
            </div>
        </div>
    );
}
