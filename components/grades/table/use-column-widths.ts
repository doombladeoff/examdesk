"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { ColumnPlace, ColumnWidths } from "@/types/grade-table";
import { clampWidth } from "@/utils/grades/column-widths";
import type { TypingWidth } from "./use-typing-width";

const KEY_STEP = 10;

export type WidthPlace = ColumnPlace | "name";

const variable = (place: WidthPlace) => `--w-${place}`;

type Drag = { x: number; from: number; to: number };

/**
 * Ширина столбцов: её меняют за правый край заголовка. onChange получает новую ширину, null вернёт её по содержимому.
 * typed: столбец, расширенный под ввод.
 * Ширина лежит в переменных таблицы, поэтому во время перетаскивания ячейки не отрисовываются заново.
 */
export function useColumnWidths(initial: ColumnWidths, order: readonly ColumnPlace[], onChange: (place: WidthPlace, width: number | null) => void, typed: TypingWidth | null) {
    const [saved, setSaved] = useState(initial);
    /** Размеры всех столбцов на экране, когда один из них уже тянули: остальные при этом не сдвигаются. */
    const [frozen, setFrozen] = useState<ColumnWidths | null>(null);
    const drag = useRef<Drag | null>(null);
    const widths = typed?.widths ?? frozen ?? saved;
    const places: WidthPlace[] = ["name", ...order];

    const tableOf = (handle: HTMLElement) => handle.closest("table")!;
    const show = (handle: HTMLElement, place: WidthPlace, width: number) => tableOf(handle).style.setProperty(variable(place), `${width}px`);
    const widthOf = (handle: HTMLElement) => handle.closest("th")!.getBoundingClientRect().width;
    const freeze = (handle: HTMLElement) => {
        const heads = [...handle.closest("tr")!.children];
        const now = places.map((place, index) => [place, heads[index].getBoundingClientRect().width]);
        // Столбец, расширенный под ввод, запоминается с прежней шириной
        return { ...Object.fromEntries(now), ...typed && { [typed.place]: typed.before } } as ColumnWidths;
    };
    const commit = (place: WidthPlace, width: number) => {
        setFrozen(known => known && { ...known, [place]: width });
        setSaved(known => ({ ...known, [place]: width }));
        onChange(place, width);
    };
    const reset = (place: WidthPlace) => {
        const without = (known: ColumnWidths) => Object.fromEntries(Object.entries(known).filter(([key]) => key !== String(place)));
        setFrozen(known => known && without(known));
        setSaved(without);
        onChange(place, null);
    };

    const handlers = (place: WidthPlace) => ({
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (event.button !== 0) return;
            const handle = event.currentTarget;
            handle.setPointerCapture(event.pointerId);
            const from = widthOf(handle);
            drag.current = { x: event.clientX, from, to: from };
            setFrozen(freeze(handle));
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
            const current = drag.current;
            if (!current || (event.clientX === current.x && current.to === current.from)) return;
            current.to = clampWidth(current.from + event.clientX - current.x);
            show(event.currentTarget, place, current.to);
        },
        onPointerUp: () => {
            const current = drag.current;
            drag.current = null;
            if (current && current.to !== current.from) commit(place, current.to);
        },
        onPointerCancel: (event: PointerEvent<HTMLElement>) => {
            if (drag.current) show(event.currentTarget, place, drag.current.from);
            drag.current = null;
        },
        onDoubleClick: () => reset(place),
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            if (event.key === "Enter") {
                event.preventDefault();
                reset(place);
            }
            const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key];
            if (!step) return;
            event.preventDefault();
            const width = clampWidth(widthOf(event.currentTarget) + step);
            setFrozen(freeze(event.currentTarget));
            commit(place, width);
        },
    });

    return {
        saved,
        reset,
        handlers,
        /** Все столбцы заданы: таблица не растягивает их до ширины экрана. */
        fixed: typed !== null || frozen !== null || places.every(place => saved[place] !== undefined),
        tableStyle: Object.fromEntries(Object.entries(widths).map(([place, width]) => [`--w-${place}`, `${width}px`])) as CSSProperties,
        /** Стиль каждой ячейки столбца. */
        cellStyle: (place: WidthPlace) => ({ "--width": `var(${variable(place)})` }) as CSSProperties,
    };
}
