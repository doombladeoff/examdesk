import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamList } from "@/components/exams/exam-list";
import { PageStack } from "@/components/ui/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { listExams } from "@/lib/exams";
import { getSession } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.exams") };
}

export default async function ExamPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const exams = await listExams();

    return (
        <Messages ns={["home"]}>
            <PageStack>
                {/* В браузер уходит только то, что нужно списку */}
                <ExamList exams={exams.map(({ id, name, active, deleting }) => ({ id, name, active, deleting }))} />
            </PageStack>
        </Messages>
    );
}
