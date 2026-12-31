import type { CSSProperties, MouseEvent } from "react";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import type { ColumnPlace } from "@/types/grade-table";
import { columnLetters } from "@/utils/grades/sheet-colors";
import type { useColumnDrag } from "./use-column-drag";
import type { WidthPlace, useColumnWidths } from "./use-column-widths";
import styles from "./grade-table.module.css";

type Props = {
    order: readonly ColumnPlace[];
    title: (place: ColumnPlace) => string;
    styleOf: (place: WidthPlace) => CSSProperties;
    /** В столбце стоит выбранная ячейка. */
    isActive: (place: ColumnPlace) => boolean;
    drag: ReturnType<typeof useColumnDrag>;
    /** Свойства правого края заголовка: за него меняют ширину. */
    resize: ReturnType<typeof useColumnWidths>["handlers"];
    onRename: (place: ColumnPlace) => void;
    onContextMenu: (event: MouseEvent<HTMLElement>) => void;
};

/** Шапка таблицы: буквы столбцов, как в Excel, и названия, за которые столбцы двигают. */
export function TableHead({ order, title, styleOf, isActive, drag, resize, onRename, onContextMenu }: Props) {
    const { t } = useI18n();
    const resizer = (place: WidthPlace, name: string) => (
        <Button
            unstyled
            className={styles.resize}
            aria-label={`${t("home.table.resize")}: ${name}`}
            title={t("home.table.resizeHint")}
            {...resize(place)}
        >
            {null}
        </Button>
    );

    return (
        <thead onContextMenu={onContextMenu}>
            <tr className={styles.letters} aria-hidden>
                <th className={styles.rowNumber} rowSpan={2} />
                <th className={styles.person} data-head="name" style={styleOf("name")} />
                {order.map((place, index) => <th key={place} data-head={place} style={styleOf(place)} data-active={isActive(place) || undefined}>{columnLetters(index)}</th>)}
            </tr>
            <tr>
                <th scope="col" className={styles.person} data-head="name" style={styleOf("name")}>
                    {t("home.table.student")}
                    {resizer("name", t("home.table.student"))}
                </th>
                {order.map((place, index) => (
                    <th
                        key={place}
                        scope="col"
                        data-place={place}
                        data-head={place}
                        style={styleOf(place)}
                        data-active={isActive(place) || undefined}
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
                            onClick={() => onRename(place)}
                        >
                            {title(place)}
                        </Button>
                        {resizer(place, title(place))}
                    </th>
                ))}
            </tr>
        </thead>
    );
}
