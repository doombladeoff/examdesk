"use client";

import { useId, useState, type CSSProperties } from "react";
import { FlaskConical, GripVertical, Plus, Trash2, Upload } from "lucide-react";
import { ExcelEditor, type OpenedFile } from "@/components/grades/excel-editor";
import { GradeField } from "@/components/grades/grade-field";
import { useGrades, type RunGrades } from "@/components/grades/use-grades";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { Select } from "@/components/ui/forms/select";
import { Section } from "@/components/ui/layout/section";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { Dialog } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { addTableColumn, deleteGradeTable, deleteTableColumn, linkTableStudent, renameTableColumn, setCellColors, setColumnWidths, setTableCells } from "@/lib/actions/grade-tables";
import type { CellColor, ColumnPlace, GradeTable as Table, TableCell, TableRow } from "@/types/grade-table";
import { cn } from "@/utils/styles/cn";
import { applyColors, cellKey, isPaletteColor } from "@/utils/grades/cell-colors";
import { exportTable, type ExportedTable } from "@/utils/grades/export-table";
import { LOST, cellName, evaluateTable, isFormula, keepRanges, referencedCells, shiftRows, toShown, toStored, type FormulaError } from "@/utils/grades/formula";
import { cellNumber, totalCell } from "@/utils/grades/grade-table";
import { columnLetters, textOnFill } from "@/utils/grades/sheet-colors";
import { ROSTER_VERSION, isOwnColumn, moveColumn } from "@/utils/grades/table-columns";
import { ColorPalette, type Brush } from "./color-palette";
import { ColumnDialog } from "./column-dialog";
import { EditCell } from "./edit-cell";
import { ExportButton } from "./export-button";
import { ImportTable, type TableStudent } from "./import-table";
import { FormulaHint } from "./formula-hint";
import { FormulaBar } from "./formula-bar";
import { useCellEditor, type CellColumn } from "./use-cell-editor";
import { useColumnDrag } from "./use-column-drag";
import { useColumnWidths, type WidthPlace } from "./use-column-widths";
import { useDelayedSave } from "./use-delayed-save";
import { GradeList } from "./grade-list";
import palette from "./cell-colors.module.css";
import styles from "./grade-table.module.css";

type Props = {
    table: Table | null;
    /** Название экзамена: им называется файл при экспорте. */
    name: string;
    /** Таблица из одних студентов: видна, пока файл не загружен. */
    roster: Table;
    students: TableStudent[];
    grades: RunGrades;
};

/** Что видно в ячейке вместо результата, как в Excel. */
const FORMULA_ERRORS = { syntax: "#ERROR!", ref: LOST, cycle: "#CYCLE!", zero: "#DIV/0!" } satisfies Record<FormulaError, string>;

/** Ведомость проведения: студенты, столбцы из файла и свои, оценка за экзамен и общий балл. */
export function GradeTable({ table: loaded, name, roster, students, grades }: Props) {
    const { t } = useI18n();
    const [table, setTable] = useState(loaded ?? roster);
    const [replacing, setReplacing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const { runId } = grades.run;
    // Живут здесь, а не в таблице: она создаётся заново вместе с новым набором столбцов
    const runGrades = useGrades(grades);

    /** Копия таблицы, открытая в пробном редакторе. Живёт здесь, чтобы не пропасть при смене столбцов. */
    const [opened, setOpened] = useState<OpenedFile | null>(null);

    const accept = (next: Table) => {
        setTable(next);
        setReplacing(false);
    };

    return (
        <>
            <LoadedTable
                key={table.version}
                name={name}
                runId={runId}
                initial={table}
                students={students}
                grades={runGrades}
                onChange={setTable}
                onReplace={() => setReplacing(true)}
                onDelete={() => setDeleting(true)}
                onEdit={opened ? null : data => setOpened({ name, data })}
            />
            {opened && <ExcelEditor initial={opened} onClose={() => setOpened(null)} />}
            <Dialog wide open={replacing} onClose={() => setReplacing(false)} title={t(table.sheet ? "home.table.replace" : "home.table.import")} description={table.sheet ? t("home.table.replaceText") : undefined}>
                {replacing && <ImportTable runId={runId} students={students} onSaved={accept} />}
            </Dialog>
            <ConfirmDialog
                danger
                open={deleting}
                onClose={() => setDeleting(false)}
                icon={Trash2}
                label={t("home.table.delete")}
                title={t("home.table.deleteTitle")}
                description={t("home.table.deleteText")}
                error={t("home.table.errors.delete")}
                action={async () => {
                    await deleteGradeTable(runId, table.version);
                    setDeleting(false);
                    setTable(roster);
                }}
            />
        </>
    );
}

type LoadedProps = {
    name: string;
    runId: string;
    initial: Table;
    students: TableStudent[];
    grades: ReturnType<typeof useGrades>;
    /** Набор столбцов изменился. */
    onChange: (table: Table) => void;
    onReplace: () => void;
    onDelete: () => void;
    /** Открыть копию в редакторе Excel. null: он уже открыт. */
    onEdit: ((data: ArrayBuffer) => void) | null;
};

function LoadedTable({ name: examName, runId, initial, students, grades, onChange, onReplace, onDelete, onEdit }: LoadedProps) {
    const { t, locale } = useI18n();
    const hintId = useId();
    const { version, sheet, columns, weights } = initial;
    const [rows, setRows] = useState(initial.rows);
    const [colors, setColors] = useState(initial.colors);
    const [order, setOrder] = useState(initial.order);
    const [error, setError] = useState<"colors" | "cells" | "widths" | "link" | "export" | null>(null);
    /** Столбец, для которого открыто окно. */
    const [editing, setEditing] = useState<ColumnPlace | "new" | null>(null);

    /** Чем красят ячейки. null: таблица работает как обычно. */
    const [brush, setBrush] = useState<Brush | null>(null);
    const attempt = async (kind: "colors" | "cells" | "widths", save: Promise<void>) => {
        try {
            await save;
            setError(null);
        }
        catch { setError(kind); }
    };
    const saveColors = useDelayedSave<Record<string, CellColor | null>>(changes => attempt("colors", setCellColors(runId, version, changes)));
    const saveCells = useDelayedSave<{ cells: Record<string, string | null>; order?: ColumnPlace[] }>(changes => attempt("cells", setTableCells(runId, version, changes.cells, changes.order)));
    const saveWidths = useDelayedSave<Record<string, number | null>>(changes => attempt("widths", setColumnWidths(runId, version, changes)));
    const widths = useColumnWidths(initial.widths, order, (place, width) => saveWidths.schedule(changes => ({ ...changes, [place]: width })));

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
        saveCells.schedule(changes => ({ cells: { ...changes?.cells, ...values }, order: nextOrder ?? changes?.order }));
    };
    const drag = useColumnDrag(order, (place, to) => {
        const next = moveColumn(order, place, to);
        if (next.every((item, index) => item === order[index])) return;
        setOrder(next);
        writeAll(Object.fromEntries(rows.flatMap(({ cells, total = null }, row) => [...cells.entries(), ["total", total] as const].flatMap(([column, cell]) => {
            const kept = isFormula(cell) ? keepRanges(cell, order, next) : cell;
            return kept === cell ? [] : [[cellKey(row, column), String(kept)]];
        }))), next);
    });

    const exact = new Intl.NumberFormat(locale, { maximumFractionDigits: 6, useGrouping: false });
    const cellOf = (row: number, column: number | "total"): TableCell => column === "total" ? totalCell({ rows, weights }, row) : rows[row].cells[column];
    const source = (row: number, column: CellColumn) => {
        if (column === "name") return rows[row].name;
        const cell = cellOf(row, column);
        if (isFormula(cell)) return toShown(cell, order);
        return typeof cell === "number" ? exact.format(cell) : cell ?? "";
    };
    const editor = useCellEditor({ order, source, onWrite: (row, column, value) => writeAll({ [cellKey(row, column)]: value }) });

    /** Формула выбранной ячейки: её можно повторить у остальных студентов. */
    const { selected } = editor;
    const chosen = selected && selected.column !== "name" ? cellOf(selected.row, selected.column) : null;
    const canFill = selected !== null && (editor.typing || isFormula(chosen));
    /** Как протянуть формулу вниз в Excel. Введённые вручную значения остаются. */
    const fillColumn = () => {
        if (!selected || !isFormula(chosen)) return;
        const { row: from, column } = selected;
        if (column === "name") return;
        writeAll(Object.fromEntries(rows.flatMap((_, row) => {
            const cell = cellOf(row, column);
            return row !== from && (cell === null || isFormula(cell)) ? [[cellKey(row, column), shiftRows(chosen, row - from)]] : [];
        })));
    };
    /** Меняет набор столбцов. Сначала уходит всё введённое: потом у таблицы будет другая version. */
    const reshape = async (action: () => Promise<Table>) => {
        await Promise.all([saveColors.flush(), saveCells.flush(), saveWidths.flush()]);
        onChange(await action());
    };

    /** Красит выделенные ячейки. Если все они уже этого цвета, цвет убирается. */
    const paintRange = (keys: string[], picked: Brush) => {
        const color = picked === "none" || keys.every(key => colors[key] === picked) ? null : picked;
        const changes = Object.fromEntries(keys.map(key => [key, color]));
        setColors(known => applyColors(known, changes));
        saveColors.schedule(known => ({ ...known, ...changes }));
    };
    const paint = (key: string) => {
        // Повторное нажатие тем же цветом его убирает
        const color = brush === "none" || colors[key] === brush ? null : brush;
        setColors(known => applyColors(known, { [key]: color }));
        saveColors.schedule(changes => ({ ...changes, [key]: color }));
    };
    /** Свой цвет выделения у каждого столбца. Золотой угол: соседние столбцы не похожи, а оттенки не повторяются. */
    const pickStyle = (place: ColumnPlace) => ({ ...widths.cellStyle(place), "--pick-hue": Math.round((255 + order.indexOf(place) * 137.5) % 360) }) as CSSProperties;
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

    /** Правый край заголовка: за него меняют ширину. */
    const resizer = (place: WidthPlace, name: string) => (
        <Button
            unstyled
            className={styles.resize}
            aria-label={`${t("home.table.resize")}: ${name}`}
            title={t("home.table.resizeHint")}
            {...widths.handlers(place)}
        >
            {null}
        </Button>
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
    const linked = new Set(rows.flatMap(row => row.email ?? []));
    const free = students.filter(student => student.email && !linked.has(student.email));
    const unknown = rows.flatMap((row, index) => row.email ? [] : [{ ...row, index }]);
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, useGrouping: false });
    const marked = editor.marked ?? [];
    const markedKeys = marked.map(({ row, place }) => cellKey(row, place));
    const markedSet = new Set(markedKeys);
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
    const openEditor = async () => {
        try {
            onEdit?.(await (await exportTable(exported())).arrayBuffer());
            setError(null);
        }
        catch { setError("export"); }
    };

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
            <GradeList students={students} grades={grades} fromFile={fromFile} />
            {sheet && unknown.length > 0 && (
                <Section id="table-unknown" title={t("home.table.unknown", { n: unknown.length })}>
                    <div className={styles.panel}>
                        <p className={styles.hint}>{t("home.table.unknownText")}</p>
                        <div className={styles.unknown}>
                            {unknown.map(({ name, index }) => (
                                <Select
                                    key={index}
                                    label={name}
                                    value=""
                                    options={[
                                        { value: "", label: t("home.table.choose") },
                                        ...free.map(student => ({ value: student.email, label: [student.name || student.email, student.group].filter(Boolean).join(" · ") })),
                                    ]}
                                    search={{ placeholder: t("home.live.search"), empty: t("home.live.nobody") }}
                                    onChange={email => link(index, email)}
                                />
                            ))}
                        </div>
                    </div>
                </Section>
            )}
            <Section
                id="table-rows"
                title={sheet || t("home.table.students")}
                action={(
                    <div className={styles.actions}>
                        <Button variant="secondary" size="sm" onClick={() => setEditing("new")}>
                            <Plus size={16} aria-hidden />
                            {t("home.table.addColumn")}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={onReplace}>
                            <Upload size={16} aria-hidden />
                            {t(sheet ? "home.table.replace" : "home.table.import")}
                        </Button>
                        <ExportButton
                            name={examName}
                            table={exported}
                            onError={failed => setError(failed ? "export" : null)}
                        />
                        <Button variant="secondary" size="sm" disabled={!onEdit} onClick={openEditor}>
                            <FlaskConical size={16} aria-hidden />
                            {t("home.table.editor.title")}
                        </Button>
                        {!version.startsWith(ROSTER_VERSION) && (
                            <Button variant="danger-soft" size="sm" onClick={onDelete}>
                                <Trash2 size={16} aria-hidden />
                                {t("home.table.delete")}
                            </Button>
                        )}
                    </div>
                )}
            >
                <ColorPalette
                    brush={brush}
                    summary={summary}
                    onChange={next => next && markedKeys.length ? paintRange(markedKeys, next) : setBrush(next)}
                />
                <FormError>{error && t(`home.table.errors.${error}`)}</FormError>
                <div className={styles.cells} data-cells>
                    {editor.hint && <FormulaHint id={hintId} hint={editor.hint} active={editor.active} onPick={editor.pickFunction} />}
                    <FormulaBar
                        name={selected && selected.column !== "name" ? cellName(order, selected.column, selected.row) : ""}
                        field={editor.bar}
                        onFill={canFill ? fillColumn : null}
                    />
                    <div className={cn(styles.scroll, palette.colors)} tabIndex={0} role="region" aria-labelledby="table-rows">
                        <table className={styles.table} style={widths.tableStyle} data-fixed={widths.fixed || undefined} data-grades>
                            <thead>
                                <tr className={styles.letters} aria-hidden>
                                    <th className={styles.person} style={widths.cellStyle("name")} />
                                    {order.map((place, index) => <th key={place} style={pickStyle(place)} data-active={activeColumns.has(place) || undefined}>{columnLetters(index)}</th>)}
                                </tr>
                                <tr>
                                    <th scope="col" className={styles.person} style={widths.cellStyle("name")}>
                                        {t("home.table.student")}
                                        {resizer("name", t("home.table.student"))}
                                    </th>
                                    {order.map((place, index) => (
                                        <th
                                            key={place}
                                            scope="col"
                                            data-place={place}
                                            style={pickStyle(place)}
                                            data-active={activeColumns.has(place) || undefined}
                                            data-dragged={drag.dragged === place || undefined}
                                            data-drop={drag.dropSide(index)}
                                        >
                                            <Button
                                                unstyled
                                                className={styles.grip}
                                                aria-label={`${t("home.table.move")}: ${title(place)}`}
                                                title={t("home.table.move")}
                                                {...drag.handlers(place)}
                                            >
                                                <GripVertical size={16} aria-hidden />
                                            </Button>
                                            <Button
                                                unstyled
                                                className={styles.rename}
                                                aria-label={`${t("home.table.editColumn")}: ${title(place)}`}
                                                title={t("home.table.editColumn")}
                                                onClick={() => setEditing(place)}
                                            >
                                                {title(place)}
                                            </Button>
                                            {resizer(place, title(place))}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody {...editor.pick} data-picking={editor.typing || marked.length > 0 || undefined}>
                                {rows.map((item, row) => (
                                    <tr key={row}>
                                        <th scope="row" className={styles.person} data-cell={cellKey(row, "name")} data-marked={markedSet.has(cellKey(row, "name")) || undefined} {...fill(cellKey(row, "name"), "name")}>
                                            <span className={styles.rowNumber} data-active={activeRows.has(row) || undefined} aria-hidden>{row + 1}</span>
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
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Section>
            {editing !== null && (
                <ColumnDialog
                    taken={columns.filter((_, index) => index !== editing)}
                    current={editing === "new" ? null : title(editing)}
                    onClose={() => setEditing(null)}
                    onSave={name => reshape(() => editing === "new" ? addTableColumn(runId, version, name) : renameTableColumn(runId, version, editing, name))}
                    onDelete={typeof editing === "number" && isOwnColumn(initial, editing) ? () => reshape(() => deleteTableColumn(runId, version, editing)) : null}
                />
            )}
        </>
    );
}
