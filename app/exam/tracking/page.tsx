import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LeaveEventsList } from "@/components/tracking/leave-events-list";
import { PageHeader, PageStack } from "@/components/ui/layout/page-header";
import { getTranslator } from "@/i18n/server";
import { getSession } from "@/lib/auth/session";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("shell.nav.tracking") };
}

export default async function TrackingPage() {
    if (!(await getSession())?.isAdmin || !LEAVE_TRACKING_ENABLED) redirect("/");
    const { t } = await getTranslator();

    return (
        <PageStack>
            <PageHeader title={t("shell.nav.tracking")} />
            <LeaveEventsList />
        </PageStack>
    );
}
