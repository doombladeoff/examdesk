import type { Metadata } from "next";
import { Suspense } from "react";
import { TicketSets } from "@/components/tickets/ticket-sets/ticket-sets";
import { PageSkeleton } from "@/components/ui/feedback/skeleton/page-skeleton";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listTicketSets } from "@/lib/tickets/ticket-sets";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("ticketSets.title") };
}

export default function TicketSetsPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <Sets />
        </Suspense>
    );
}

async function Sets() {
    // Проверка прав и чтение идут параллельно: без прав до вывода дело не дойдёт
    const [, sets] = await Promise.all([requireAdmin(), listTicketSets()]);

    return (
        <Messages ns={["ticketSets"]}>
            <PageStack>
                <TicketSets sets={sets} />
            </PageStack>
        </Messages>
    );
}
