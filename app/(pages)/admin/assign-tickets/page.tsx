import type { Metadata } from "next";
import { AnswersUpload } from "@/components/assign-tickets/answers-upload";
import { Step } from "@/components/assign-tickets/step";
import { TicketLinksForm } from "@/components/assign-tickets/ticket-links-form";
import styles from "@/components/assign-tickets/assign-tickets.module.css";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getExamStatus } from "@/lib/exam-status";
import { ExamNameForm } from "@/components/assign-tickets/exam-name-form";
import MotionProvider from "@/components/layout/providers/motion-provider";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("meta.assign") };
}

/**
 * Назначение билетов студентам в два шага:
 * 1) из таблицы ответов каждому студенту записывается выбор и номер билета;
 * 2) по номеру билета всем таким студентам добавляется ссылка.
 * Права проверяют proxy.ts и каждый серверный экшен (см. actions.ts).
 */
export default async function AssignTicketsPage() {
  const { t } = await getTranslator();

  return (
    <div className={styles.root}>
      <h1 className={styles.pageTitle}>{t("assign.page.title")}</h1>

      <MotionProvider><Messages ns={["assign", "home"]}>
        <div className={styles.examName}>
          <ExamNameForm initialName={(await getExamStatus()).name} />
        </div>
        <div className={styles.steps}>
          <Step
            number={1}
            title={t("assign.page.step1.title")}
            description={t("assign.page.step1.description")}
          >
            <AnswersUpload />
          </Step>

          <Step
            number={2}
            title={t("assign.page.step2.title")}
            description={t("assign.page.step2.description")}
          >
            <TicketLinksForm />
          </Step>
        </div>
      </Messages></MotionProvider>
    </div>
  );
}
