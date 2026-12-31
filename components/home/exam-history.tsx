"use client";

import { useState, useTransition, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ActionBar } from "@/components/ui/actions/action-bar";
import { Button } from "@/components/ui/actions/button";
import { Avatar } from "@/components/ui/data/avatar";
import { LocalTime } from "@/components/ui/data/local-time";
import { Pagination } from "@/components/ui/data/pagination";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { Section } from "@/components/ui/layout/section";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { clearExamRuns, deleteExamRun, deleteExamRuns } from "@/lib/actions/exam-runs";
import type { ExamRun } from "@/types/exam-run";
import { MAX_RUNS_DELETE } from "@/utils/validation/exam-validation";
import { formatDuration } from "@/utils/date/date";
import styles from "./exam-history.module.css";

type Props = {
    runs: ExamRun[];
    page: number;
    pages: number;
    pageSize: number;
};

/** Проведённые экзамены: когда, как долго и кто проводил. Записи можно удалить выборочно или все сразу. */
export function ExamHistory({ runs, page, pages, pageSize }: Props) {
    const { t } = useI18n();
    const router = useRouter();
    const [loading, startLoading] = useTransition();
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
    /** Сколько записей с оценками осталось после удаления сразу нескольких. */
    const [kept, setKept] = useState(0);
    // Выбор общий для всех страниц: здесь только его часть на открытой
    const chosenHere = runs.filter(run => selected.has(run.id)).length;
    const chosenElsewhere = selected.size - chosenHere;

    const toggle = (ids: string[], checked: boolean) => setSelected((prev) => {
        const next = new Set(prev);
        for (const id of ids) {
            if (checked) next.add(id);
            else next.delete(id);
        }
        return next;
    });
    const clear = () => setSelected(new Set());
    const remove = async (ids: string[]) => {
        let left = 0;
        for (let i = 0; i < ids.length; i += MAX_RUNS_DELETE) {
            const part = ids.slice(i, i + MAX_RUNS_DELETE);
            left += await deleteExamRuns(part);
            toggle(part, false);
        }
        setKept(left);
    };
    const openPage = (next: number) => {
        startLoading(() => router.push(next === 1 ? "/" : `/?page=${next}`, { scroll: false }));
    };

    return (
        <Section
            id="history-title"
            title={t("home.history.title")}
            action={runs.length > 0 && (
                <ConfirmAction
                    icon={Trash2}
                    showLabel
                    danger
                    quiet
                    label={t("home.history.clear")}
                    title={t("home.history.clearTitle")}
                    description={t("home.history.clearText")}
                    error={t("home.history.deleteError")}
                    action={async () => {
                        setKept(await clearExamRuns());
                        clear();
                    }}
                />
            )}
        >
            <Typography type="body" color="muted" role="status" className={styles.kept}>{kept > 0 && t("home.history.kept", { n: kept })}</Typography>
            {/* Неполная последняя страница занимает столько же места, сколько полная */}
            <div className={styles.panel} style={{ "--rows": pages > 1 ? pageSize : 0 } as CSSProperties} aria-busy={loading}>
                {runs.length
                    ? (
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th scope="col" className={styles.select}>
                                            <Checkbox
                                                checked={chosenHere === runs.length}
                                                indeterminate={chosenHere > 0 && chosenHere < runs.length}
                                                onChange={checked => toggle(runs.map(run => run.id), checked)}
                                                label={t("home.history.selectPage")}
                                            />
                                        </th>
                                        <th scope="col">{t("home.examTitle")}</th>
                                        <th scope="col" className={styles.date}>{t("home.history.date")}</th>
                                        <th scope="col" className={styles.duration}>{t("home.examDuration")}</th>
                                        <th scope="col" className={styles.by}>{t("home.history.by")}</th>
                                        <th scope="col" className={styles.action}><span className="sr-only">{t("home.history.delete")}</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {runs.map(run => (
                                        <Row
                                            key={run.id}
                                            run={run}
                                            selected={selected.has(run.id)}
                                            onToggle={checked => toggle([run.id], checked)}
                                            onRemove={async () => {
                                                await deleteExamRun(run.id);
                                                toggle([run.id], false);
                                                setKept(0);
                                            }}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        )
                    : <Typography type="body" color="muted" className={styles.empty}>{t("home.history.empty")}</Typography>}
            </div>
            <Pagination page={page} pages={pages} label={t("home.history.pages")} disabled={loading} onChange={openPage} />
            {selected.size > 0 && (
                <>
                    {/* Место под плавающую панель: она не закрывает последние строки */}
                    <div className={styles.barSpace} />
                    <ActionBar
                        label={t("home.history.barLabel")}
                        info={(
                            <span>
                                {t("home.history.selected", { n: selected.size })}
                                {chosenElsewhere > 0 && <span className={styles.elsewhere}>{` · ${t("home.history.selectedElsewhere", { n: chosenElsewhere })}`}</span>}
                            </span>
                        )}
                    >
                        <Button variant="secondary" onClick={clear}>{t("home.history.unselect")}</Button>
                        <ConfirmAction
                            icon={Trash2}
                            danger
                            showLabel
                            label={t("home.history.deleteSelected")}
                            title={t("home.history.deleteSelectedTitle", { n: selected.size })}
                            description={t("home.history.deleteSelectedText")}
                            error={t("home.history.deleteError")}
                            action={() => remove([...selected])}
                        />
                    </ActionBar>
                </>
            )}
        </Section>
    );
}

type RowProps = {
    run: ExamRun;
    selected: boolean;
    onToggle: (checked: boolean) => void;
    onRemove: () => Promise<void>;
};

function Row({ run: { id, name, startedAt, finishedAt, startedBy, finishedBy, students }, selected, onToggle, onRemove }: RowProps) {
    const { t, plural, locale } = useI18n();
    const duration = startedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : 0;
    const conductor = startedBy ?? finishedBy;
    // Начать и завершить экзамен могли разные администраторы
    const finisher = startedBy && finishedBy && startedBy.uid !== finishedBy.uid ? finishedBy : null;

    return (
        <tr data-selected={selected || undefined}>
            <td className={styles.select}>
                <Checkbox checked={selected} onChange={onToggle} label={t("home.history.select", { name })} />
            </td>
            <td className={styles.exam}>
                <Link href={`/exam/runs/${id}`} className={styles.link}><span className={styles.name} title={name}>{name}</span></Link>
                {students !== null && <span className={styles.sub}>{plural("home.studentsPlural", students)}</span>}
            </td>
            <td className={styles.date}><LocalTime iso={startedAt ?? finishedAt} /></td>
            <td className={styles.duration}>{duration > 0 ? formatDuration(duration, locale) : "—"}</td>
            <td className={styles.by}>
                {conductor
                    ? (
                            <span className={styles.person}>
                                <Avatar name={conductor.name} email={conductor.email} size="sm" tone="soft" />
                                <span className={styles.personText}>
                                    <span className={styles.personName} title={conductor.email}>{conductor.name || conductor.email}</span>
                                    {finisher && <span className={styles.sub}>{t("home.history.finishedBy", { name: finisher.name || finisher.email })}</span>}
                                </span>
                            </span>
                        )
                    : <span className={styles.unknown}>{t("home.history.unknown")}</span>}
            </td>
            <td className={styles.action}>
                <ConfirmAction
                    icon={Trash2}
                    danger
                    label={t("home.history.delete")}
                    subject={name}
                    title={t("home.history.deleteTitle")}
                    description={t("home.history.deleteText", { name })}
                    error={t("home.history.deleteError")}
                    action={onRemove}
                />
            </td>
        </tr>
    );
}
