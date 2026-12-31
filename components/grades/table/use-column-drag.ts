"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ColumnPlace } from "@/types/grade-table";

/** Рядом с краем таблица прокручивается сама: столбец можно унести за видимую часть. */
const EDGE = 48;
const SCROLL_STEP = 16;

type Drag = { place: ColumnPlace; to: number };

/** Перетаскивание столбцов за ручку в заголовке. to: перед каким по счёту столбцом встанет этот. */
export function useColumnDrag(order: readonly ColumnPlace[], onMove: (place: ColumnPlace, to: number) => void) {
    const [drag, setDrag] = useState<Drag | null>(null);

    const targetOf = (event: PointerEvent<HTMLElement>) => {
        const heads = [...event.currentTarget.closest("tr")!.querySelectorAll("th[data-place]")];
        return heads.filter((head) => {
            const { left, width } = head.getBoundingClientRect();
            return left + width / 2 < event.clientX;
        }).length;
    };

    const handlers = (place: ColumnPlace) => ({
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDrag({ place, to: order.indexOf(place) });
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
            if (!drag) return;
            const scroller = event.currentTarget.closest("table")!.parentElement!;
            const { left, right } = scroller.getBoundingClientRect();
            if (event.clientX > right - EDGE) scroller.scrollLeft += SCROLL_STEP;
            else if (event.clientX < left + EDGE) scroller.scrollLeft -= SCROLL_STEP;
            setDrag({ place, to: targetOf(event) });
        },
        onPointerUp: (event: PointerEvent<HTMLElement>) => {
            if (!drag) return;
            setDrag(null);
            onMove(place, targetOf(event));
        },
        onPointerCancel: () => setDrag(null),
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const from = order.indexOf(place);
            onMove(place, event.key === "ArrowLeft" ? from - 1 : from + 2);
            // Перестановка в документе снимает фокус с ручки
            const handle = event.currentTarget;
            requestAnimationFrame(() => handle.focus());
        },
    });

    /** Где показать линию вставки: у левого края столбца или у правого края последнего. */
    const dropSide = (index: number) => {
        if (!drag) return undefined;
        const from = order.indexOf(drag.place);
        if (drag.to === from || drag.to === from + 1) return undefined;
        if (drag.to === index) return "before";
        return drag.to === order.length && index === order.length - 1 ? "after" : undefined;
    };

    return { dragged: drag?.place ?? null, handlers, dropSide };
}
