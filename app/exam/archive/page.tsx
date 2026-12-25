import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamArchive } from "@/components/exams/list/exam-archive";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { countStudents, listArchivedExams } from "@/lib/exams/exams";
import { getSession } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.archive") };
}

export default async function ExamArchivePage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const [{ t }, archived] = await Promise.all([getTranslator(), listArchivedExams()]);
    const exams = await Promise.all(archived.map(async exam => ({
        id: exam.id,
        name: exam.name,
        deleting: exam.deleting,
        archivedAt: exam.archivedAt,
        students: await countStudents(exam),
    })));

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href="/exam">{t("home.exams")}</BackLink>
                <PageHeader title={t("home.archive")} hint={t("home.archiveHint")} />
                <ExamArchive exams={exams} />
            </PageStack>
        </Messages>
    );
}
