"use client";

import { useId, useState, type CSSProperties, type MouseEvent } from "react";
import { GradeField } from "@/components/grades/grade-field";
import type { Grades } from "@/components/grades/use-grades";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { useUnsaved } from "@/components/ui/forms/use-unsaved";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import { addTableColumn, deleteTableColumn, linkTableStudent, renameTableColumn } from "@/lib/actions/grade-tables";
import type { ColumnPlace, GradeTable as Table, TableCell, TableRow } from "@/types/grade-table";
import { cn } from "@/utils/styles/cn";
import { applyColors, cellKey, isPaletteColor, pickHue } from "@/utils/grades/cell-colors";
import type { ExportedTable } from "@/utils/grades/export-table";
import { LOST, cellName, evaluateTable, isFormula, keepRanges, referencedCells, shiftRows, toShown, toStored, type FormulaError } from "@/utils/grades/formula";
import { cellNumber, totalCell } from "@/utils/grades/grade-table";
import { textOnFill } from "@/utils/grades/sheet-colors";
import { ROSTER_VERSION, countBroken, isTableColumn, moveColumn } from "@/utils/grades/table-columns";
import { ColorPalette, type Brush } from "./color-palette";
import { ColumnDialog } from "./column-dialog";
import { EditCell } from "./edit-cell";
import { FormulaBar } from "./formula-bar";
import { FormulaHint } from "./formula-hint";
import { GradeList } from "./grade-list";
import type { TableStudent } from "./import-table";
import { TableHead } from "./table-head";
import { CellsMenu, ColumnMenu, type TableMenuState } from "./table-menu";
import { TableTools } from "./table-tools";
import { UnknownStudents } from "./unknown-students";
import { useCellEditor, type CellColumn } from "./use-cell-editor";
import { useColumnDrag } from "./use-column-drag";
import { useColumnWidths, type WidthPlace } from "./use-column-widths";
import { useFillDrag } from "./use-fill-drag";
import { useTableClipboard } from "./use-table-clipboard";
import { useTableSaving } from "./use-table-saving";
import { useTypingWidth } from "./use-typing-width";
import palette from "./cell-colors.module.css";
import styles from "./grade-table.module.css";

/** Что видно в ячейке вместо результата, как в Excel. */
const FORMULA_ERRORS = { syntax: "#ERROR!", ref: LOST, cycle: "#CYCLE!", zero: "#DIV/0!" } satisfies Record<FormulaError, string>;

type Props = {
    name: string;
    runId: string;
    initial: Table;
    students: TableStudent[];
    grades: Grades;
    /** Раскрыт ли список оценок над таблицей. */
    listOpen: boolean;
    onListToggle: () => void;
    /** Набор столбцов изменился. */
    onChange: (table: Table) => void;
    onReplace: () => void;
    onDelete: () => void;
};

/** Сама таблица: ввод, формулы, цвета, порядок и ширина столбцов. */
export function TableEditor({ name: examName, runId, initial, students, grades, listOpen, onListToggle, onChange, onReplace, onDelete }: Props) {
    const { t, locale } = useI18n();
    const hintId = useId();
    const { version, sheet, columns, weights } = initial;
    const [rows, setRows] = useState(initial.rows);
    const [colors, setColors] = useState(initial.colors);
    const [order, setOrder] = useState(initial.order);
    const [error, setError] = useState<"link" | "export" | "clipboard" | null>(null);
    /** Столбец, для которого открыто окно. */
    const [editing, setEditing] = useState<ColumnPlace | "new" | null>(null);
    /** Окно столбца сразу спрашивает об удалении. */
    const [removing, setRemoving] = useState(false);
    const [menu, setMenu] = useState<TableMenuState | null>(null);

    /** Чем красят ячейки. null: таблица работает как обычно. */
    const [brush, setBrush] = useState<Brush | null>(null);
    const saving = useTableSaving(runId, version);

    /** Ключ: cellKey. */
    const writeAll = (values: Record<string, string | null>, nextOrder?: ColumnPlace[]) => {
        setRows(known => known.map((item, row) => {
            const total = values[cellKey(row, "total")];
            return {
                ...item,
                name: values[cellKey(row, "name")] ?? item.name,
                cells: item.cells.map((cell, column) => values[cellKey(row, column)] === undefined ? cell : values[cellKey(row, column)]),
                ...total !== undefined && { total },
            };
        }));
        saving.saveCells({ cells: values, order: nextOrder });
    };
    const move = (place: ColumnPlace, to: number) => {
        const next = moveColumn(order, place, to);
        if (next.every((item, index) => item === order[index])) return;
        setOrder(next);
        writeAll(Object.fromEntries(rows.flatMap(({ cells, total = null }, row) => [...cells.entries(), ["total", total] as const].flatMap(([column, cell]) => {
            const kept = isFormula(cell) ? keepRanges(cell, order, next) : cell;
            return kept === cell ? [] : [[cellKey(row, column), String(kept)]];
        }))), next);
    };
    const drag = useColumnDrag(order, move);

    const exact = new Intl.NumberFormat(locale, { maximumFractionDigits: 6, useGrouping: false });
    const cellOf = (row: number, column: number | "total"): TableCell => column === "total" ? totalCell({ rows, weights }, row) : rows[row].cells[column];
    const source = (row: number, column: CellColumn) => {
        if (column === "name") return rows[row].name;
        const cell = cellOf(row, column);
        if (isFormula(cell)) return toShown(cell, order);
        return typeof cell === "number" ? exact.format(cell) : cell ?? "";
    };
    const editor = useCellEditor({ order, source, onWrite: (row, column, value) => writeAll({ [cellKey(row, column)]: value }) });

    const { selected } = editor;
    // Формула сохраняется целиком после ввода: до этого её знает только поле
    useUnsaved(editor.typing && selected !== null && editor.draft !== source(selected.row, selected.column));
    const typedPlace = editor.draft !== null && selected && selected.column !== "name" ? selected.column : null;
    const { table, typed } = useTypingWidth(order, typedPlace === null ? null : cellKey(selected!.row, typedPlace), typedPlace, editor.draft);
    const widths = useColumnWidths(initial.widths, order, (place, width) => saving.saveWidths({ [place]: width }), typed);
    /** Формула выбранной ячейки: её можно повторить у остальных студентов. */
    const chosen = selected && selected.column !== "name" ? cellOf(selected.row, selected.column) : null;
    const canFill = selected !== null && (editor.typing || isFormula(chosen));
    /** Повторяет формулу в указанных строках того же столбца, как протягивание в Excel. */
    const fillRows = (targets: number[]) => {
        if (!selected || selected.column === "name" || !isFormula(chosen)) return;
        const { row: from, column } = selected;
        writeAll(Object.fromEntries(targets.filter(row => row !== from).map(row => [cellKey(row, column), shiftRows(chosen, row - from)])));
    };
    /** Выделенные ячейки в столбце формулы: только их и заполняет кнопка. */
    const targets = editor.marked?.filter(({ row, place }) => place === selected?.column && row !== selected.row).map(({ row }) => row) ?? [];
    /** Весь столбец. Введённые вручную значения остаются: их никто не выбирал. */
    const fillColumn = () => {
        if (!selected || selected.column === "name") return;
        const { column } = selected;
        fillRows([...rows.keys()].filter((row) => {
            const cell = cellOf(row, column);
            return cell === null || isFormula(cell);
        }));
    };
    const fillSelected = () => targets.length ? fillRows(targets) : fillColumn();
    const fillDrag = useFillDrag(fillRows);
    /** Меняет набор столбцов. Сначала уходит всё введённое: потом у таблицы будет другая version. */
    const reshape = async (action: () => Promise<Table>) => {
        if (!await saving.flush()) throw new Error("Table is not saved");
        onChange(await action());
    };

    /** Красит выделенные ячейки. Если все они уже этого цвета, цвет убирается. */
    const paintRange = (keys: string[], picked: Brush) => {
        const color = picked === "none" || keys.every(key => colors[key] === picked) ? null : picked;
        const changes = Object.fromEntries(keys.map(key => [key, color]));
        setColors(known => applyColors(known, changes));
        saving.saveColors(changes);
    };
    const paint = (key: string) => {
        // Повторное нажатие тем же цветом его убирает
        const color = brush === "none" || colors[key] === brush ? null : brush;
        setColors(known => applyColors(known, { [key]: color }));
        saving.saveColors({ [key]: color });
    };
    /** Свой цвет выделения у каждого столбца. */
    const pickStyle = (place: ColumnPlace) => ({ ...widths.cellStyle(place), "--pick-hue": pickHue(order.indexOf(place)) }) as CSSProperties;
    /** Цвет палитры зависит от темы сайта, а цвет из файла показывается как есть. */
    const fill = (key: string, place: WidthPlace) => {
        const color = colors[key];
        const style = place === "name" ? widths.cellStyle(place) : pickStyle(place);
        return color && !isPaletteColor(color)
            ? { "data-color": "file", "style": { ...style, backgroundColor: color, color: textOnFill(color) } }
            : { "data-color": color, style };
    };
    const painter = (key: string, label: string) => brush && (
        <button
            type="button"
            className={palette.paint}
            aria-label={[label, colors[key] && t(`home.table.colors.${isPaletteColor(colors[key]) ? colors[key] : "file"}`)].filter(Boolean).join(", ")}
            onClick={() => paint(key)}
        />
    );

    const link = async (row: number, email: string) => {
        if (!email) return;
        setRows(known => known.map((item, index) => index === row ? { ...item, email } : item));
        try {
            await linkTableStudent(runId, version, row, email);
            setError(null);
        }
        catch {
            setRows(known => known.map((item, index) => index === row ? { ...item, email: null } : item));
            setError("link");
        }
    };

    const result = evaluateTable({ rows, weights, order }, row => grades.get(rows[row].email ?? "")?.value ?? null);
    const used = referencedCells(editor.typing ? toStored(editor.draft!, order) : "", order, rows.length);
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, useGrouping: false });
    const marked = editor.marked ?? [];
    const markedKeys = marked.map(({ row, place }) => cellKey(row, place));
    const markedSet = new Set([...markedKeys, ...selected ? fillDrag.rows.map(row => cellKey(row, selected.column)) : [], ...menu?.kind === "cells" ? menu.cells.map(({ row, place }) => cellKey(row, place)) : []]);
    /** Их буквы и номера подсвечены: видно, в каком столбце и у какого студента стоит выбранная ячейка. */
    const active = marked.length ? marked : selected ? [{ row: selected.row, place: selected.column }] : [];
    const activeColumns = new Set([...active.map(({ place }) => place), ...order.filter(place => rows.some((_, row) => used.has(cellKey(row, place))))]);
    const activeRows = new Set(active.map(({ row }) => row));
    const numbers = marked.flatMap(({ row, place }) => place === "name" ? [] : cellNumber(result(row, place).value) ?? []);
    const sum = numbers.reduce((total, number) => total + number, 0);
    const summary = marked.length === 0
        ? null
        : [
                t("home.table.marked.cells", { n: marked.length }),
                ...numbers.length ? [t("home.table.marked.sum", { n: format.format(sum) }), t("home.table.marked.average", { n: format.format(sum / numbers.length) })] : [],
            ].join(" · ");
    const title = (place: ColumnPlace) => typeof place === "number" ? columns[place] : initial.labels[place] ?? t(`home.table.${place}`);

    const openColumnMenu = (event: MouseEvent<HTMLElement>) => {
        const head = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-head]") : null;
        if (!head) return;
        const name = head.dataset.head!;
        event.preventDefault();
        setMenu({ kind: "column", place: name === "name" || name === "exam" || name === "total" ? name : Number(name), x: event.clientX, y: event.clientY, from: event.target instanceof Element ? event.target.closest("button") : null });
    };
    /** Меню относится к выделенным ячейкам, если нажали на одну из них, иначе к той, на которую нажали. */
    const openCellsMenu = (event: MouseEvent<HTMLElement>) => {
        const element = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-cell]") : null;
        const [row, column] = element?.dataset.cell?.split(":") ?? [];
        if (!element || !row) return;
        event.preventDefault();
        const place = column === "name" || column === "exam" || column === "total" ? column : Number(column);
        const inside = marked.some(cell => cell.row === Number(row) && cell.place === place);
        const field = inside ? null : element.querySelector("input");
        if (inside) editor.mark(marked);
        else field?.focus({ preventScroll: true });
        setMenu({ kind: "cells", cells: inside ? marked : [{ row: Number(row), place }], x: event.clientX, y: event.clientY, from: field });
    };
    const closeMenu = (chosen: boolean) => {
        const from = menu?.from;
        setMenu(null);
        // Поле запомнило бы прежнее содержимое и вернуло его после команды: фокус получает сама таблица
        const field = from instanceof HTMLInputElement;
        (chosen && field ? from.closest<HTMLElement>("[role=region]") : from)?.focus({ preventScroll: true });
    };
    const clipboard = useTableClipboard({
        order,
        rowCount: rows.length,
        textOf: ({ row, place }) => {
            if (place === "name") return rows[row].name;
            const { value, error: mistake } = result(row, place);
            return mistake ? FORMULA_ERRORS[mistake] : typeof value === "number" ? exact.format(value) : value ?? "";
        },
        onPaste: writeAll,
        onError: failed => setError(failed ? "clipboard" : null),
    });
    const tableMenu = () => {
        if (!menu) return null;
        const common = { key: `${menu.x}:${menu.y}`, at: menu, onClose: closeMenu };
        if (menu.kind === "cells") {
            const { cells } = menu;
            const editable = cells.filter(({ place }) => place !== "exam");
            const filled = editable.filter(({ place }) => place !== "name");
            const fills = canFill && (targets.length > 0 || cells.some(({ row, place }) => row === selected.row && place === selected.column));
            const { key, ...rest } = common;
            return (
                <CellsMenu
                    key={key}
                    {...rest}
                    label={t("home.table.menu.cells")}
                    onCopy={() => void clipboard.copy(cells)}
                    onPaste={editable.length ? () => void clipboard.paste(cells) : null}
                    onFill={fills ? fillSelected : null}
                    onlyMarked={targets.length > 0}
                    onClear={filled.length ? () => writeAll(Object.fromEntries(filled.map(({ row, place }) => [cellKey(row, place), null]))) : null}
                    onPaint={color => paintRange(cells.map(({ row, place }) => cellKey(row, place)), color)}
                />
            );
        }
        const { place } = menu;
        const index = place === "name" ? -1 : order.indexOf(place);
        const { key, ...rest } = common;
        return (
            <ColumnMenu
                key={key}
                {...rest}
                label={`${t("home.table.menu.column")}: ${place === "name" ? t("home.table.student") : title(place)}`}
                onSelect={() => editor.mark(rows.map((_, row) => ({ row, place })))}
                onRename={place === "name" ? null : () => setEditing(place)}
                onMoveLeft={place !== "name" && index > 0 ? () => move(place, index - 1) : null}
                onMoveRight={place !== "name" && index < order.length - 1 ? () => move(place, index + 2) : null}
                onResetWidth={widths.saved[place] === undefined ? null : () => widths.reset(place)}
                onDelete={typeof place === "number"
                    ? () => {
                            setRemoving(true);
                            setEditing(place);
                        }
                    : null}
            />
        );
    };

    const exported = (): ExportedTable => ({
        sheet: sheet || t("home.table.title"),
        student: t("home.table.student"),
        order,
        names: rows.map(({ name }) => name),
        title,
        cell: (row, place) => place === "exam" ? result(row, place).value ?? rows[row].exam ?? null : cellOf(row, place),
        result,
        colors,
        widths: widths.saved,
    });

    /** Баллы за экзамен из файла: они видны, пока на сайте нет оценки. */
    const fromFile = new Map(rows.flatMap(({ email, exam = null }) => email && cellNumber(exam) !== null ? [[email, format.format(cellNumber(exam)!)]] : []));

    const cellContent = ({ name, email }: TableRow, row: number, place: ColumnPlace) => {
        const grade = email ? grades.get(email) : undefined;
        const { value, error: mistake } = result(row, place);
        const number = cellNumber(value);
        const text = mistake ? FORMULA_ERRORS[mistake] : number === null ? String(value ?? "") : format.format(number);
        const explained = mistake && t(`home.table.formula.errors.${mistake}`);
        if (place === "exam") {
            if (!email && number !== null) return text;
            if (!email) return <span className={styles.muted}>{t(sheet ? "home.table.notLinked" : "home.grades.noEmail")}</span>;
            return (
                <GradeField
                    name={name}
                    grade={grade}
                    placeholder={text || undefined}
                    status={grades.status(email)}
                    disabled={false}
                    onSave={value => grades.save(email, value)}
                />
            );
        }
        return <EditCell cell={editor.cell(row, place, text)} label={`${name}, ${title(place)}`} error={explained} />;
    };

    return (
        <>
            <GradeList students={students} grades={grades} fromFile={fromFile} open={listOpen} onToggle={onListToggle} />
            {sheet && <UnknownStudents rows={rows} students={students} onLink={link} />}
            <Section
                id="table-rows"
                title={sheet || t("home.table.students")}
                action={(
                    <TableTools
                        state={saving.state}
                        name={examName}
                        imported={sheet !== ""}
                        table={exported}
                        onExportError={failed => setError(failed ? "export" : null)}
                        onAddColumn={() => setEditing("new")}
                        onReplace={async () => {
                            await saving.flush();
                            onReplace();
                        }}
                        onDelete={version.startsWith(ROSTER_VERSION) ? null : onDelete}
                    />
                )}
            >
                <ColorPalette
                    brush={brush}
                    summary={summary}
                    onChange={next => next && markedKeys.length ? paintRange(markedKeys, next) : setBrush(next)}
                />
                <FormError>
                    {saving.state === "failed"
                        ? (
                                <>
                                    {t("home.table.errors.unsaved")}
                                    {" "}
                                    <Button unstyled className={styles.retry} onClick={() => void saving.flush()}>{t("home.table.saving.retry")}</Button>
                                </>
                            )
                        : error && t(`home.table.errors.${error}`)}
                </FormError>
                <div className={styles.cells} data-cells>
                    {editor.hint && <FormulaHint id={hintId} hint={editor.hint} active={editor.active} onPick={editor.pickFunction} />}
                    <FormulaBar
                        name={selected && selected.column !== "name" ? cellName(order, selected.column, selected.row) : ""}
                        field={editor.bar}
                        parts={editor.barParts}
                        onFill={canFill ? fillSelected : null}
                        onlyMarked={canFill && targets.length > 0}
                    />
                    <div className={cn(styles.scroll, palette.colors)} tabIndex={0} role="region" aria-labelledby="table-rows">
                        <table ref={table} className={styles.table} style={widths.tableStyle} data-fixed={widths.fixed || undefined} data-grades>
                            <TableHead
                                order={order}
                                title={title}
                                styleOf={place => place === "name" ? widths.cellStyle(place) : pickStyle(place)}
                                isActive={place => activeColumns.has(place)}
                                drag={drag}
                                resize={widths.handlers}
                                onRename={setEditing}
                                onContextMenu={openColumnMenu}
                            />
                            <tbody {...editor.pick} onContextMenu={openCellsMenu} data-picking={editor.typing || marked.length > 0 || undefined}>
                                {rows.map((item, row) => (
                                    <tr key={row}>
                                        <td className={styles.rowNumber} data-active={activeRows.has(row) || undefined} aria-hidden>{row + 1}</td>
                                        <th scope="row" className={styles.person} data-cell={cellKey(row, "name")} data-marked={markedSet.has(cellKey(row, "name")) || undefined} {...fill(cellKey(row, "name"), "name")}>
                                            <EditCell cell={editor.cell(row, "name", item.name)} label={`${t("home.table.student")}: ${item.name}`} />
                                            {painter(cellKey(row, "name"), item.name)}
                                        </th>
                                        {order.map(place => (
                                            <td
                                                key={place}
                                                data-cell={cellKey(row, place)}
                                                data-ref={used.has(cellKey(row, place)) || undefined}
                                                data-marked={markedSet.has(cellKey(row, place)) || undefined}
                                                data-selected={(selected?.row === row && selected.column === place) || undefined}
                                                className={place === "total" ? styles.total : undefined}
                                                {...fill(cellKey(row, place), place)}
                                            >
                                                {cellContent(item, row, place)}
                                                {painter(cellKey(row, place), `${item.name}, ${title(place)}`)}
                                                {canFill && !brush && selected.row === row && selected.column === place && (
                                                    // С клавиатуры то же делает кнопка над таблицей
                                                    <Button
                                                        unstyled
                                                        tabIndex={-1}
                                                        className={styles.fillHandle}
                                                        aria-label={t("home.table.formula.drag")}
                                                        title={t("home.table.formula.drag")}
                                                        {...fillDrag.handlers(row)}
                                                    >
                                                        {null}
                                                    </Button>
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Section>
            {tableMenu()}
            {editing !== null && (
                <ColumnDialog
                    taken={columns.filter((_, index) => index !== editing)}
                    current={editing === "new" ? null : title(editing)}
                    deleting={removing}
                    onClose={() => {
                        setEditing(null);
                        setRemoving(false);
                    }}
                    onSave={name => reshape(() => editing === "new" ? addTableColumn(runId, version, name) : renameTableColumn(runId, version, editing, name))}
                    onDelete={typeof editing === "number" && isTableColumn(initial, editing) ? () => reshape(() => deleteTableColumn(runId, version, editing)) : null}
                    broken={typeof editing === "number" ? countBroken({ ...initial, rows, order }, editing) : 0}
                />
            )}
        </>
    );
}
