import {
  CalendarCheck,
  Clock,
  Fingerprint,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Student } from "@/types/student";
import { formatDateTime, formatRelative } from "@/utils/date";
import styles from "./student-profile.module.css";

type Props = {
  student: Student;
  /** Идентификатор нужен только администратору. */
  admin: boolean;
};

/** Данные, которых нет в шапке: активность, выбор из таблицы, идентификатор. */
export function StudentDetails({ student, admin }: Props) {
  const { id, lastLoginAt, createdAt, choice } = student;

  return (
    <section className={styles.panel}>
      <h2 className="eyebrow">Данные</h2>

      <dl className={styles.list}>
        <Row icon={Clock} label="Последний вход">
          {lastLoginAt ? (
            <Moment iso={lastLoginAt} />
          ) : (
            "Не входил"
          )}
        </Row>

        {createdAt && (
          <Row icon={CalendarCheck} label="Первый вход">
            <Moment iso={createdAt} />
          </Row>
        )}

        <Row icon={ListChecks} label="Выбор в таблице">
          {choice || "—"}
        </Row>

        {admin && (
          <Row icon={Fingerprint} label="Идентификатор">
            <span className={styles.mono}>{id}</span>
          </Row>
        )}
      </dl>
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.row}>
      <dt>
        <span className={styles.rowIcon} aria-hidden>
          <Icon />
        </span>
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Дата и, мелким шрифтом, «сколько прошло». */
function Moment({ iso }: { iso: string }) {
  return (
    <time dateTime={iso}>
      {formatDateTime(iso)}
      <span className={styles.sub}>{formatRelative(iso)}</span>
    </time>
  );
}
