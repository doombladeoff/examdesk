import { getSession, getVerifiedSession } from "@/lib/session";
import { getDriveFileId } from "@/lib/ticketPreview";
import { getUserTicket } from "@/lib/user-ticket";
import { getExamStatus } from "@/lib/exam-status";
import { getOwnStudent } from "@/lib/students";

/**
 * PDF билета через сервер (Google Drive не отдаёт файл в обход CORS).
 * Без параметров: билет самого пользователя.
 * ?uid=<id документа>: билет этого студента, только для администратора
 * (с проверкой отзыва сессии). ?v=<id файла> нужен только как ключ кеша:
 * при смене ссылки адрес меняется, и браузер не показывает старый PDF.
 */
export async function GET(request: Request) {
  const uid = new URL(request.url).searchParams.get("uid");

  const session = uid ? await getVerifiedSession() : await getSession();
  if (!session) return new Response(null, { status: 401 });

  if (!session.isAdmin) {
    const [exam, student] = await Promise.all([
      getExamStatus(),
      getOwnStudent(session.uid, session.email, session.name),
    ]);
    if (!exam.active || !exam.name || student.examName !== exam.name) {
      return new Response(null, { status: 403 });
    }
  }

  let ticket;
  if (uid && uid !== session.uid) {
    if (!session.isAdmin) return new Response(null, { status: 403 });
    ticket = await getUserTicket(uid);
  } else {
    ticket = await getUserTicket(session.uid, session.email);
  }

  const id = getDriveFileId(ticket?.ticketUrl);
  if (!id) return new Response(null, { status: 404 });

  const res = await fetch(
    `https://drive.google.com/uc?export=download&id=${id}`,
    { cache: "no-store" },
  );
  if (!res.ok || res.headers.get("content-type")?.includes("text/html")) {
    return new Response(null, { status: 502 });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      Vary: "Cookie",
    },
  });
}
