import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GradeTable } from "@/components/grades/table/grade-table";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRunReport } from "@/lib/exams/run-report";
import { getGradeTable, rosterTable } from "@/lib/grades/grade-tables";
import { listRunGrades } from "@/lib/grades/grades";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.table.title") };
}

export default async function GradeTablePage({ params }: { params: Promise<{ id: string }> }) {
    await requireAdmin();
    const { id } = await params;
    const [{ t }, report] = await Promise.all([getTranslator(), getRunReport(id)]);
    if (!report?.students) notFound();
    const [table, grades] = await Promise.all([getGradeTable(id), listRunGrades(id)]);

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href={`/exam/runs/${encodeURIComponent(id)}`}>{report.run.name}</BackLink>
                <PageHeader title={t("home.table.title")} />
                <GradeTable
                    table={table}
                    name={report.run.name}
                    roster={rosterTable(report.students)}
                    students={report.students.map(({ name, email, group }) => ({ name, email, group }))}
                    grades={{ run: { runId: id, examId: report.examId ?? id }, items: grades }}
                />
            </PageStack>
        </Messages>
    );
}
