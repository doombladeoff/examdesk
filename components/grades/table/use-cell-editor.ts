"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import type { ColumnPlace } from "@/types/grade-table";
import { cellName, cellsBetween, closeBrackets, isFormula, splitRefs, toStored, type CellRef, type FunctionName } from "@/utils/grades/formula";
import { findHint, placeForCell } from "@/utils/grades/formula-hints";

export type CellColumn = number | "name" | "total";
type Selected = { row: number; column: CellColumn; before: string };

type Options = {
    order: readonly ColumnPlace[];
    /** Содержимое ячейки, как его правят: у формулы сама формула, а не результат. */
    source: (row: number, column: CellColumn) => string;
    onWrite: (row: number, column: CellColumn, value: string | null) => void;
};

type Marks = {
    /** Ячейки, выбранные раньше: с Ctrl к ним добавляют новые. */
    kept: CellRef[];
    /** Участок, который ведут мышью сейчас. */
    range: { from: CellRef; to: CellRef } | null;
};

const isSame = (a: CellRef, b: CellRef) => a.row === b.row && a.place === b.place;

/**
 * Ввод в ячейку: в ней самой или в строке над таблицей. Обычное значение сохраняется по мере ввода,
 * формула целиком. Пока она вводится, нажатие на другую ячейку вставляет ссылку на неё,
 * если в этом месте её не хватает. В готовой формуле оно просто переходит к другой ячейке.
 */
export function useCellEditor({ order, source, onWrite }: Options) {
    const [selected, setSelected] = useState<Selected | null>(null);
    /** Набранный текст. null: ввод закончен, но ячейка ещё выбрана. */
    const [draft, setDraft] = useState<string | null>(null);
    /** Куда встанет курсор, когда новый текст попадёт в поле. */
    const caret = useRef<number | "all" | null>(null);
    /** Только что вставленная ссылка: следующее нажатие её заменит, а протягивание продлит до диапазона. */
    const picked = useRef<{ start: number; end: number; name: string } | null>(null);
    const cancelled = useRef(false);
    /** Где в набранном тексте стоит курсор: от этого зависит подсказка. */
    const [position, setPosition] = useState(0);
    /** Строка в списке функций. null: список закрыли клавишей Escape. */
    const [active, setActive] = useState<number | null>(0);
    /** Ячейки, выделенные мышью. */
    const [marks, setMarks] = useState<Marks | null>(null);
    const inRange = marks?.range ? cellsBetween(marks.range.from, marks.range.to, ["name", ...order]) : [];
    const marked = [...marks?.kept.filter(cell => !inRange.some(item => isSame(item, cell))) ?? [], ...inRange];
    /** С какой ячейки начали вести мышью. */
    const anchor = useRef<CellRef | null>(null);

    useLayoutEffect(() => {
        const field = document.activeElement;
        if (caret.current === null || !(field instanceof HTMLInputElement)) return;
        if (caret.current === "all") field.select();
        else field.setSelectionRange(caret.current, caret.current);
        caret.current = null;
    }, [draft, selected]);

    useEffect(() => {
        if (!marks) return;
        const onEscape = (event: globalThis.KeyboardEvent) => {
            if (event.key === "Escape") setMarks(null);
        };
        window.addEventListener("keydown", onEscape);
        return () => window.removeEventListener("keydown", onEscape);
    }, [marks]);

    const typing = draft !== null && selected?.column !== "name" && isFormula(draft);
    const found = typing ? findHint(draft, position) : null;
    const hint = found?.kind === "functions" && active === null ? null : found;

    const moveTo = (index: number) => {
        caret.current = index;
        setPosition(index);
        setActive(0);
    };
    const pickFunction = (name: FunctionName) => {
        if (draft === null || hint?.kind !== "functions") return;
        picked.current = null;
        moveTo(hint.start + name.length + 1);
        setDraft(`${draft.slice(0, hint.start)}${name}(${draft.slice(hint.end)}`);
    };

    const change = ({ value: text, selectionStart }: HTMLInputElement) => {
        if (!selected) return;
        setPosition(selectionStart ?? text.length);
        setActive(0);
        const { row, column } = selected;
        picked.current = null;
        setDraft(text);
        if (column === "name" ? text.trim() : !isFormula(text)) onWrite(row, column, text.trim() ? text : null);
    };
    const onBlur = (event: FocusEvent<HTMLInputElement>) => {
        const next = event.relatedTarget instanceof HTMLElement ? event.relatedTarget.dataset : null;
        // Между ячейкой и строкой над таблицей ввод продолжается
        const same = selected && (next?.formulaBar !== undefined || (next?.row === String(selected.row) && next.column === String(selected.column)));
        if (same && !cancelled.current) return;
        if (selected && typing && !cancelled.current && draft !== source(selected.row, selected.column)) {
            onWrite(selected.row, selected.column, toStored(closeBrackets(draft), order));
        }
        cancelled.current = false;
        picked.current = null;
        setDraft(null);
    };
    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        const field = event.currentTarget;
        if (hint?.kind === "functions" && active !== null) {
            const { names } = hint;
            const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
            if (step) setActive((active + step + names.length) % names.length);
            else if (event.key === "Enter" || event.key === "Tab") pickFunction(names[active]);
            else if (event.key === "Escape") setActive(null);
            if (step || ["Enter", "Tab", "Escape"].includes(event.key)) return event.preventDefault();
        }
        if (event.key === "Escape") {
            cancelled.current = true;
            field.blur();
        }
        if (event.key !== "Enter" || !selected) return;
        event.preventDefault();
        // К той же ячейке следующего студента: значения вводят подряд
        const next = field.closest("[data-cells]")?.querySelector<HTMLInputElement>(`input[data-row="${selected.row + 1}"][data-column="${selected.column}"]`);
        if (!next) return field.blur();
        caret.current = "all";
        next.focus();
    };

    /** Ячейка под указателем. */
    const cellAt = ({ target }: MouseEvent<HTMLElement>): CellRef | null => {
        const cell = target instanceof Element && !target.closest("button") ? target.closest<HTMLElement>("[data-cell]") : null;
        const [row, place] = cell?.dataset.cell?.split(":") ?? [];
        if (!row) return null;
        return { row: Number(row), place: place === "name" || place === "exam" || place === "total" ? place : Number(place) };
    };
    const isSelected = (cell: CellRef | null) => cell !== null && cell.row === selected?.row && cell.place === selected.column;
    /** Адрес ячейки для формулы. На имя и на саму себя не сослаться. */
    const nameOf = (cell: CellRef | null) => cell && cell.place !== "name" && !isSelected(cell) ? cellName(order, cell.place, cell.row) : null;
    const mark = (next: Marks) => {
        if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        window.getSelection()?.removeAllRanges();
        setMarks(next);
    };
    /** Нажатие с Ctrl: добавляет ячейку к выделенным, а выделенную убирает. */
    const toggle = (cell: CellRef) => {
        // Первая ячейка могла быть выбрана обычным нажатием
        const first = selected && !isSelected(cell) ? [{ row: selected.row, place: selected.column }] : [];
        const kept = marks ? marked : first;
        if (kept.some(item => isSame(item, cell))) return mark({ kept: kept.filter(item => !isSame(item, cell)), range: null });
        anchor.current = cell;
        mark({ kept, range: { from: cell, to: cell } });
    };
    const insert = (from: number, end: number, text: string, name: string, separator = "") => {
        const start = from + separator.length;
        picked.current = { start, end: start + text.length, name };
        moveTo(start + text.length);
        setDraft(draft!.slice(0, from) + separator + text + draft!.slice(end));
    };
    /** Нажатие при вводе формулы. true: оно вставило ссылку. */
    const insertAt = (cell: CellRef | null, adding: boolean) => {
        const field = document.activeElement;
        const name = nameOf(cell);
        if (!typing || !name || !(field instanceof HTMLInputElement)) return false;
        const start = field.selectionStart ?? draft.length;
        const last = picked.current;
        const before = draft.slice(0, start);
        const end = field.selectionEnd ?? start;
        const place = placeForCell(before, draft.slice(end));
        if (place === "empty") insert(start, end, name, name);
        else if (adding && place === "after") {
            // С Ctrl добавляется ещё одна ячейка: внутри функции через точку с запятой, без неё через плюс
            const separator = before.split("(").length > before.split(")").length ? ";" : "+";
            insert(start, start, name, name, separator);
        }
        else if (last && start === last.end) insert(last.start, last.end, name, name);
        else return false;
        return true;
    };
    const onMouseDown = (event: MouseEvent<HTMLElement>) => {
        // Правая кнопка открывает меню: выделение и ввод остаются до его команды
        if (event.button === 2) event.preventDefault();
        if (event.button !== 0) return;
        const cell = cellAt(event);
        anchor.current = null;
        const adding = event.ctrlKey || event.metaKey;
        // Формулу только открыли и не правили: с Ctrl выбирают ячейки, в которых её повторить
        const untouched = typing && selected !== null && draft === source(selected.row, selected.column);
        if (!(adding && untouched) && insertAt(cell, adding)) return event.preventDefault();
        if (adding && cell && !(typing && isSelected(cell))) {
            event.preventDefault();
            return toggle(cell);
        }
        if (event.shiftKey && cell && selected) {
            event.preventDefault();
            return mark({ kept: [], range: { from: { row: selected.row, place: selected.column }, to: cell } });
        }
        // Внутри вводимой формулы мышью выделяют её текст, а не ячейки
        if (!typing || !isSelected(cell)) anchor.current = cell;
        setMarks(null);
    };
    const onMouseOver = (event: MouseEvent<HTMLElement>) => {
        if (event.buttons !== 1) {
            anchor.current = null;
            return;
        }
        const cell = cellAt(event);
        const from = anchor.current;
        if (from) {
            if (cell && (marks || !isSame(cell, from))) mark({ kept: marks?.kept ?? [], range: { from, to: cell } });
            return;
        }
        const last = picked.current;
        const name = nameOf(cell);
        if (!typing || !last || !name) return;
        const text = name === last.name ? name : `${last.name}:${name}`;
        if (draft.slice(last.start, last.end) !== text) insert(last.start, last.end, text, last.name);
    };
    const onSelect = (event: { currentTarget: HTMLInputElement }) => setPosition(event.currentTarget.selectionStart ?? 0);

    const barText = selected ? draft ?? source(selected.row, selected.column) : "";
    const partsOf = (text: string) => selected?.column !== "name" && isFormula(text) ? splitRefs(text, order.length) : null;

    return {
        selected,
        draft,
        typing,
        hint,
        /** Строка списка функций, которую вставит Enter. */
        active: active ?? 0,
        pickFunction,
        /** Выделенные ячейки. null: выделения нет. */
        marked: marks && marked,
        /** Выделяет ячейки вместо прежних. */
        mark: (cells: CellRef[]) => mark({ kept: cells, range: null }),
        /** Свойства поля ячейки. text: как она выглядит без ввода. */
        cell: (row: number, column: CellColumn, text: string) => {
            const editing = draft !== null && selected?.row === row && selected.column === column;
            return {
                /** Прежний текст держит ширину столбца: он не сжимается, пока печатают. */
                before: editing ? selected.before : text,
                /** Вводимая формула по частям. null: в ячейке не формула. */
                parts: editing ? partsOf(draft) : null,
                input: {
                    "data-row": row,
                    "data-column": column,
                    "value": editing ? draft : text,
                    "onFocus": () => {
                        if (editing) return;
                        setSelected({ row, column, before: text });
                        setDraft(source(row, column));
                        setPosition(0);
                        setMarks(null);
                    },
                    "onChange": (event: { target: HTMLInputElement }) => change(event.target),
                    onBlur,
                    onKeyDown,
                    onSelect,
                },
            };
        },
        barParts: partsOf(barText),
        /** Свойства поля в строке над таблицей. */
        bar: {
            "data-formula-bar": "",
            "disabled": !selected,
            "value": barText,
            "onFocus": () => selected && draft === null && setDraft(source(selected.row, selected.column)),
            "onChange": (event: { target: HTMLInputElement }) => change(event.target),
            onBlur,
            onKeyDown,
            onSelect,
        },
        /** Выбор ячеек мышью: для формулы или чтобы их выделить. */
        pick: { onMouseDown, onMouseOver },
    };
}
