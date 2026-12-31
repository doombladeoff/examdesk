"use client";

import { useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import { FUNCTION_NAMES, type FunctionName } from "@/utils/grades/formula";
import type { FormulaHint as Hint } from "@/utils/grades/formula-hints";
import styles from "./formula-hint.module.css";

const GAP = 6;

type Props = {
    id: string;
    hint: Hint;
    /** Строка списка, которую вставит Enter или Tab. */
    active: number;
    onPick: (name: FunctionName) => void;
};

/** Подсказка у поля, в котором вводят формулу. Нажатия, кроме списка функций, проходят сквозь неё к ячейкам. */
export function FormulaHint({ id, hint, active, onPick }: Props) {
    const { t } = useI18n();
    const box = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const place = () => {
            const field = document.activeElement;
            const root = box.current?.offsetParent;
            if (!box.current || !root || !(field instanceof HTMLInputElement)) return;
            const [at, around] = [field.getBoundingClientRect(), root.getBoundingClientRect()];
            const { offsetWidth: width, offsetHeight: height } = box.current;
            // Над строкой формул подсказка не закрывает таблицу, а у ячейки встаёт туда, где есть место
            const above = field.dataset.formulaBar !== undefined || at.bottom + GAP + height > window.innerHeight;
            const left = Math.max(0, Math.min(at.left - around.left, around.width - width));
            box.current.style.translate = `${left}px ${above ? at.top - around.top - GAP - height : at.bottom - around.top + GAP}px`;
        };
        place();
        window.addEventListener("scroll", place, true);
        window.addEventListener("resize", place);
        return () => {
            window.removeEventListener("scroll", place, true);
            window.removeEventListener("resize", place);
        };
    });

    if (hint.kind === "functions") {
        return (
            <div ref={box} id={id} className={styles.hint} data-list role="listbox" aria-label={t("home.table.formula.functions")}>
                {hint.names.map((name, index) => (
                    <Button
                        key={name}
                        unstyled
                        id={`${id}-${index}`}
                        className={styles.option}
                        role="option"
                        tabIndex={-1}
                        aria-selected={index === active}
                        // Поле не теряет фокус: ввод формулы продолжается
                        onMouseDown={event => event.preventDefault()}
                        onClick={() => onPick(name)}
                    >
                        <strong>{name}</strong>
                        <span>{t(`home.table.formula.about.${name}.text`)}</span>
                    </Button>
                ))}
            </div>
        );
    }
    if (hint.kind === "start") {
        return (
            <div ref={box} id={id} className={styles.hint} role="status">
                <p>{t("home.table.formula.start")}</p>
                <p className={styles.muted}>{FUNCTION_NAMES.join(", ")}</p>
            </div>
        );
    }
    const values = t(`home.table.formula.about.${hint.name}.values`).split("; ");
    const current = Math.min(hint.index, values.length - 1);
    return (
        <div ref={box} id={id} className={styles.hint} role="status">
            <p>
                {`${hint.name}(`}
                {values.map((value, index) => (
                    <span key={index}>
                        {index > 0 && "; "}
                        {index === current ? <strong>{value}</strong> : value}
                    </span>
                ))}
                )
            </p>
            <p className={styles.muted}>{t(`home.table.formula.about.${hint.name}.text`)}</p>
        </div>
    );
}
