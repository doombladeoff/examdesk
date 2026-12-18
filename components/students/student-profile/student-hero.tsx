import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Student } from "@/types/student";
import { cn } from "@/utils/cn";
import { Avatar } from "./avatar";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  photo?: string | null;
  /** В режиме студента нет ссылки в админку и служебных меток. */
  admin: boolean;
};

export function StudentHero({ student, photo, admin }: Props) {
  const { name, email, group, lastLoginAt, ticketNumber, choice } = student;
  const hasTicket = ticketNumber != null || !!choice;

  return (
    <>
      {admin && (
        <Link href="/admin/students" className={styles.back}>
          <ChevronLeft size={20} aria-hidden />
          Студенты
        </Link>
      )}

      <section className={cn(styles.hero, "fade-in")}>
        <Avatar photo={photo} name={name} email={email} />

        <div className={styles.heroBody}>
          <h1 className={styles.name}>{name || "Без имени"}</h1>
          {email && <p className={styles.email}>{email}</p>}

          <ul
            className={styles.chips}
            aria-label={admin ? "Статус студента" : "Ваш статус"}
          >
            {group && <li className="badge badge-ok">{group}</li>}
            {admin && (
              <li className={cn("badge", lastLoginAt && "badge-ok")}>
                {lastLoginAt ? "Входил в систему" : "Не входил"}
              </li>
            )}
            <li className={cn("badge", hasTicket ? "badge-ok" : "badge-warn")}>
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
