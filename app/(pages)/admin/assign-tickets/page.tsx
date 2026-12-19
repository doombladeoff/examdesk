import type { Metadata } from "next";
import { AnswersUpload } from "@/components/assign-tickets/answers-upload";
import { Step } from "@/components/assign-tickets/step";
import { TicketLinksForm } from "@/components/assign-tickets/ticket-links-form";
import styles from "@/components/assign-tickets/assign-tickets.module.css";

export const metadata: Metadata = { title: "Назначение билетов" };

export default function AssignTicketsPage() {
  return (
    <div className={styles.root}>
      <h1 className="sr-only">Назначение билетов</h1>

      <Step
        number={1}
        title="Загрузите таблицу ответов"
        description="Excel-файл с ответами студентов. Каждому студенту по почте записываются выбранный билет и его номер."
      >
        <AnswersUpload />
      </Step>

      <Step
        number={2}
        title="Добавьте ссылки на билеты"
        description="Укажите, сколько всего билетов, и вставьте ссылку для каждого. Студентам с таким номером билета будет добавлена ссылка."
      >
        <TicketLinksForm />
      </Step>
    </div>
  );
}
