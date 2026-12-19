import Link from "next/link";
import { ChevronLeft, GraduationCap, Mail } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { Student } from "@/types/student";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  /** В режиме студента нет ссылки в админку. */
  admin: boolean;
};

/**
 * Шапка профиля: кто это (имя, почта, группа). Билет показывает только
 * панель «Билет», входы и идентификатор: панель «Данные»,
 * поэтому нигде ничего не повторяется.
 */
export function StudentHero({ student, admin }: Props) {
  const { name, email, group, photo } = student;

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

          {group && (
            <ul
              className={styles.chips}
              aria-label={admin ? "Группа студента" : "Ваша группа"}
            >
              <li className="badge badge-ok">
                <GraduationCap aria-hidden />
                {group}
              </li>
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
