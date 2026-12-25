import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamList } from "@/components/exams/exam-list";
import { PageStack } from "@/components/ui/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { hasStudents, listExams } from "@/lib/exams";
import { getSession } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.exams") };
}

export default async function ExamPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    // В браузер уходит только то, что нужно списку
    const exams = await Promise.all((await listExams()).map(async exam => ({
        id: exam.id,
        name: exam.name,
        active: exam.active,
        deleting: exam.deleting,
        // Идущий экзамен можно только завершить, для этого список не нужен
        empty: !exam.active && !exam.deleting && !(await hasStudents(exam)),
    })));

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <ExamList exams={exams} />
            </PageStack>
        </Messages>
    );
}
