import { getLiveExam } from "@/lib/exams/exams";
import { getSession, verifiedEmail } from "@/lib/auth/session";
import { dayInKyiv } from "@/utils/date/calendar";
import { isFinished } from "@/utils/exams/plan-exams";

/** Статус экзамена для открытой страницы студента: она опрашивает его каждые несколько секунд. */
export async function GET(request: Request) {
    const session = await getSession();
    if (!session) return new Response(null, { status: 401 });

    const id = new URL(request.url).searchParams.get("examId");
    if (!id) return new Response(null, { status: 400 });

    const exam = await getLiveExam(id, session.isAdmin ? null : verifiedEmail(session));
    if (!exam) return new Response(null, { status: 404 });

    return Response.json(
        { active: exam.active, finished: isFinished(exam, dayInKyiv(new Date())), name: exam.name, revision: exam.revision },
        { headers: { "Cache-Control": "no-store" } },
    );
}
