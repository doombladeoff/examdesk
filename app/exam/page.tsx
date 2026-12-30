import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamList } from "@/components/exams/list/exam-list";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getStudentsSummary, listExams } from "@/lib/exams/exams";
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
    const [list, sets] = await Promise.all([listExams(), listTicketSets()]);
    // Экзамен хранит ссылку, а не набор: набор узнаётся по тому же файлу
    const fileKey = (url: string) => getDriveFileId(url) ?? url.trim();
    const setNames = new Map(sets.map(set => [fileKey(set.url), set.name]));

    // В браузер уходит только то, что нужно списку
    const exams = await Promise.all(list.map(async exam => ({
        id: exam.id,
        name: exam.name,
        active: exam.active,
        createdAt: exam.createdAt,
        startedAt: exam.startedAt,
        finishedAt: exam.finishedAt,
        schedule: exam.schedule,
        ticketsHref: parseTicketLink(exam.ticketUrl)?.href ?? null,
        ticketSet: setNames.get(fileKey(exam.ticketUrl)) ?? null,
        students: await getStudentsSummary(exam),
    })));

    const today = dayInKyiv(new Date());

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <ExamList current={currentExams(exams, today)} finished={finishedExams(exams, today)} />
            </PageStack>
        </Messages>
    );
}
