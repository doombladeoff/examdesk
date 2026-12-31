"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ClipboardCheck, ClipboardList, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageHeader } from "@/components/ui/layout/page-header";
import { Tabs } from "@/components/ui/navigation/tabs";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { replaceParam } from "@/utils/url/replace-param";
import { ExamArchive, type ArchivedExam } from "./exam-archive";
import { ExamList, type ExamListItem } from "./exam-list";
import styles from "./exam-tabs.module.css";

const TABS = ["current", "finished", "archive"] as const;
type Tab = typeof TABS[number];

type Props = {
    /** Ждут проведения или идут сейчас. */
    current: ExamListItem[];
    finished: ExamListItem[];
    archived: ArchivedExam[];
};

/** Все экзамены: текущие, завершённые и архив. Открытая вкладка хранится в адресе: ?tab=finished. */
export function ExamTabs({ current, finished, archived }: Props) {
    const { t } = useI18n();
    const id = useId();
    const param = useSearchParams().get("tab");
    const tab = TABS.find(value => value === param) ?? "current";
    const create = (
        <Link className="btn btn-primary" href="/exam/create" prefetch={false}>
            <Plus size={16} aria-hidden />
            {t("home.createExam")}
        </Link>
    );
    const content: Record<Tab, ReactNode> = {
        current: current.length
            ? <ExamList exams={current} />
            : (
                    <div className="card">
                        <EmptyState icon={ClipboardList} title={t(finished.length ? "home.noCurrentExams" : "home.noExams")}>{t("home.noExamsHint")}</EmptyState>
                    </div>
                ),
        finished: finished.length
            ? <ExamList exams={finished} finished />
            : (
                    <div className="card">
                        <EmptyState icon={ClipboardCheck} title={t("home.noFinishedExams")}>{t("home.noFinishedExamsHint")}</EmptyState>
                    </div>
                ),
        archive: (
            <>
                {archived.length > 0 && <Typography type="body" color="muted" className={styles.hint}>{t("home.archiveHint")}</Typography>}
                <ExamArchive exams={archived} />
            </>
        ),
    };

    return (
        <>
            <PageHeader title={t("home.exams")} action={create} />
            <div>
                <Tabs
                    id={id}
                    label={t("home.exams")}
                    value={tab}
                    onChange={next => replaceParam("tab", next === "current" ? null : next)}
                    items={[
                        { value: "current", label: t("home.currentExams"), count: current.length },
                        { value: "finished", label: t("home.finishedExams"), count: finished.length },
                        { value: "archive", label: t("home.archiveTab"), count: archived.length },
                    ]}
                />
                {/* Все вкладки остаются на странице: выбор в архиве не сбрасывается */}
                {TABS.map(value => (
                    <div key={value} role="tabpanel" id={`${id}-panel-${value}`} aria-labelledby={`${id}-tab-${value}`} hidden={tab !== value} className={styles.panel}>
                        {content[value]}
                    </div>
                ))}
            </div>
        </>
    );
}
