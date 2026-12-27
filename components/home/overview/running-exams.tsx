"use client";

import Link from "next/link";
import { Clock3, ListChecks } from "lucide-react";
import { useExamActivity } from "@/components/exams/live/use-exam-activity";
import { ElapsedTime } from "@/components/ui/data/elapsed-time";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import type { RunningExam } from "./load-overview";
import styles from "./overview.module.css";

/** Идущие экзамены: сколько времени прошло, сколько студентов вошли и открыли билет. */
export function RunningExams({ exams }: { exams: RunningExam[] }) {
    return (
        <ul className={styles.list}>
            {exams.map(exam => <Running key={`${exam.id}/${exam.startedAt}`} exam={exam} />)}
        </ul>
    );
}

function Running({ exam }: { exam: RunningExam }) {
    const { t } = useI18n();
    const { byEmail, offline } = useExamActivity({ exam, activity: exam.activity, cursor: exam.cursor });
    const marks = exam.emails.map(email => byEmail.get(email));
    const count = (n: number) => t("home.overview.of", { n, total: exam.total });

    return (
        <li className={styles.running}>
            <div className={styles.text}>
                <Typography type="h5" as="h3" className={styles.name}>{exam.name}</Typography>
                <span className={styles.elapsed}>
                    <Clock3 aria-hidden />
                    {t("home.examRunning")}
                    {" "}
                    {exam.startedAt && <ElapsedTime since={exam.startedAt} />}
                </span>
                {offline && <span className={styles.note} role="status">{t("home.live.offline")}</span>}
            </div>
            <dl className={styles.counts}>
                <div>
                    <dt>{t("home.overview.entered")}</dt>
                    <dd>{count(marks.filter(mark => mark?.enteredAt).length)}</dd>
                </div>
                <div>
                    <dt>{t("home.overview.opened")}</dt>
                    <dd>{count(marks.filter(mark => mark?.openedAt).length)}</dd>
                </div>
            </dl>
            <Link className="btn btn-secondary" href={`/exam/${exam.id}/live`} prefetch={false}>
                <ListChecks size={16} aria-hidden />
                {t("home.live.title")}
            </Link>
        </li>
    );
}
