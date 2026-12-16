import { UploadContent } from "@/components/dropzone";
import TicketLinks from "@/components/ticket-links";
import { requireAdmin } from "@/lib/auth";
import { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ответы · Консоль" };

export default async function AnswersPage() {
  await requireAdmin();

  return (
    <>
      <section className="page-section">
        <h2>Загрузить ответы</h2>
        <p className="lead">Таблица в формате .xlsx с билетами студентов.</p>
        <UploadContent />
      </section>

      <section className="page-section">
        <h2>Добавить билеты</h2>
        <p className="lead">
          Укажите количество и вставьте ссылку на каждый билет.
        </p>
        <TicketLinks />
      </section>
    </>
  );
}
