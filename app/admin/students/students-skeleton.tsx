import styles from "./students.module.css";

const ROWS = 8;

export function StudentsSkeleton() {
  return (
    <section className={styles.card} aria-busy="true" aria-live="polite">
      <span className={styles.srOnly}>Загружаю список студентов…</span>

      <div className={styles.toolbar} aria-hidden>
        <div className={styles.summary}>
          <span className={`${styles.sk} ${styles.skChip}`} />
          <span className={`${styles.sk} ${styles.skChip}`} />
        </div>
        <span className={`${styles.sk} ${styles.skSearch}`} />
      </div>

      <div className={styles.wrap} aria-hidden>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>
                <span className={`${styles.sk} ${styles.skHead}`} />
              </th>
              <th>
                <span className={`${styles.sk} ${styles.skHead}`} />
              </th>
              <th>
                <span className={`${styles.sk} ${styles.skHead}`} />
              </th>
              <th>
                <span className={`${styles.sk} ${styles.skHead}`} />
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: ROWS }, (_, i) => (
              <tr key={i}>
                <td>
                  <div className={styles.person}>
                    <span className={`${styles.sk} ${styles.skAvatar}`} />
                    <span
                      className={`${styles.sk} ${styles.skLine}`}
                      style={{ width: `${8 + ((i * 3) % 5)}rem` }}
                    />
                  </div>
                </td>
                <td>
                  <span
                    className={`${styles.sk} ${styles.skLine}`}
                    style={{ width: "12rem" }}
                  />
                </td>
                <td>
                  <span className={`${styles.sk} ${styles.skPill}`} />
                </td>
                <td>
                  <span
                    className={`${styles.sk} ${styles.skLine}`}
                    style={{ width: "9rem" }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
