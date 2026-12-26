import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExamForm } from "@/components/exams/form/exam-form";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/auth/session";
import { listGroups } from "@/lib/groups/groups";
import { listTicketSets } from "@/lib/tickets/ticket-sets";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.createExam") };
}

export default async function CreateExamPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const [{ t }, ticketSets, groups] = await Promise.all([getTranslator(), listTicketSets(), listGroups()]);

    return (
        <Messages ns={["home"]}>
            <PageStack>
                <BackLink href="/exam">{t("home.exams")}</BackLink>
                <PageHeader title={t("home.createExam")} />
                <ExamForm ticketSets={ticketSets.map(({ id, name, url }) => ({ id, name, url }))} groups={groups} />
            </PageStack>
        </Messages>
    );
}
