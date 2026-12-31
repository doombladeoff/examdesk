"use client";

import { ArrowDownToLine, ArrowLeft, ArrowRight, ClipboardPaste, Copy, Delete, MoveHorizontal, Pencil, Trash2, UnfoldVertical } from "lucide-react";
import { ContextMenu, type ContextAction } from "@/components/ui/overlay/context-menu";
import { useI18n } from "@/i18n/client";
import type { CellRef } from "@/utils/grades/formula";
import { Swatches, type Brush } from "./color-palette";
import type { WidthPlace } from "./use-column-widths";

/** Где открыли меню. from: элемент, на который вернётся фокус. */
type Opened = { x: number; y: number; from: HTMLElement | null };
export type TableMenuState = Opened & ({ kind: "column"; place: WidthPlace } | { kind: "cells"; cells: CellRef[] });

type Common = { at: Opened; label: string; onClose: (chosen: boolean) => void };

type ColumnProps = Common & {
    onSelect: () => void;
    /** null: действия для этого столбца нет. */
    onRename: (() => void) | null;
    onMoveLeft: (() => void) | null;
    onMoveRight: (() => void) | null;
    onResetWidth: (() => void) | null;
    onDelete: (() => void) | null;
};

const only = (items: (Omit<ContextAction, "onSelect"> & { onSelect: (() => void) | null })[]) =>
    items.filter((item): item is ContextAction => item.onSelect !== null);

export function ColumnMenu({ at, label, onClose, onSelect, onRename, onMoveLeft, onMoveRight, onResetWidth, onDelete }: ColumnProps) {
    const { t } = useI18n();
    return (
        <ContextMenu
            label={label}
            at={at}
            onClose={onClose}
            items={only([
                { icon: UnfoldVertical, label: t("home.table.menu.selectColumn"), onSelect },
                { icon: Pencil, label: t("home.table.menu.rename"), onSelect: onRename },
                { icon: ArrowLeft, label: t("home.table.menu.moveLeft"), onSelect: onMoveLeft },
                { icon: ArrowRight, label: t("home.table.menu.moveRight"), onSelect: onMoveRight },
                { icon: MoveHorizontal, label: t("home.table.menu.resetWidth"), onSelect: onResetWidth },
                { icon: Trash2, label: t("home.table.menu.deleteColumn"), danger: true, onSelect: onDelete },
            ])}
        />
    );
}

type CellsProps = Common & {
    onCopy: () => void;
    onPaste: (() => void) | null;
    onFill: (() => void) | null;
    /** Формула повторится только в выделенных ячейках. */
    onlyMarked: boolean;
    onClear: (() => void) | null;
    onPaint: (color: Brush) => void;
};

export function CellsMenu({ at, label, onClose, onCopy, onPaste, onFill, onlyMarked, onClear, onPaint }: CellsProps) {
    const { t } = useI18n();
    return (
        <ContextMenu
            label={label}
            at={at}
            onClose={onClose}
            items={only([
                { icon: Copy, label: t("home.table.menu.copy"), onSelect: onCopy },
                { icon: ClipboardPaste, label: t("home.table.menu.paste"), onSelect: onPaste },
                { icon: ArrowDownToLine, label: t(onlyMarked ? "home.table.formula.fillMarked" : "home.table.formula.fill"), onSelect: onFill },
                { icon: Delete, label: t("home.table.menu.clear"), onSelect: onClear },
            ])}
        >
            <Swatches
                inMenu
                brush={null}
                onPick={(color) => {
                    onClose(true);
                    onPaint(color);
                }}
            />
        </ContextMenu>
    );
}
