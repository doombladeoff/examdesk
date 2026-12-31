"use client";

import type { XlsxCellStyleInput, XlsxViewerController } from "@extend-ai/react-xlsx";
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    AlignVerticalJustifyCenter,
    AlignVerticalJustifyEnd,
    AlignVerticalJustifyStart,
    Baseline,
    Bold,
    Grid2x2,
    Italic,
    PaintBucket,
    PanelsTopLeft,
    Redo2,
    Strikethrough,
    TableCellsMerge,
    Underline,
    Undo2,
    WrapText,
    ZoomIn,
    ZoomOut,
    type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import { NUMBER_FORMATS, borderPatches, numberStyle, readFormat, rgb, type BorderKind, type NumberFormat } from "@/utils/grades/excel-style";
import { ColorChoice } from "./color-choice";
import { ToolItem, ToolMenu } from "./tool-menu";
import styles from "./excel-editor.module.css";

const FONTS = ["Calibri", "Arial", "Times New Roman", "Courier New", "Aptos"];
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];
const BORDERS: BorderKind[] = ["all", "outside", "bottom", "top", "left", "right", "none"];
const FONT_STYLES = [["bold", Bold], ["italic", Italic], ["underline", Underline], ["strikethrough", Strikethrough]] as const;
const HORIZONTAL = [["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const;
const VERTICAL = [["top", AlignVerticalJustifyStart], ["center", AlignVerticalJustifyCenter], ["bottom", AlignVerticalJustifyEnd]] as const;

/** Панель оформления: действует на выделенные ячейки, как в Excel. */
export function FormatToolbar({ controller }: { controller: XlsxViewerController }) {
    const { t } = useI18n();
    const { activeCell, selection, selectionRanges, readOnly, activeSheet } = controller;
    const ranges = selectionRanges.length ? selectionRanges : selection ? [selection] : activeCell ? [{ start: activeCell, end: activeCell }] : [];
    const locked = readOnly || ranges.length === 0;
    // Лист меняется на месте, без нового объекта: стиль читается при каждой отрисовке
    const format = readFormat(activeCell && controller.getActiveWorksheet()?.getCellStyleAt(activeCell.row, activeCell.col));
    const apply = (style: XlsxCellStyleInput) => ranges.forEach(range => controller.setRangeStyle(range, style));
    const tool = (label: string, Icon: LucideIcon, onClick: () => void, { pressed, disabled = locked }: { pressed?: boolean; disabled?: boolean } = {}) => (
        <Button key={label} unstyled className={styles.tool} aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
            <Icon size={18} aria-hidden />
        </Button>
    );
    const zoom = Math.round(controller.zoomScale);

    return (
        <div className={styles.tools} role="toolbar" aria-label={t("home.table.editor.tools.title")}>
            <div className={styles.group}>
                {tool(t("home.table.editor.menu.undo"), Undo2, controller.undo, { disabled: !controller.canUndo })}
                {tool(t("home.table.editor.menu.redo"), Redo2, controller.redo, { disabled: !controller.canRedo })}
            </div>
            <div className={styles.group}>
                <ToolMenu wide label={t("home.table.editor.tools.font")} icon={<span>{format.font}</span>} disabled={locked}>
                    {close => FONTS.map(name => (
                        <ToolItem
                            key={name}
                            checked={name === format.font}
                            onClick={() => {
                                apply({ font: { name } });
                                close();
                            }}
                        >
                            <span style={{ fontFamily: name }}>{name}</span>
                        </ToolItem>
                    ))}
                </ToolMenu>
                <ToolMenu label={t("home.table.editor.tools.size")} icon={<span className={styles.size}>{format.size}</span>} disabled={locked}>
                    {close => SIZES.map(size => (
                        <ToolItem
                            key={size}
                            checked={size === format.size}
                            onClick={() => {
                                apply({ font: { size } });
                                close();
                            }}
                        >
                            {size}
                        </ToolItem>
                    ))}
                </ToolMenu>
            </div>
            <div className={styles.group}>
                {FONT_STYLES.map(([key, Icon]) => tool(
                    t(`home.table.editor.tools.${key}`),
                    Icon,
                    () => apply({ font: key === "underline" ? { underline: format.underline ? "none" : "single" } : { [key]: !format[key] } }),
                    { pressed: format[key] },
                ))}
            </div>
            <div className={styles.group}>
                <ToolMenu label={t("home.table.editor.tools.textColor")} icon={<Baseline size={18} aria-hidden />} disabled={locked}>
                    {close => (
                        <ColorChoice
                            clear={t("home.table.editor.tools.autoColor")}
                            onPick={(color) => {
                                apply({ font: { color: color ? rgb(color) : { colorType: "auto" } } });
                                close();
                            }}
                        />
                    )}
                </ToolMenu>
                <ToolMenu label={t("home.table.editor.tools.fill")} icon={<PaintBucket size={18} aria-hidden />} disabled={locked}>
                    {close => (
                        <ColorChoice
                            clear={t("home.table.editor.tools.noFill")}
                            onPick={(color) => {
                                apply({ fill: color ? { fillType: "solid", color: rgb(color) } : { fillType: "none" } });
                                close();
                            }}
                        />
                    )}
                </ToolMenu>
                <ToolMenu label={t("home.table.editor.tools.borders")} icon={<Grid2x2 size={18} aria-hidden />} disabled={locked}>
                    {close => BORDERS.map(kind => (
                        <ToolItem
                            key={kind}
                            onClick={() => {
                                ranges.flatMap(range => borderPatches(range, kind)).forEach(({ range, style }) => controller.setRangeStyle(range, style));
                                close();
                            }}
                        >
                            {t(`home.table.editor.tools.border.${kind}`)}
                        </ToolItem>
                    ))}
                </ToolMenu>
            </div>
            <div className={styles.group}>
                {HORIZONTAL.map(([horizontal, Icon]) => tool(t(`home.table.editor.tools.horizontal.${horizontal}`), Icon, () => apply({ alignment: { horizontal } }), { pressed: format.horizontal === horizontal }))}
            </div>
            <div className={styles.group}>
                {VERTICAL.map(([vertical, Icon]) => tool(t(`home.table.editor.tools.vertical.${vertical}`), Icon, () => apply({ alignment: { vertical } }), { pressed: format.vertical === vertical }))}
                {tool(t("home.table.editor.tools.wrap"), WrapText, () => apply({ alignment: { wrapText: !format.wrap } }), { pressed: format.wrap })}
            </div>
            <div className={styles.group}>
                <ToolMenu
                    wide
                    label={t("home.table.editor.tools.number")}
                    icon={<span>{t(`home.table.editor.tools.formats.${format.number ?? "custom"}`)}</span>}
                    disabled={locked}
                >
                    {close => (Object.keys(NUMBER_FORMATS) as NumberFormat[]).map(key => (
                        <ToolItem
                            key={key}
                            checked={key === format.number}
                            onClick={() => {
                                apply(numberStyle(key));
                                close();
                            }}
                        >
                            {t(`home.table.editor.tools.formats.${key}`)}
                        </ToolItem>
                    ))}
                </ToolMenu>
                <ToolMenu label={t("home.table.editor.tools.merge")} icon={<TableCellsMerge size={18} aria-hidden />} disabled={locked}>
                    {(close) => {
                        const item = (key: "mergeAndCenter" | "mergeAcross" | "mergeCells" | "unmergeCells", action: () => void) => (
                            <ToolItem
                                onClick={() => {
                                    action();
                                    close();
                                }}
                            >
                                {t(`home.table.editor.menu.${key}`)}
                            </ToolItem>
                        );
                        return (
                            <>
                                {item("mergeAndCenter", () => controller.mergeSelection("center"))}
                                {item("mergeAcross", () => controller.mergeSelection("across"))}
                                {item("mergeCells", () => controller.mergeSelection("cells"))}
                                {item("unmergeCells", controller.unmergeSelection)}
                            </>
                        );
                    }}
                </ToolMenu>
                <ToolMenu label={t("home.table.editor.tools.view")} icon={<PanelsTopLeft size={18} aria-hidden />} disabled={readOnly || !activeSheet}>
                    {(close) => {
                        const item = (key: "freeze" | "freezeRow" | "freezeColumn" | "unfreeze" | "hideRows" | "hideColumns" | "showRows" | "showColumns", action: () => void, enabled = true) => (
                            <ToolItem
                                disabled={!enabled}
                                onClick={() => {
                                    action();
                                    close();
                                }}
                            >
                                {t(`home.table.editor.tools.${key}`)}
                            </ToolItem>
                        );
                        return (
                            <>
                                {item("freeze", () => controller.freezePanes(), controller.canFreezePanes)}
                                {item("freezeRow", () => controller.freezePanes({ row: 1, col: 0 }))}
                                {item("freezeColumn", () => controller.freezePanes({ row: 0, col: 1 }))}
                                {item("unfreeze", controller.unfreezePanes, controller.frozenPanes !== null)}
                                {item("hideRows", () => controller.hideRows(), !locked)}
                                {item("hideColumns", () => controller.hideColumns(), !locked)}
                                {item("showRows", () => controller.unhideRows(), !!activeSheet?.hiddenRows?.length)}
                                {item("showColumns", () => controller.unhideColumns(), !!activeSheet?.hiddenCols?.length)}
                            </>
                        );
                    }}
                </ToolMenu>
            </div>
            <div className={styles.group}>
                {tool(t("home.table.editor.tools.zoomOut"), ZoomOut, controller.zoomOut, { disabled: !controller.canZoomOut })}
                <Button unstyled className={styles.tool} title={t("home.table.editor.tools.zoomReset")} aria-label={`${t("home.table.editor.tools.zoomReset")}: ${zoom}%`} onClick={controller.resetZoom}>
                    <span className={styles.zoom}>{`${zoom}%`}</span>
                </Button>
                {tool(t("home.table.editor.tools.zoomIn"), ZoomIn, controller.zoomIn, { disabled: !controller.canZoomIn })}
            </div>
        </div>
    );
}
