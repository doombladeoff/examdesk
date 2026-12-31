import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamTabs } from "@/components/exams/list/exam-tabs";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { countStudents, getStudentsSummary, listArchivedExams, listExams } from "@/lib/exams/exams";
import { countRunGrades, gradedRunId } from "@/lib/grades/grades";
import { getSession } from "@/lib/auth/session";
import { getDriveFileId, parseTicketLink } from "@/lib/tickets/ticket-link";
import { listTicketSets } from "@/lib/tickets/ticket-sets";
import { dayInKyiv } from "@/utils/date/calendar";
import { currentExams, finishedExams } from "@/utils/exams/plan-exams";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.exams") };
}

export default async function ExamPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const [list, sets, archivedList] = await Promise.all([listExams(), listTicketSets(), listArchivedExams()]);
    // Экзамен хранит ссылку, а не набор: набор узнаётся по тому же файлу
    const fileKey = (url: string) => getDriveFileId(url) ?? url.trim();
    const setNames = new Map(sets.map(set => [fileKey(set.url), set.name]));

    const today = dayInKyiv(new Date());
    const finished = new Set(finishedExams(list, today).map(exam => exam.id));
    const countGrades = async (exam: typeof list[number]) => {
        const runId = finished.has(exam.id) ? gradedRunId(exam) : null;
        return runId ? { runId, count: await countRunGrades(runId) } : null;
    };

    const loadArchived = () => Promise.all(archivedList.map(async exam => ({
        id: exam.id,
        name: exam.name,
        deleting: exam.deleting,
        archivedAt: exam.archivedAt,
        students: await countStudents(exam),
    })));

    // В браузер уходит только то, что нужно списку
    const loadExams = () => Promise.all(list.map(async (exam) => {
        const [students, graded] = await Promise.all([getStudentsSummary(exam), countGrades(exam)]);
        return {
            id: exam.id,
            name: exam.name,
            active: exam.active,
            createdAt: exam.createdAt,
            startedAt: exam.startedAt,
            finishedAt: exam.finishedAt,
            schedule: exam.schedule,
            ticketsHref: parseTicketLink(exam.ticketUrl)?.href ?? null,
            ticketSet: setNames.get(fileKey(exam.ticketUrl)) ?? null,
            students,
            graded,
        };
    }));
    const [exams, archived] = await Promise.all([loadExams(), loadArchived()]);

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <ExamTabs current={currentExams(exams, today)} finished={finishedExams(exams, today)} archived={archived} />
            </PageStack>
        </Messages>
    );
}
