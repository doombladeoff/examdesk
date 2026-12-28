"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { FileDrop } from "@/components/ui/forms/file-drop";
import { FormError } from "@/components/ui/forms/form-error";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { importGroups } from "@/lib/actions/groups";
import { readAnswersFile } from "@/utils/answers/read-answers-file";
import { areValidGroupStudents, isValidGroupName, mergeGroups, splitByGroup, type GroupDraft } from "@/utils/groups/groups";
import { replaceParam } from "@/utils/url/replace-param";
import { MAX_GROUPS_IMPORT, MAX_STUDENT_GROUP } from "@/utils/validation/exam-validation";
import { GroupMembers } from "./group-members";
import styles from "./groups.module.css";

/** Кнопка импорта и окно: файл, проверка найденных групп, сохранение. */
export function ImportGroup() {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);

    return (
        <>
            <Button variant="primary" onClick={() => setOpen(true)}>
                <Upload size={16} aria-hidden />
                {t("students.groups.import")}
            </Button>
            <Dialog
                wide
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                title={t("students.groups.importTitle")}
                description={t("students.groups.importHint")}
            >
                {open && <ImportForm onPending={setPending} onClose={() => setOpen(false)} />}
            </Dialog>
        </>
    );
}

function ImportForm({ onPending, onClose }: { onPending: (pending: boolean) => void; onClose: () => void }) {
    const { t, plural } = useI18n();
    const id = useId();
    const input = useRef<HTMLInputElement>(null);
    const [found, setFound] = useState<GroupDraft[] | null>(null);
    /** Все группы файла одной. Исходные остаются в found: галочку можно снять. */
    const [merged, setMerged] = useState<GroupDraft | null>(null);
    const groups = merged ? [merged] : found;
    const [dragging, setDragging] = useState(false);
    const [reading, setReading] = useState(false);
    const [error, setError] = useState<"file" | "name" | "save" | null>(null);
    const [pending, startTransition] = useTransition();

    const readFile = async (file: File) => {
        setError(null);
        setReading(true);
        try {
            const next = splitByGroup(await readAnswersFile(file));
            if (next.length > MAX_GROUPS_IMPORT || !next.every(group => areValidGroupStudents(group.students))) throw new Error("Unexpected list");
            setFound(next);
            setMerged(null);
        }
        catch { setError("file"); }
        finally { setReading(false); }
    };

    // Пока окно открыто, файл можно бросить в любое место: мимо поля браузер открыл бы его вместо сайта
    const locked = pending || reading;
    const drop = useRef(readFile);
    useEffect(() => {
        drop.current = readFile;
    });
    useEffect(() => {
        const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
        const onOver = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setDragging(!locked);
        };
        const onLeave = (event: DragEvent) => {
            if (!event.relatedTarget) setDragging(false);
        };
        const onDrop = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer?.files[0];
            if (file && !locked) void drop.current(file);
        };
        window.addEventListener("dragover", onOver);
        window.addEventListener("dragleave", onLeave);
        window.addEventListener("drop", onDrop);
        return () => {
            window.removeEventListener("dragover", onOver);
            window.removeEventListener("dragleave", onLeave);
            window.removeEventListener("drop", onDrop);
        };
    }, [locked]);

    const names = groups?.map(group => group.name.trim()) ?? [];
    const isBadName = (name: string) => !isValidGroupName(name) || names.filter(item => item === name.trim()).length > 1;

    const rename = (index: number, name: string) => {
        if (merged) setMerged({ ...merged, name });
        else setFound(found && found.map((item, i) => i === index ? { ...item, name } : item));
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!groups) return;
        if (groups.some(group => isBadName(group.name))) {
            setError("name");
            return;
        }
        setError(null);
        startTransition(async () => {
            onPending(true);
            try {
                await importGroups(groups);
                // Импорт запускают и с вкладки студентов: показываем, что получилось
                replaceParam("tab", "groups");
                onClose();
            }
            catch { setError("save"); }
            finally { onPending(false); }
        });
    };

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <input
                ref={input}
                type="file"
                accept=".html,.htm,.xlsx,.xls"
                hidden
                onChange={(e) => {
                    if (e.target.files?.[0]) void readFile(e.target.files[0]);
                    e.target.value = "";
                }}
            />
            {found && found.length > 1 && (
                <Checkbox
                    checked={merged !== null}
                    disabled={locked}
                    label={t("students.groups.merge")}
                    showLabel
                    onChange={(checked) => {
                        setMerged(checked ? mergeGroups(found) : null);
                        setError(null);
                    }}
                />
            )}
            {groups
                ? groups.map((group, i) => (
                        <div key={i} className={styles.draft}>
                            <label className="field" htmlFor={`${id}-${i}`}>{t("students.groups.name")}</label>
                            <input
                                id={`${id}-${i}`}
                                className="input"
                                value={group.name}
                                maxLength={MAX_STUDENT_GROUP}
                                disabled={pending}
                                aria-invalid={(error === "name" && isBadName(group.name)) || undefined}
                                onChange={e => rename(i, e.target.value)}
                            />
                            <span className={styles.count}>{plural("students.groups.countPlural", group.students.length)}</span>
                            <div className={styles.preview} tabIndex={0} role="region" aria-label={t("students.groups.members", { name: group.name })}>
                                <GroupMembers students={group.students} />
                            </div>
                        </div>
                    ))
                : (
                        <FileDrop
                            compact
                            title={t(reading ? "students.groups.reading" : dragging ? "students.groups.release" : "students.groups.drop")}
                            hint={t("students.groups.dropHint")}
                            note={t("students.groups.dropNote")}
                            dragging={dragging}
                            reading={reading}
                            onPick={() => input.current?.click()}
                        />
                    )}
            <FormError>{error && t(`students.groups.errors.${error}`)}</FormError>
            {groups && (
                <DialogActions>
                    <Button variant="tertiary" disabled={locked} onClick={() => input.current?.click()}>{t("students.groups.otherFile")}</Button>
                    <Button type="submit" variant="primary" disabled={reading} isPending={pending}>{t("students.groups.save")}</Button>
                </DialogActions>
            )}
        </form>
    );
}
