import type { Answer, Status } from "@/types/answer";
import { cn } from "@/utils/cn";
import { STATUS_ICON, STATUS_LABEL, badgeClass } from "@/utils/status";
import styles from "./answers-upload.module.css";

type Row = { a: Answer; i: number };

type Props = {
  rows: Row[];
  statuses: Record<number, Status>;
};

const COLUMNS = ["Имя", "Почта", "Группа", "Выбор", "Номер", "Статус"];

export function AnswersTable({ rows, statuses }: Props) {
  return (
    <div className={cn("table-wrap", styles.tableWrap)}>
      <table className={cn("table table-sticky", styles.table)}>
        <thead>
          <tr>
            {COLUMNS.map((title) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ a, i }) => {
            const state = statuses[i]?.state ?? "pending";
            const msg = statuses[i]?.msg;
            const Icon = STATUS_ICON[state];

            return (
              <tr key={i}>
                <td>{a.name || "—"}</td>
                <td>{a.email || "—"}</td>
                <td>{a.group || "—"}</td>
                <td>{a.choice || "—"}</td>
                <td>{a.ticketNumber ?? "—"}</td>
                <td>
                  <span className={badgeClass(state)}>
                    <Icon aria-hidden />
                    {STATUS_LABEL[state]}
                    {msg ? `: ${msg}` : ""}
                  </span>
                </td>
              </tr>
            );
          })}
          {!rows.length && (
            <tr>
              <td colSpan={COLUMNS.length} className={styles.empty}>
                По запросу ничего не найдено.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
