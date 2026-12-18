import type { Student } from "@/types/student";
import { cn } from "@/utils/cn";
import { stagger } from "@/utils/css";
import { formatDateTime, formatRelative } from "@/utils/date";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  /** Идентификатор нужен только администратору. */
  admin: boolean;
};

export function StudentDetails({ student, admin }: Props) {
  const { id, email, group, lastLoginAt } = student;

  return (
    <section className={cn(styles.panel, "fade-in")} style={stagger(1)}>
      <h2 className="eyebrow">Данные</h2>

      <dl className={styles.list}>
        <div className={styles.row}>
          <dt>Email</dt>
          <dd>
            {email ? (
              <a className={styles.link} href={`mailto:${email}`}>
                {email}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>

        <div className={styles.row}>
          <dt>Группа</dt>
          <dd>
            {group ? <span className="badge badge-ok">{group}</span> : "—"}
          </dd>
        </div>

        <div className={styles.row}>
          <dt>Последний вход</dt>
          <dd>
            {lastLoginAt ? (
              <time dateTime={lastLoginAt}>
                {formatDateTime(lastLoginAt)}
                <span className={styles.sub}>
                  {formatRelative(lastLoginAt)}
                </span>
              </time>
            ) : (
              "Не входил"
            )}
          </dd>
        </div>

        {admin && (
          <div className={styles.row}>
            <dt>Идентификатор</dt>
            <dd className={styles.mono}>{id}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
