"use client";

import { useState, type PointerEvent } from "react";

/** Рядом с краем таблица прокручивается сама: формулу можно протянуть за видимую часть. */
const EDGE = 40;
const SCROLL_STEP = 12;

type Drag = { from: number; to: number };

const rowsOf = ({ from, to }: Drag) => Array.from({ length: Math.abs(to - from) + 1 }, (_, index) => Math.min(from, to) + index);

/** Протягивание формулы за уголок ячейки. onFill получает строки от первой до последней, вместе с исходной. */
export function useFillDrag(onFill: (rows: number[]) => void) {
    const [drag, setDrag] = useState<Drag | null>(null);

    /** Строка под указателем, а за краем таблицы ближайшая. */
    const rowAt = (event: PointerEvent<HTMLElement>) => {
        const lines = [...event.currentTarget.closest("tbody")!.rows];
        const index = lines.findIndex(line => event.clientY < line.getBoundingClientRect().bottom);
        return index < 0 ? lines.length - 1 : index;
    };

    const handlers = (from: number) => ({
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (event.button !== 0) return;
            // Недописанная формула сначала сохраняется
            if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
            event.currentTarget.setPointerCapture(event.pointerId);
            setDrag({ from, to: from });
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
            if (!drag) return;
            const table = event.currentTarget.closest("table")!;
            const scroller = table.parentElement!;
            const top = table.tHead!.getBoundingClientRect().bottom;
            if (event.clientY > scroller.getBoundingClientRect().bottom - EDGE) scroller.scrollTop += SCROLL_STEP;
            else if (event.clientY < top + EDGE) scroller.scrollTop -= SCROLL_STEP;
            setDrag({ from: drag.from, to: rowAt(event) });
        },
        onPointerUp: (event: PointerEvent<HTMLElement>) => {
            if (!drag) return;
            setDrag(null);
            // Последнее движение могло ещё не попасть в drag
            const to = rowAt(event);
            if (to !== drag.from) onFill(rowsOf({ from: drag.from, to }));
        },
        onPointerCancel: () => setDrag(null),
    });

    return { rows: drag ? rowsOf(drag) : [], handlers };
}
