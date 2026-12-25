import type { Metadata } from "next";
import { TicketSets } from "@/components/tickets/ticket-sets";
import { PageStack } from "@/components/ui/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth";
import { listTicketSets } from "@/lib/ticket-sets";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("ticketSets.title") };
}

export default async function TicketSetsPage() {
    await requireAdmin();

    return (
        <Messages ns={["ticketSets"]}>
            <PageStack>
                <TicketSets sets={await listTicketSets()} />
            </PageStack>
        </Messages>
    );
}
