import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LiveExam } from "@/components/exams/live/live-exam";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listActivity } from "@/lib/exams/exam-activity";
import { findExamRun } from "@/lib/exams/exam-runs";
import { findExam, listExamStudents } from "@/lib/exams/exams";
import { gradedRunId, listRunGrades } from "@/lib/grades/grades";
import { normalizeEmail } from "@/utils/validation/exam-validation";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.live.title") };
}

export default async function LiveExamPage({ params }: { params: Promise<{ id: string }> }) {
    await requireAdmin();
    const { id } = await params;
    const exam = await findExam(id);
    if (!exam) notFound();
    const runId = gradedRunId(exam);
    // Экзамен завершили: дальше нужен отчёт, а не ход
    if (!exam.active && runId && await findExamRun(runId)) redirect(`/exam/runs/${encodeURIComponent(runId)}?from=exams`);
    // Запас назад: отметка могла появиться, пока читался список
    const cursor = new Date(new Date().getTime() - 10_000).toISOString();
    const [{ t }, students, activity, grades] = await Promise.all([
        getTranslator(),
        listExamStudents(exam),
        listActivity(exam),
        runId ? listRunGrades(runId) : [],
    ]);

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href="/exam">{t("home.exams")}</BackLink>
                <LiveExam
                    // Новый запуск начинает отметки заново
                    key={exam.startedAt}
                    exam={{
                        id: exam.id,
                        name: exam.name,
                        active: exam.active,
                        startedAt: exam.startedAt,
                        finishedAt: exam.finishedAt,
                        revision: exam.revision,
                        schedule: exam.schedule,
                    }}
                    students={students
                        .map(({ name, email, group, ticketNumber }) => ({ name, email: normalizeEmail(email), group, ticketNumber }))
                        .sort((a, b) => a.group.localeCompare(b.group, "uk", { numeric: true }) || a.name.localeCompare(b.name, "uk"))}
                    activity={activity}
                    cursor={cursor}
                    grades={runId ? { run: { runId, examId: id }, items: grades } : null}
                />
            </PageStack>
        </Messages>
    );
}
