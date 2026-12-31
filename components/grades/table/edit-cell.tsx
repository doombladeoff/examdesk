import type { useCellEditor } from "./use-cell-editor";
import { FormulaText } from "./formula-text";
import { MAX_TABLE_TEXT } from "@/utils/grades/grade-table";
import styles from "./grade-table.module.css";

type Props = {
    cell: ReturnType<ReturnType<typeof useCellEditor>["cell"]>;
    label: string;
    /** Что не так с формулой. */
    error?: string;
};

/** Ячейка выглядит как текст, а поле лежит поверх и появляется при вводе. */
export function EditCell({ cell: { before, parts, input }, label, error }: Props) {
    const isName = input["data-column"] === "name";
    return (
        <>
            <span className={isName ? undefined : styles.note} title={isName ? undefined : error ?? before} data-error={error ? "" : undefined} aria-hidden>
                {before || "\u00a0"}
            </span>
            <input
                {...input}
                className={styles.edit}
                type="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={MAX_TABLE_TEXT}
                aria-label={error ? `${label}. ${error}` : label}
                title={error}
                data-error={error ? "" : undefined}
            />
            <FormulaText parts={parts} className={styles.editText} />
        </>
    );
}
