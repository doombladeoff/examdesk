import { getVerifiedSession } from "@/lib/auth/session";
import { listActivity } from "@/lib/exams/exam-activity";
import { getLiveExam } from "@/lib/exams/exams";

/** Запас назад от курсора: запись могла стать видимой позже, чем получила время. */
const OVERLAP_MS = 10_000;

/** Ход экзамена для администратора: страница опрашивает его каждые несколько секунд. */
export async function GET(request: Request) {
    const session = await getVerifiedSession();
    if (!session) return new Response(null, { status: 401 });
    if (!session.isAdmin) return new Response(null, { status: 403 });

    const params = new URL(request.url).searchParams;
    const since = new Date(params.get("since") ?? "");
    if (Number.isNaN(since.getTime())) return new Response(null, { status: 400 });

    const exam = await getLiveExam(params.get("examId") ?? "", null);
    if (!exam) return new Response(null, { status: 404 });

    const cursor = new Date(Date.now() - OVERLAP_MS).toISOString();
    return Response.json(
        { active: exam.active, revision: exam.revision, activity: await listActivity(exam, since), cursor },
        { headers: { "Cache-Control": "no-store" } },
    );
}
