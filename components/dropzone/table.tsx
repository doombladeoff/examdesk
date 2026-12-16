import { Answer, Status } from "@/app/admin/answers/types";
import { STATUS_LABEL } from ".";
import styles from "./dropzone.module.css";

type Row = { a: Answer; i: number };

type Props = {
  rows: Row[];
  statuses: Record<number, Status>;
};

export function Table({ rows, statuses }: Props) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Имя</th>
            <th>Почта</th>
            <th>Группа</th>
            <th>Выбор</th>
            <th>Номер</th>
            <th>Статус</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ a, i }) => {
            const st = statuses[i];
            return (
              <tr key={i}>
                <td>{a.name || "—"}</td>
                <td>{a.email || "—"}</td>
                <td>{a.group || "—"}</td>
                <td>{a.choice || "—"}</td>
                <td>{a.ticketNumber ?? "—"}</td>
                <td>
                  {st ? (
                    <span
                      className={`${styles.badge} ${styles[`st_${st.state}`]}`}
                    >
                      {STATUS_LABEL[st.state]}
                      {st.msg ? `: ${st.msg}` : ""}
                    </span>
                  ) : (
                    <span className={`${styles.badge} ${styles.st_pending}`}>
                      Ожидает
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
          {!rows.length && (
            <tr>
              <td colSpan={5} className={styles.empty}>
                По запросу ничего не найдено.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
