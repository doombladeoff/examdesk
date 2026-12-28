"use client";

import { useState, useTransition } from "react";
import { CalendarDays, Clock3, Square } from "lucide-react";
import { StudentProgress, type ProgressStudent } from "@/components/exams/progress/student-progress";
import { Button } from "@/components/ui/actions/button";
import { ElapsedTime } from "@/components/ui/data/elapsed-time";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { FormError } from "@/components/ui/forms/form-error";
import { PageHeader } from "@/components/ui/layout/page-header";
import { useI18n } from "@/i18n/client";
import { setExamStatus } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import type { ExamActivity } from "@/types/exam-activity";
import { formatDuration } from "@/utils/date/date";
import { formatSchedule } from "@/utils/exams/schedule";
import { useExamActivity } from "./use-exam-activity";
import styles from "./live-exam.module.css";

type Props = {
    exam: Pick<Exam, "id" | "name" | "active" | "startedAt" | "finishedAt" | "revision" | "schedule">;
    students: ProgressStudent[];
    activity: ExamActivity[];
    /** Время сервера, до которого отметки уже загружены. */
    cursor: string;
};

/** Ход экзамена: кто открыл страницу экзамена и билет. Обновляется, пока экзамен идёт. */
export function LiveExam({ exam, students, activity, cursor }: Props) {
    const { t, locale } = useI18n();
    const { byEmail, offline } = useExamActivity({ exam, activity, cursor });
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();
    const { id, active, startedAt, finishedAt } = exam;

    const schedule = formatSchedule(exam.schedule, locale);
    const duration = !active && startedAt && finishedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : 0;

    const finish = () => startTransition(async () => {
        setFailed(false);
        try {
            await setExamStatus(id, false);
        }
        catch { setFailed(true); }
    });

    return (
        <>
            <PageHeader
                title={exam.name}
                action={active && (
                    <Button variant="danger" isPending={pending} onClick={finish}>
                        {!pending && <Square size={16} aria-hidden />}
                        {t("home.finishExam")}
                    </Button>
                )}
            />
            <div className={styles.facts}>
                <StatusPill tone={active ? "ok" : "neutral"}>
                    {t(active ? "home.examActive" : finishedAt ? "home.examFinished" : "home.examInactive")}
                </StatusPill>
                {(active ? startedAt : duration > 0) && (
                    <span>
                        <Clock3 aria-hidden />
                        {active ? <ElapsedTime since={startedAt!} /> : formatDuration(duration, locale)}
                    </span>
                )}
                {schedule && (
                    <span>
                        <CalendarDays aria-hidden />
                        {schedule}
                    </span>
                )}
                <span role="status">{offline && t("home.live.offline")}</span>
            </div>
            <FormError>{failed && t("home.examError")}</FormError>

            <StudentProgress students={students} byEmail={byEmail} />
        </>
    );
}
