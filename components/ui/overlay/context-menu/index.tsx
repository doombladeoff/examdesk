"use client";

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useFloatingPanel } from "@/components/ui/overlay/floating-panel";
import { cn } from "@/utils/styles/cn";
import menu from "@/components/ui/overlay/action-menu/action-menu.module.css";
import styles from "./context-menu.module.css";

export type ContextAction = { icon: LucideIcon; label: string; danger?: boolean; onSelect: () => void };

const EDGE = 12;

type Props = {
    /** К чему относятся действия: подпись для скринридера. */
    label: string;
    /** Где нажали правую кнопку, в координатах окна. */
    at: { x: number; y: number };
    items: ContextAction[];
    /** Под действиями. Кнопкам внутри нужна role="menuitem": по ней до них доходят стрелки. */
    children?: ReactNode;
    /** chosen: меню закрыло выбранное действие. */
    onClose: (chosen: boolean) => void;
};

/** Меню правой кнопки мыши. Показывается, пока оно есть в разметке. */
export function ContextMenu({ label, at, items, children, onClose }: Props) {
    const point = useRef<HTMLSpanElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    useFloatingPanel({ open: true, onClose: () => onClose(false), anchor: point, panel });

    // Меню раскрывается от курсора, а у края экрана оно встаёт слева или над ним
    const { x, y } = at;
    useLayoutEffect(() => {
        const element = panel.current!;
        const { left, top, height } = element.getBoundingClientRect();
        // На низком экране меню не помещается ни над курсором, ни под ним
        const lowest = Math.max(EDGE, window.innerHeight - EDGE - height);
        if (top > lowest) element.style.top = `${Math.round(lowest)}px`;
        element.dataset.side = `${top < y ? "above" : "below"}-${left < x ? "left" : "right"}`;
    }, [x, y]);

    const options = () => Array.from(panel.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    useEffect(() => options()[0]?.focus({ preventScroll: true }), []);

    const onKeyDown = (event: KeyboardEvent) => {
        const all = options();
        const index = all.indexOf(document.activeElement as HTMLElement);
        const next = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
        if (next === undefined && event.key !== "Tab") return;
        event.preventDefault();
        if (next === undefined) onClose(false);
        else all[(next + all.length) % all.length]?.focus();
    };

    return (
        <>
            <span ref={point} className={styles.point} style={{ left: at.x, top: at.y }} aria-hidden />
            <div
                ref={panel}
                popover="manual"
                role="menu"
                aria-label={label}
                className={cn(menu.menu, styles.menu)}
                onKeyDown={onKeyDown}
                onContextMenu={event => event.preventDefault()}
            >
                {items.map(({ icon: Icon, label: text, danger, onSelect }) => (
                    <Button
                        key={text}
                        unstyled
                        role="menuitem"
                        tabIndex={-1}
                        className={cn(menu.item, danger && styles.danger)}
                        onClick={() => {
                            onClose(true);
                            onSelect();
                        }}
                    >
                        <Icon size={16} aria-hidden />
                        {text}
                    </Button>
                ))}
                {children}
            </div>
        </>
    );
}
