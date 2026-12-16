import { requireAdmin } from "@/lib/auth";
import { AnswersDropzone } from "./dropzone";
import { AddTickets } from "./add-tickets";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ответы · Консоль" };

export default async function AnswersPage() {
  await requireAdmin();

  return (
    <>
      <h1>Ответы</h1>

      <section className="page-section">
        <h2>Загрузить ответы</h2>
        <p className="lead">Таблица в формате .xlsx с билетами студентов.</p>
        <AnswersDropzone />
      </section>

      <section className="page-section">
        <h2>Добавить билеты</h2>
        <p className="lead">Укажите количество и вставьте ссылку на каждый билет.</p>
        <AddTickets />
      </section>
    </>
  );
}
