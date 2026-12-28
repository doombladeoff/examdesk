"use client";

import { useEffect, useEffectEvent, useLayoutEffect, type RefObject } from "react";

const GAP = 8;
const EDGE = 12;

type Options = {
    open: boolean;
    onClose: () => void;
    /** Кнопка, у которой открывается панель. */
    anchor: RefObject<HTMLElement | null>;
    /** Элемент с popover="manual" и position: fixed. */
    panel: RefObject<HTMLElement | null>;
    /** По какому краю кнопки выровнять панель. */
    align?: "start" | "end";
};

/**
 * Панель у кнопки: лежит в верхнем слое, поэтому родитель её не обрезает, и остаётся в пределах
 * экрана. Закрывается нажатием мимо, клавишей Escape, прокруткой и сменой размера окна.
 */
export function useFloatingPanel({ open, onClose, anchor, panel, align = "start" }: Options) {
    const close = useEffectEvent(onClose);

    useLayoutEffect(() => {
        const element = panel.current;
        if (!element || !anchor.current) return;
        element.togglePopover(open);
        if (!open) return;

        const box = anchor.current.getBoundingClientRect();
        const { offsetWidth: width, offsetHeight: height } = element;
        const below = box.bottom + GAP;
        const above = below + height > window.innerHeight - EDGE && box.top - GAP - height >= EDGE;
        const wanted = align === "end" ? box.right - width : box.left;
        const left = Math.max(EDGE, Math.min(wanted, document.documentElement.clientWidth - EDGE - width));
        // Целые пиксели: на дробных текст размывается
        element.style.top = `${Math.round(above ? box.top - GAP - height : below)}px`;
        element.style.left = `${Math.round(left)}px`;
    }, [open, align, anchor, panel]);

    useEffect(() => {
        if (!open) return;
        const inside = (target: EventTarget | null, ...elements: (HTMLElement | null)[]) =>
            elements.some(element => element?.contains(target as Node));
        const onPointerDown = (event: PointerEvent) => {
            if (!inside(event.target, anchor.current, panel.current)) close();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") close();
        };
        // Панель стоит на месте, а кнопка уезжает вместе со страницей
        const onScroll = (event: Event) => {
            if (!inside(event.target, panel.current)) close();
        };
        const onResize = () => close();
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("scroll", onScroll, { capture: true, passive: true });
        window.addEventListener("resize", onResize);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("scroll", onScroll, { capture: true });
            window.removeEventListener("resize", onResize);
        };
    }, [open, anchor, panel]);
}
