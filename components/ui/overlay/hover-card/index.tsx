"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/actions/button";
import { cn } from "@/utils/styles/cn";
import styles from "./hover-card.module.css";

const OPEN_DELAY_MS = 120;
/** За это время курсор успевает перейти с кнопки на карточку. */
const CLOSE_DELAY_MS = 180;
const GAP = 8;
const EDGE = 12;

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
    const root = useRef<HTMLSpanElement>(null);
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

    useLayoutEffect(() => {
        const panel = card.current;
        if (!panel || !button.current) return;
        panel.togglePopover(open);
        if (!open) return;

        const anchor = button.current.getBoundingClientRect();
        const { offsetWidth: width, offsetHeight: height } = panel;
        const below = anchor.bottom + GAP;
        const above = below + height > window.innerHeight - EDGE && anchor.top - GAP - height >= EDGE;
        const left = Math.max(EDGE, Math.min(anchor.left, document.documentElement.clientWidth - EDGE - width));
        // Целые пиксели: на дробных текст карточки размывается
        panel.style.top = `${Math.round(above ? anchor.top - GAP - height : below)}px`;
        panel.style.left = `${Math.round(left)}px`;
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(false);
        const onPointerDown = (event: globalThis.PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) close();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") close();
        };
        // Карточка стоит на месте, а кнопка уезжает вместе со страницей
        const onScroll = (event: Event) => {
            if (!card.current?.contains(event.target as Node)) close();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("scroll", onScroll, { capture: true, passive: true });
        window.addEventListener("resize", close);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("scroll", onScroll, { capture: true });
            window.removeEventListener("resize", close);
        };
    }, [open]);

    return (
        <span
            ref={root}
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
