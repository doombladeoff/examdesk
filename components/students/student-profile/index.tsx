import { getDriveFileId } from "@/lib/ticketPreview";
import TicketPreview from "@/components/tickets/pdf-viewer/ticket-preview";
import type { Student } from "@/types/student";
import { StudentDetails } from "./student-details";
import { StudentHero } from "./student-hero";
import { StudentTicket } from "./student-ticket";
import styles from "./student-profile.module.css";

type Props = {
  /** Фото из аккаунта Google лежит в student.photo. */
  student: Student;
  /**
   * admin: страница студента в админке, с управлением билетом.
   * student: личный кабинет, только просмотр своих данных.
   */
  mode?: "admin" | "student";
};

/** Страница студента: шапка, список данных, панель билета и его предпросмотр. */
export function StudentProfile({ student, mode = "admin" }: Props) {
  const admin = mode === "admin";

  // Предпросмотр есть только у назначенного билета со ссылкой на файл в Drive.
  // Проверка на сервере: иначе просмотрщик и запрос PDF были бы напрасными.
  const assigned = student.ticketNumber != null || !!student.choice;
  const fileId = assigned ? getDriveFileId(student.ticketUrl) : null;

  return (
    <div className={styles.root}>
      <StudentHero student={student} admin={admin} />

      <div className={styles.layout}>
        <StudentDetails student={student} admin={admin} />
        <StudentTicket student={student} admin={admin} />
      </div>

      {fileId && (
        <section className={styles.panel} aria-labelledby="ticket-preview">
          <h2 id="ticket-preview" className="eyebrow">
            Предпросмотр билета
          </h2>
          {/* Администратор смотрит билет студента, а не свой: передаём id документа */}
          <TicketPreview fileId={fileId} uid={admin ? student.id : undefined} />
        </section>
      )}
    </div>
  );
}
