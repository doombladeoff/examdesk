import { redirect } from "next/navigation";

/** Таблица стала вкладкой отчёта: старые ссылки ведут на неё. */
export default async function GradeTablePage({ params }: { params: Promise<{ id: string }> }) {
    redirect(`/exam/runs/${encodeURIComponent((await params).id)}?tab=table`);
}
