import { getSession } from "@/lib/session";
import { getExamStatus } from "@/lib/exam-status";
import { findExamStudent, findExam } from "@/lib/exams";

export async function GET(request: Request) {
    const session = await getSession();
    if (!session) return new Response(null, { status: 401 });
    const id = new URL(request.url).searchParams.get("examId");
    if (id !== null) {
        const exam = session.isAdmin ? await findExam(id) : (await findExamStudent(id, session.emailVerified ? session.email ?? "" : ""))?.exam;
        if (!exam) return new Response(null, { status: 404 });
        return Response.json({ active: exam.active, name: exam.name, revision: exam.revision }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!session.isAdmin) return new Response(null, { status: 400 });
    return Response.json(await getExamStatus(), { headers: { "Cache-Control": "no-store" } });
}
