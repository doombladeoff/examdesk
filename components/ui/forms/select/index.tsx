"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { cn } from "@/utils/styles/cn";
import styles from "./select.module.css";

type Props = {
    label: string;
    value: string;
    options: readonly { value: string; label: string }[];
    disabled?: boolean;
    onChange: (value: string) => void;
};

/** Поле с выпадающим списком. Меню выглядит как в переключателе языка, а не как системное. */
export function Select({ label, value, options, disabled, onChange }: Props) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const id = useId();

    useEffect(() => {
        if (!open) return;
        root.current?.querySelector<HTMLElement>("[aria-selected=\"true\"]")?.focus();
        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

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
            setOpen(true);
            return;
        }
        const items = Array.from(root.current?.querySelectorAll<HTMLElement>("[role=\"option\"]") ?? []);
        const index = items.indexOf(document.activeElement as HTMLElement);
        let next: HTMLElement | undefined;
        if (key === "ArrowDown") next = items[(index + 1) % items.length];
        else if (key === "ArrowUp") next = items[(index - 1 + items.length) % items.length];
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
                    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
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
                    onClick={() => setOpen(!open)}
                >
                    <span id={`${id}-value`} className={styles.value}>{options.find(option => option.value === value)?.label}</span>
                    <ChevronDown className={styles.chevron} aria-hidden />
                </Button>
                <div id={`${id}-list`} className={styles.menu} data-open={open} role="listbox" aria-labelledby={`${id}-label`}>
                    {options.map(option => (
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
            </div>
        </div>
    );
}
