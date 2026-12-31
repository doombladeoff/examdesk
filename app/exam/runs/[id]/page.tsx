import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamReport } from "@/components/exams/report/exam-report";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRunReport } from "@/lib/exams/run-report";
import { listRunGrades } from "@/lib/grades/grades";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.report.title") };
}

export default async function ExamRunPage({ params }: { params: Promise<{ id: string }> }) {
    await requireAdmin();
    const { id } = await params;
    const [{ t }, report] = await Promise.all([getTranslator(), getRunReport(id)]);
    if (!report) notFound();
    const grades = report.students ? await listRunGrades(id) : [];

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href="/#history-title">{t("home.history.title")}</BackLink>
                <ExamReport report={report} grades={{ run: { runId: id, examId: report.examId ?? id }, items: grades }} />
            </PageStack>
        </Messages>
    );
}
