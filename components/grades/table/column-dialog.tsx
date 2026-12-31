"use client";

import { useId, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { MAX_COLUMN_NAME } from "@/utils/grades/grade-table";
import { isFreeName } from "@/utils/grades/table-columns";
import styles from "./grade-table.module.css";

type Props = {
    /** Названия остальных столбцов: повторять их нельзя. */
    taken: string[];
    /** Нынешнее название. null: создаётся новый столбец. */
    current: string | null;
    onClose: () => void;
    onSave: (name: string) => Promise<void>;
    /** null: столбец не удаляется, его добавляет сайт. */
    onDelete: (() => Promise<void>) | null;
    /** Сколько формул перестанут считаться без этого столбца. */
    broken: number;
    /** Окно открыли, чтобы удалить: название не показывается. */
    deleting?: boolean;
};

/** Окно столбца: название и удаление. */
export function ColumnDialog({ taken, current, onClose, onSave, onDelete, broken, deleting = false }: Props) {
    const { t } = useI18n();
    const id = useId();
    const [name, setName] = useState(current ?? "");
    const [error, setError] = useState<"columnName" | "column" | null>(null);
    /** Удаление сотрёт все значения: первое нажатие только спрашивает. */
    const [asking, setAsking] = useState(deleting);
    const [pending, startTransition] = useTransition();

    const run = (action: () => Promise<void>) => startTransition(async () => {
        setError(null);
        try {
            await action();
            onClose();
        }
        catch { setError("column"); }
    });
    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        const next = name.replace(/\s+/g, " ").trim();
        if (!next || !isFreeName(taken, next)) setError("columnName");
        else run(() => onSave(next));
    };

    return (
        <Dialog
            open
            onClose={onClose}
            pending={pending}
            tone={asking ? "danger" : undefined}
            title={t(asking ? "home.table.deleteColumn" : current === null ? "home.table.newColumn" : "home.table.editColumn")}
            description={asking ? [t("home.table.deleteColumnText"), broken > 0 && t("home.table.deleteColumnBroken", { n: broken })].filter(Boolean).join(" ") : undefined}
        >
            {asking && onDelete
                ? (
                        <>
                            <FormError>{error && t(`home.table.errors.${error}`)}</FormError>
                            <DialogActions>
                                <Button variant="tertiary" disabled={pending} onClick={() => deleting ? onClose() : setAsking(false)}>{t("common.cancel")}</Button>
                                <Button variant="danger" isPending={pending} onClick={() => run(onDelete)}>{t("home.table.delete")}</Button>
                            </DialogActions>
                        </>
                    )
                : (
                        <form className={styles.columnForm} onSubmit={submit} noValidate>
                            <div className={styles.columnName}>
                                <label className="field" htmlFor={id}>{t("home.table.columnName")}</label>
                                <input
                                    id={id}
                                    className="input"
                                    data-autofocus
                                    autoComplete="off"
                                    maxLength={MAX_COLUMN_NAME}
                                    placeholder={t("home.table.columnExample")}
                                    aria-invalid={error === "columnName" || undefined}
                                    disabled={pending}
                                    value={name}
                                    onChange={(event) => {
                                        setName(event.target.value);
                                        setError(null);
                                    }}
                                />
                            </div>
                            <FormError>{error && t(`home.table.errors.${error}`)}</FormError>
                            <DialogActions>
                                {onDelete && (
                                    <Button variant="danger-soft" disabled={pending} onClick={() => setAsking(true)}>
                                        <Trash2 size={16} aria-hidden />
                                        {t("home.table.delete")}
                                    </Button>
                                )}
                                <Button type="submit" variant="primary" isPending={pending}>{t(current === null ? "home.table.add" : "home.table.save")}</Button>
                            </DialogActions>
                        </form>
                    )}
        </Dialog>
    );
}
