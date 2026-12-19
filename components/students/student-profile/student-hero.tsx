import Link from "next/link";
import { ChevronLeft, GraduationCap, Mail, Ticket } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { Student } from "@/types/student";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  /** В режиме студента нет ссылки в админку. */
  admin: boolean;
};

/**
 * Шапка профиля: кто это (имя, почта, группа) и есть ли билет.
 * Остальное (входы, выбор, идентификатор) показывает панель «Данные»,
 * поэтому здесь и там ничего не повторяется.
 */
export function StudentHero({ student, admin }: Props) {
  const { name, email, group, photo, ticketNumber, choice } = student;
  const hasTicket = ticketNumber != null || !!choice;

  return (
    <>
      {admin && (
        <Link href="/admin/students" className={styles.back}>
          <ChevronLeft size={20} aria-hidden />
          Студенты
        </Link>
      )}

      <section className={styles.hero}>
        <Avatar size="xl" name={name} email={email} photo={photo} eager />

        <div className={styles.heroBody}>
          <h1 className={styles.name}>{name || "Без имени"}</h1>

          {email && (
            <p className={styles.email}>
              <Mail size={16} aria-hidden />
              {email}
            </p>
          )}

          <ul
            className={styles.chips}
            aria-label={admin ? "Группа и билет студента" : "Ваша группа и билет"}
          >
            {group && (
              <li className="badge badge-ok">
                <GraduationCap aria-hidden />
                {group}
              </li>
            )}
            <li className={hasTicket ? "badge badge-ok" : "badge badge-warn"}>
              <Ticket aria-hidden />
              {ticketNumber != null
                ? `Билет № ${ticketNumber}`
                : hasTicket
                  ? "Билет назначен"
                  : "Без билета"}
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
