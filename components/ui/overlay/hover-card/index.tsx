"use client";

import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/actions/button";
import { useFloatingPanel } from "@/components/ui/overlay/floating-panel";
import { cn } from "@/utils/styles/cn";
import styles from "./hover-card.module.css";

const OPEN_DELAY_MS = 120;
/** За это время курсор успевает перейти с кнопки на карточку. */
const CLOSE_DELAY_MS = 180;

type Props = {
    /** Содержимое кнопки. */
    trigger: ReactNode;
    title: string;
    className?: string;
    children: ReactNode;
};

/**
 * Кнопка с подробностями: мышью они открываются при наведении, касанием и с клавиатуры
 * по нажатию. Карточка лежит в верхнем слое (popover), поэтому родитель её не обрезает.
 */
export function HoverCard({ trigger, title, className, children }: Props) {
    const [open, setOpen] = useState(false);
    const id = useId();
    const button = useRef<HTMLButtonElement>(null);
    const card = useRef<HTMLDivElement>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    const change = (next: boolean, delay = 0) => {
        clearTimeout(timer.current);
        if (delay) timer.current = setTimeout(() => setOpen(next), delay);
        else setOpen(next);
    };
    const onHover = (event: PointerEvent, next: boolean) => {
        if (event.pointerType === "mouse") change(next, next ? OPEN_DELAY_MS : CLOSE_DELAY_MS);
    };

    useEffect(() => () => clearTimeout(timer.current), []);

    useFloatingPanel({ open, onClose: () => setOpen(false), anchor: button, panel: card });

    return (
        <span
            className={styles.root}
            onPointerEnter={event => onHover(event, true)}
            onPointerLeave={event => onHover(event, false)}
            onBlur={(event) => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) change(false);
            }}
        >
            <Button
                ref={button}
                type="button"
                variant="ghost"
                unstyled
                className={cn(styles.trigger, className)}
                aria-expanded={open}
                aria-controls={id}
                // Мышь уже открыла карточку наведением: нажатие её не закрывает
                onClick={event => change((event.nativeEvent as globalThis.PointerEvent).pointerType === "mouse" || !open)}
            >
                {trigger}
            </Button>
            <div ref={card} id={id} popover="manual" role="group" aria-label={title} className={styles.card}>
                <div className={styles.title}>{title}</div>
                {children}
            </div>
        </span>
    );
}
