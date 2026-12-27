"use client";

import { useId, useRef, useState, useTransition, type CSSProperties } from "react";
import { Pencil, Save, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { updateGroup } from "@/lib/actions/groups";
import type { StudentGroup } from "@/types/group";
import { groupToAnswers, isValidGroupName } from "@/utils/groups/groups";
import { MAX_GROUP_STUDENTS, MAX_STUDENT_GROUP, findStudentRowError } from "@/utils/validation/exam-validation";
import styles from "./groups.module.css";

/** Кнопка и окно правки группы: название, состав и данные студентов. */
export function EditGroup({ group }: { group: StudentGroup }) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);

    return (
        <>
            <Button
                variant="ghost"
                isIconOnly
                aria-label={`${t("students.groups.edit.title")}: ${group.name}`}
                title={t("students.groups.edit.title")}
                onClick={() => setOpen(true)}
            >
                <Pencil size={18} aria-hidden />
            </Button>
            <Dialog
                wide
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                title={t("students.groups.edit.title")}
                description={t("students.groups.edit.hint")}
            >
                {open && <EditForm group={group} onPending={setPending} onClose={() => setOpen(false)} />}
            </Dialog>
        </>
    );
}

type Row = { key: number; name: string; email: string; group: string };
type Problem = { kind: "name" | "nameTaken" | "empty" | "changed" | "save" } | { kind: "email" | "duplicate" | "student"; key: number };

const isBlank = (row: Row) => !row.name.trim() && !row.email.trim();

function EditForm({ group, onPending, onClose }: { group: StudentGroup; onPending: (pending: boolean) => void; onClose: () => void }) {
    const { t, plural } = useI18n();
    const id = useId();
    // Правим то, что было при открытии: обновление страницы не меняет ни строки, ни версию
    const [version] = useState(group.version);
    const [initialCount] = useState(group.students.length);
    const [name, setName] = useState(group.name);
    const [rows, setRows] = useState<Row[]>(() => group.students.map(({ name, email, group = "" }, key) => ({ key, name, email, group })));
    const [grouped] = useState(() => group.students.some(student => student.group));
    const nextKey = useRef(group.students.length);
    const [problem, setProblem] = useState<Problem | null>(null);
    const [pending, startTransition] = useTransition();
    const badKey = problem && "key" in problem ? problem.key : null;

    const change = (key: number, patch: Partial<Row>) => {
        setRows(prev => prev.map(row => row.key === key ? { ...row, ...patch } : row));
        setProblem(null);
    };
    const remove = (key: number) => {
        setRows(prev => prev.filter(row => row.key !== key));
        setProblem(null);
    };
    const add = () => {
        const key = nextKey.current++;
        setRows(prev => [...prev, { key, name: "", email: "", group: "" }]);
        setProblem(null);
    };

    /** Пустые новые строки не считаются. */
    const filled = rows.filter(row => !isBlank(row));
    const findProblem = (): Problem | null => {
        if (!isValidGroupName(name)) return { kind: "name" };
        if (!filled.length) return { kind: "empty" };
        const error = findStudentRowError(groupToAnswers({ name, students: filled }));
        if (!error) return null;
        const { key } = filled[error.index];
        return { kind: error.reason === "email" || error.reason === "duplicate" ? error.reason : "student", key };
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        const found = findProblem();
        setProblem(found);
        if (found) {
            if ("key" in found) document.getElementById(`${id}-${found.key}`)?.scrollIntoView({ block: "nearest" });
            return;
        }
        startTransition(async () => {
            onPending(true);
            try {
                const students = filled.map(({ name, email, group }) => ({ name, email, ...(group.trim() && { group }) }));
                const refused = await updateGroup(group.id, version, { name, students });
                if (refused) setProblem({ kind: refused === "name" ? "nameTaken" : "changed" });
                else onClose();
            }
            catch { setProblem({ kind: "save" }); }
            finally { onPending(false); }
        });
    };

    const message = problem && (problem.kind === "save"
        ? t("students.groups.errors.save")
        : t(`students.groups.edit.errors.${problem.kind}`, { n: rows.findIndex(row => row.key === badKey) + 1 }));

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <div className={styles.draft}>
                <label className="field" htmlFor={`${id}-name`}>{t("students.groups.name")}</label>
                <input
                    id={`${id}-name`}
                    className="input"
                    value={name}
                    maxLength={MAX_STUDENT_GROUP}
                    disabled={pending}
                    aria-invalid={problem?.kind === "name" || problem?.kind === "nameTaken" || undefined}
                    onChange={(e) => {
                        setName(e.target.value);
                        setProblem(null);
                    }}
                />
            </div>
            <ol
                className={styles.rows}
                style={{ "--rows": initialCount } as CSSProperties}
                data-grouped={grouped || undefined}
                aria-label={t("students.groups.members", { name })}
            >
                {rows.map((row, i) => (
                    <li key={row.key} id={`${id}-${row.key}`}>
                        <span className={styles.rowNumber}>{i + 1}</span>
                        <input
                            className="input"
                            // Новая строка сразу готова к вводу, список прокручивается к ней
                            autoFocus={row.key >= initialCount}
                            aria-label={t("students.groups.edit.student", { n: i + 1 })}
                            placeholder={t("students.groups.edit.studentPlaceholder")}
                            value={row.name}
                            disabled={pending}
                            aria-invalid={(problem?.kind === "student" && badKey === row.key) || undefined}
                            onChange={e => change(row.key, { name: e.target.value })}
                        />
                        <input
                            className="input"
                            type="email"
                            aria-label={t("students.groups.edit.email", { n: i + 1 })}
                            placeholder="student@example.com"
                            value={row.email}
                            disabled={pending}
                            aria-invalid={((problem?.kind === "email" || problem?.kind === "duplicate") && badKey === row.key) || undefined}
                            onChange={e => change(row.key, { email: e.target.value })}
                        />
                        {grouped && (
                            <input
                                className="input"
                                aria-label={t("students.groups.edit.group", { n: i + 1 })}
                                placeholder={t("students.groups.edit.groupPlaceholder")}
                                title={row.group || undefined}
                                value={row.group}
                                maxLength={MAX_STUDENT_GROUP}
                                disabled={pending}
                                onChange={e => change(row.key, { group: e.target.value })}
                            />
                        )}
                        <Button
                            variant="ghost"
                            isIconOnly
                            disabled={pending}
                            aria-label={`${t("students.groups.edit.remove")}: ${row.name || row.email || i + 1}`}
                            title={t("students.groups.edit.remove")}
                            onClick={() => remove(row.key)}
                        >
                            <X size={18} aria-hidden />
                        </Button>
                    </li>
                ))}
            </ol>
            <div className={styles.addRow}>
                <Button variant="secondary" disabled={pending || rows.length >= MAX_GROUP_STUDENTS} onClick={add}>
                    <UserPlus size={16} aria-hidden />
                    {t("students.groups.edit.add")}
                </Button>
                {/* Ошибка встаёт на место счётчика: высота окна не меняется */}
                <div className={styles.rowsStatus}>
                    {!message && <span className={styles.count} aria-live="polite">{plural("students.groups.countPlural", filled.length)}</span>}
                    <FormError>{message}</FormError>
                </div>
            </div>
            <DialogActions>
                <Button variant="tertiary" disabled={pending} onClick={onClose}>{t("common.cancel")}</Button>
                <Button type="submit" variant="primary" isPending={pending}>
                    {!pending && <Save size={16} aria-hidden />}
                    {t("common.save")}
                </Button>
            </DialogActions>
        </form>
    );
}
