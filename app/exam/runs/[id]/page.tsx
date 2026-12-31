import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamReport } from "@/components/exams/report/exam-report";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRunReport } from "@/lib/exams/run-report";
import { getGradeTable } from "@/lib/grades/grade-tables";
import { listRunGrades } from "@/lib/grades/grades";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.report.title") };
}

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ from?: string | string[] }>;
};

export default async function ExamRunPage({ params, searchParams }: Props) {
    await requireAdmin();
    const [{ id }, { from }] = await Promise.all([params, searchParams]);
    const [{ t }, report] = await Promise.all([getTranslator(), getRunReport(id)]);
    if (!report) notFound();
    const [grades, table] = report.students ? await Promise.all([listRunGrades(id), getGradeTable(id)]) : [[], null];

    // Назад ведёт туда, откуда пришли: в список экзаменов, к преподавателю или в историю на главной
    const conductor = report.run.startedBy ?? report.run.finishedBy;
    const back = from === "exams"
        ? { href: "/exam?tab=finished", label: t("home.exams") }
        : from === "teacher" && conductor
            ? { href: `/admin/teachers/${encodeURIComponent(conductor.uid)}`, label: conductor.name || conductor.email }
            : { href: "/#history-title", label: t("home.history.title") };

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href={back.href}>{back.label}</BackLink>
                <ExamReport report={report} grades={{ run: { runId: id, examId: report.examId ?? id }, items: grades }} table={table} />
            </PageStack>
        </Messages>
    );
}
