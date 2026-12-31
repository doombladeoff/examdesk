"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useFloatingPanel } from "@/components/ui/overlay/floating-panel";
import { cn } from "@/utils/styles/cn";
import styles from "./excel-editor.module.css";

type Props = {
    /** Название: подсказка у кнопки. */
    label: string;
    /** Что видно на кнопке. */
    icon: ReactNode;
    /** Кнопка с текстом одной ширины: соседние не сдвигаются, когда он меняется. */
    wide?: boolean;
    disabled?: boolean;
    children: (close: () => void) => ReactNode;
};

/** Кнопка панели с меню или палитрой. */
export function ToolMenu({ label, icon, wide = false, disabled, children }: Props) {
    const [open, setOpen] = useState(false);
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    useFloatingPanel({ open, onClose: () => setOpen(false), anchor: trigger, panel });

    const onKeyDown = (event: KeyboardEvent) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (event.key === "Escape") trigger.current?.focus();
        if (!step) return;
        event.preventDefault();
        const items = Array.from(panel.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? []);
        items.at((items.indexOf(document.activeElement as HTMLElement) + step) % items.length)?.focus();
    };

    return (
        <>
            <Button
                ref={trigger}
                unstyled
                className={cn(styles.tool, wide && styles.wide)}
                disabled={disabled}
                aria-label={label}
                title={label}
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                {icon}
                <ChevronDown className={styles.chevron} size={14} aria-hidden />
            </Button>
            <div ref={panel} id={id} popover="manual" role="group" aria-label={label} className={styles.menu} onKeyDown={onKeyDown}>
                {open && children(() => setOpen(false))}
            </div>
        </>
    );
}

type ItemProps = { icon?: LucideIcon; checked?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode };

export function ToolItem({ icon: Icon, checked, disabled, onClick, children }: ItemProps) {
    return (
        <Button unstyled className={styles.item} aria-pressed={checked} disabled={disabled} onClick={onClick}>
            {Icon && <Icon size={16} aria-hidden />}
            <span>{children}</span>
            {checked && <Check size={16} aria-hidden />}
        </Button>
    );
}
