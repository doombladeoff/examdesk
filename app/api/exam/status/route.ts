import { getSession } from "@/lib/session";
import { getExamStatus } from "@/lib/exam-status";

export async function GET() {
  if (!(await getSession())) return new Response(null, { status: 401 });
  return Response.json(await getExamStatus(), { headers: { "Cache-Control": "no-store" } });
}
