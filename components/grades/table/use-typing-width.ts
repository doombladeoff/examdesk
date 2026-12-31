"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ColumnPlace, ColumnWidths } from "@/types/grade-table";
import { MAX_COLUMN_WIDTH } from "@/utils/grades/column-widths";

/** Место под курсор и рамку поля. */
const SPARE = 4;

export type TypingWidth = {
    cell: string;
    place: ColumnPlace;
    /** Ширина столбца до ввода. */
    before: number;
    /** Ширина всех столбцов на экране: остальные при вводе не сжимаются. */
    widths: ColumnWidths;
};

/**
 * Пока в ячейке печатают, её столбец расширяется под набранный текст. После ввода возвращается прежняя ширина.
 * cell: ячейка, в которую вводят, null вне ввода. draft: набранный текст.
 */
export function useTypingWidth(order: readonly ColumnPlace[], cell: string | null, place: ColumnPlace | null, draft: string | null) {
    const table = useRef<HTMLTableElement>(null);
    const [typed, setTyped] = useState<TypingWidth | null>(null);
    // Пока кнопка мыши нажата, столбцы стоят на месте: иначе под указателем окажется другая ячейка
    const held = useRef(false);
    const waiting = useRef(false);
    const [released, setReleased] = useState(0);

    useEffect(() => {
        const onDown = () => {
            held.current = true;
        };
        const onUp = () => {
            held.current = false;
            if (!waiting.current) return;
            waiting.current = false;
            setReleased(count => count + 1);
        };
        window.addEventListener("pointerdown", onDown, true);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
        return () => {
            window.removeEventListener("pointerdown", onDown, true);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
        };
    }, []);

    useLayoutEffect(() => {
        if (held.current) {
            waiting.current = true;
            return;
        }
        const measure = (): TypingWidth | null => {
            if (typed && typed.cell !== cell) return null;
            const field = document.activeElement;
            const region = table.current?.parentElement;
            if (cell === null || place === null || !region || !(field instanceof HTMLInputElement) || !field.matches("tbody [data-row]")) return typed;

            const box = field.parentElement!.getBoundingClientRect();
            const names = field.closest("tr")!.querySelector("th")!.getBoundingClientRect();
            const left = region.getBoundingClientRect().left + region.clientLeft;
            const missing = field.scrollWidth - field.clientWidth;
            // Ячейка должна целиком помещаться рядом с закреплёнными именами
            const room = region.clientWidth - names.width - (names.left - left);
            const width = Math.floor(Math.min(MAX_COLUMN_WIDTH, room, box.width + missing + SPARE));
            if (missing > 0 && width > box.width + 1) {
                const heads = [...table.current!.querySelectorAll("thead tr:last-child th")].map(head => head.getBoundingClientRect().width);
                const now = Object.fromEntries((["name", ...order] as const).map((key, index) => [key, heads[index]]));
                return { cell, place, before: typed?.before ?? box.width, widths: { ...now, [place]: width } };
            }
            // Расширенная ячейка могла уйти за правый край
            const hidden = box.right - left - region.clientWidth;
            if (typed && hidden > 0) region.scrollLeft += Math.ceil(hidden);
            return typed;
        };
        setTyped(measure());
    }, [cell, place, draft, typed, order, released]);

    return { table, typed };
}
