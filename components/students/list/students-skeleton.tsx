import { Skeleton, sk } from "@/components/ui/feedback/skeleton";
import { cn } from "@/utils/styles/cn";
import tabs from "../tabs/students-tabs.module.css";
import styles from "./students-list.module.css";

const ROWS = 8;
const COLUMNS = 6;

/** Те же вкладки, карточки и таблица, что на странице. label: подпись для скринридера. */
export function StudentsSkeleton({ label }: { label: string }) {
    return (
        <>
            <div className={tabs.bar} aria-hidden>
                <Skeleton className={sk.search} />
            </div>
            <div className={styles.contentStack} aria-busy="true" aria-live="polite">
                <span className="sr-only">{label}</span>

                <div className={styles.metrics} aria-hidden>
                    {Array.from({ length: 3 }, (_, i) => (
                        <div key={i} className={styles.metric}>
                            <Skeleton className={sk.avatar} />
                            <Skeleton className={sk.line} style={{ width: "4rem" }} />
                        </div>
                    ))}
                </div>
                <section className={styles.panel}>
                    <div className={styles.toolbar} aria-hidden>
                        <div className={styles.summary}>
                            <Skeleton className={sk.chip} />
                            <Skeleton className={sk.chip} />
                        </div>
                        <Skeleton className={sk.search} />
                    </div>

                    <div className={styles.results} aria-hidden>
                        <div>
                            <table className={cn("table", styles.table)}>
                                <colgroup>
                                    <col className={styles.colCheck} />
                                    <col className={styles.colName} />
                                    <col className={styles.colGroup} />
                                    <col className={styles.colTicket} />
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
                                        <tr key={i} className={styles.row}>
                                            <td />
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
                                                <Skeleton className={sk.pill} />
                                            </td>
                                            <td>
                                                <Skeleton className={sk.line} style={{ width: "4rem" }} />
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
            </div>
        </>
    );
}
