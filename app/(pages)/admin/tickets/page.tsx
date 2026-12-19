import type { Metadata } from "next";
import { TicketLinksForm } from "@/components/tickets/ticket-links-form";

export const metadata: Metadata = { title: "Билеты" };

export default function TicketsPage() {
  return (
    <>
      <h1 className="sr-only">Ссылки на билеты</h1>
      <TicketLinksForm />
    </>
  );
}
