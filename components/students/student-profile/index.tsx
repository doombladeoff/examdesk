import type { Student } from "@/types/student";
import { StudentDetails } from "./student-details";
import { StudentHero } from "./student-hero";
import { StudentTicket } from "./student-ticket";
import styles from "./student-profile.module.css";
import PdfViewerLazy from "@/components/tickets/pdf-viewer/pdf-viewer-lazy";

type Props = {
  /** Фото из аккаунта Google лежит в student.photo. */
  student: Student;
  /**
   * admin: страница студента в админке, с управлением билетом.
   * student: личный кабинет, только просмотр своих данных.
   */
  mode?: "admin" | "student";
};

/** Страница студента: шапка, список данных и панель билета. */
export function StudentProfile({ student, mode = "admin" }: Props) {
  const admin = mode === "admin";

  return (
    <div className={styles.root}>
      <StudentHero student={student} admin={admin} />

      <div className={styles.layout}>
        <StudentDetails student={student} admin={admin} />
        <StudentTicket student={student} admin={admin} />
      </div>

      <div className={styles.panel}>
        <h3>Предосмотр билета</h3>
        {student.ticketUrl && student.ticketNumber && (
          <PdfViewerLazy ticketNumber={student.ticketNumber} />
        )}
      </div>
    </div>
  );
}
