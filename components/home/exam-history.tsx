"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Avatar } from "@/components/ui/data/avatar";
import { LocalTime } from "@/components/ui/data/local-time";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { clearExamRuns, deleteExamRun } from "@/lib/actions/exam-runs";
import type { ExamRun } from "@/types/exam-run";
import { formatDuration } from "@/utils/date/date";
import { HomeSection } from "./home-section";
import styles from "./exam-history.module.css";

const VISIBLE = 8;

/** Проведённые экзамены: когда, как долго и кто проводил. */
export function ExamHistory({ runs }: { runs: ExamRun[] }) {
    const { t } = useI18n();
    const [all, setAll] = useState(false);
    const shown = all ? runs : runs.slice(0, VISIBLE);

    return (
        <HomeSection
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
                    action={clearExamRuns}
                />
            )}
        >
            <div className={styles.panel}>
                {runs.length
                    ? (
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th scope="col">{t("home.examTitle")}</th>
                                        <th scope="col">{t("home.history.date")}</th>
                                        <th scope="col">{t("home.examDuration")}</th>
                                        <th scope="col">{t("home.history.by")}</th>
                                        <th scope="col"><span className="sr-only">{t("home.history.delete")}</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shown.map(run => <Row key={run.id} run={run} />)}
                                </tbody>
                            </table>
                        )
                    : <Typography type="body" color="muted" className={styles.empty}>{t("home.history.empty")}</Typography>}
                {shown.length < runs.length && (
                    <Button type="button" variant="ghost" className={styles.more} onClick={() => setAll(true)}>
                        {t("home.history.showAll", { n: runs.length })}
                    </Button>
                )}
            </div>
        </HomeSection>
    );
}

function Row({ run: { id, name, startedAt, finishedAt, startedBy, finishedBy, students } }: { run: ExamRun }) {
    const { t, plural, locale } = useI18n();
    const duration = startedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : 0;
    const conductor = startedBy ?? finishedBy;
    // Начать и завершить экзамен могли разные администраторы
    const finisher = startedBy && finishedBy && startedBy.uid !== finishedBy.uid ? finishedBy : null;

    return (
        <tr>
            <td className={styles.exam}>
                <span className={styles.name}>{name}</span>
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
                    action={() => deleteExamRun(id)}
                />
            </td>
        </tr>
    );
}
