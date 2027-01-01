import { after } from "next/server";
import { currentDevice } from "@/lib/devices/current-device";
import { recordActivity } from "@/lib/exams/exam-activity";
import { getSession, getVerifiedSession, verifiedEmail } from "@/lib/auth/session";
import { getDriveFileId } from "@/lib/tickets/ticket-link";
import { getUserTicket } from "@/lib/tickets/user-ticket";
import { findExamStudent } from "@/lib/exams/exams";
import { getStudent } from "@/lib/students/students";
import { TICKET_PREVIEW_HEADER } from "@/lib/tickets/constants";
import { getTicketPage } from "@/lib/pdf/ticket-pdf";

/**
 * PDF билета через сервер: в ответе только страница с номером билета, а не весь файл.
 * Адрес исходного файла браузеру не сообщается. Открыть маршрут как ссылку нельзя.
 * Без параметров: билет самого пользователя.
 * ?uid=<id документа>: билет этого студента, только для администратора
 * (с проверкой отзыва сессии). Вместе с examId: его билет в этом экзамене,
 * в том числе до запуска и после завершения.
 */
export async function GET(request: Request) {
    if (!request.headers.has(TICKET_PREVIEW_HEADER)) return new Response(null, { status: 403 });

    const params = new URL(request.url).searchParams;
    const uid = params.get("uid");
    const examId = params.get("examId");

    const session = uid ? await getVerifiedSession() : await getSession();
    if (!session) return new Response(null, { status: 401 });

    let ticket;
    let opened: (() => Promise<void>) | undefined;
    if (examId !== null && uid) {
        if (!session.isAdmin) return new Response(null, { status: 403 });
        const student = await getStudent(uid);
        ticket = student && (await findExamStudent(examId, student.email))?.student;
    }
    else if (examId !== null) {
        const assignment = await findExamStudent(examId, verifiedEmail(session));
        if (!assignment || !assignment.exam.active) return new Response(null, { status: 403 });
        ticket = assignment.student;
        // Администратор может быть и в списке студентов, но это не открытие билета студентом
        if (!session.isAdmin) {
            const device = await currentDevice();
            opened = () => recordActivity(assignment.exam, assignment.student.email, device);
        }
    }
    else if (!session.isAdmin) return new Response(null, { status: 403 });

    if (examId === null && uid && uid !== session.uid) {
        if (!session.isAdmin) return new Response(null, { status: 403 });
        ticket = await getUserTicket(uid);
    }
    else if (examId === null) {
        ticket = await getUserTicket(session.uid, session.email);
    }

    const id = getDriveFileId(ticket?.ticketUrl);
    const number = ticket?.ticketNumber;
    if (!id || number == null) return new Response(null, { status: 404 });

    let page;
    try {
        page = await getTicketPage(id, number);
    }
    catch (error) {
        console.error("Не удалось подготовить билет:", error);
        return new Response(null, { status: 502 });
    }
    if (!page) return new Response(null, { status: 404 });

    if (opened) after(opened);
    return new Response(Buffer.from(page), {
        headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": "inline",
            "Cache-Control": "private, no-store",
            "Vary": "Cookie",
        },
    });
}
