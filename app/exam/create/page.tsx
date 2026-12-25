import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamForm } from "@/components/exams/exam-form";
import { BackLink } from "@/components/ui/back-link";
import { PageHeader, PageStack } from "@/components/ui/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/session";
import { listTicketSets } from "@/lib/ticket-sets";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.createExam") };
}

export default async function CreateExamPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const { t } = await getTranslator();

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href="/exam">{t("home.exams")}</BackLink>
                <PageHeader title={t("home.createExam")} />
                <ExamForm ticketSets={(await listTicketSets()).map(({ id, name, url }) => ({ id, name, url }))} />
            </PageStack>
        </Messages>
    );
}
