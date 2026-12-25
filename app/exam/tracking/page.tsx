import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LeaveEventsList } from "@/components/tracking/leave-events-list";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("shell.nav.tracking") };
}

export default async function TrackingPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const { t } = await getTranslator();

    return (
        <PageStack>
            <PageHeader title={t("shell.nav.tracking")} />
            <LeaveEventsList />
        </PageStack>
    );
}
