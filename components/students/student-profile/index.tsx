import type { Student } from "@/types/student";
import { StudentDetails } from "./student-details";
import { StudentHero } from "./student-hero";
import { StudentTicket } from "./student-ticket";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  /** Фото из аккаунта Google. Без него показываются инициалы. */
  photo?: string | null;
  /**
   * admin: страница студента в админке, с управлением билетом.
   * student: личный кабинет, только просмотр своих данных.
   */
  mode?: "admin" | "student";
};

/** Страница студента: шапка, список данных и панель билета. */
export function StudentProfile({ student, photo, mode = "admin" }: Props) {
  const admin = mode === "admin";

  return (
    <div className={styles.root}>
      <StudentHero student={student} photo={photo} admin={admin} />

      <div className={styles.layout}>
        <StudentDetails student={student} admin={admin} />
        <StudentTicket student={student} admin={admin} />
      </div>
    </div>
  );
}
