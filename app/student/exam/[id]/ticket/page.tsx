import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import TicketPreview from "@/components/tickets/pdf-viewer/ticket-preview";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getSession, verifiedEmail } from "@/lib/auth/session";
import { findExamStudent } from "@/lib/exams/exams";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("profile.ticket.title") };
}

/**
 * Билет в отдельной вкладке. Это страница, а не файл из памяти браузера (blob:): такой адрес
 * перестаёт работать, когда Edge усыпил вкладку или студент её обновил.
 */
export default async function StudentTicketPage({ params }: { params: Promise<{ id: string }> }) {
    const [{ id }, session] = await Promise.all([params, getSession()]);
    if (!session) redirect("/login");
    const assignment = await findExamStudent(id, verifiedEmail(session));
    if (!assignment) notFound();
    const { exam, student } = assignment;
    // Сам файл маршрут PDF тоже отдаёт только во время экзамена
    if (!exam.active) redirect(`/student/exam/${id}`);
    const { t } = await getTranslator();

    return (
        <Messages ns={["profile"]}>
            <PageStack>
                <PageHeader
                    title={student.ticketNumber != null ? `${t("profile.ticket.title")} № ${student.ticketNumber}` : t("profile.ticket.title")}
                    hint={exam.name}
                />
                <TicketPreview version={String(exam.revision)} examId={exam.id} immediate />
            </PageStack>
        </Messages>
    );
}
