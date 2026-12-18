import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { TicketLinksForm } from "@/components/tickets/ticket-links-form";

export const metadata: Metadata = { title: "Ссылки на билеты" };

export default function TicketsPage() {
  return (
    <>
      <PageHeader
        title="Ссылки на билеты"
        description="Укажите количество билетов и вставьте ссылку на каждый."
      />
      <TicketLinksForm />
    </>
  );
}
