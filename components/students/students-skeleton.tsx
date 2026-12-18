import { Skeleton, sk } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import styles from "./students-list.module.css";

const ROWS = 8;
const COLUMNS = 5;

/** Та же карточка, панель и таблица, что в StudentsList. */
export function StudentsSkeleton() {
  return (
    <section className="card card-flush" aria-busy="true" aria-live="polite">
      <span className="sr-only">Загружаю список студентов…</span>

      <div className={styles.toolbar} aria-hidden>
        <div className={styles.summary}>
          <Skeleton className={sk.chip} />
          <Skeleton className={sk.chip} />
        </div>
        <Skeleton className={sk.search} />
      </div>

      <div className={styles.results} aria-hidden>
        <div className={styles.wrap}>
          <table className={cn("table", styles.table)}>
            <colgroup>
              <col className={styles.colName} />
              <col className={styles.colEmail} />
              <col className={styles.colGroup} />
              <col className={styles.colLogin} />
              <col className={styles.colGo} />
            </colgroup>
            <thead>
              <tr>
                {Array.from({ length: COLUMNS }, (_, i) => (
                  <th key={i}>
                    <Skeleton className={sk.head} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: ROWS }, (_, i) => (
                <tr key={i}>
                  <td>
                    <div className={styles.person}>
                      <Skeleton className={sk.avatar} />
                      <Skeleton
                        className={sk.line}
                        style={{ width: `${8 + ((i * 3) % 5)}rem` }}
                      />
                    </div>
                  </td>
                  <td>
                    <Skeleton className={sk.line} style={{ width: "12rem" }} />
                  </td>
                  <td>
                    <Skeleton className={sk.pill} />
                  </td>
                  <td>
                    <Skeleton className={sk.line} style={{ width: "9rem" }} />
                  </td>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
