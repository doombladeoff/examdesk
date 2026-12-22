import { Skeleton } from "@/components/ui/skeleton";
import home from "./student-home.module.css";
import styles from "./student-home-skeleton.module.css";

export function StudentHomeSkeleton({ label }: { label: string }) {
    return (
        <div className={home.home} aria-busy="true" aria-label={label}>
            <div className={home.identity}>
                <Skeleton className={styles.avatar} />
                <div className={home.identityText}>
                    <Skeleton className={styles.name} />
                    <Skeleton className={styles.email} />
                </div>
                <div className={home.group}>
                    <Skeleton className={styles.groupIcon} />
                    <Skeleton className={styles.groupName} />
                </div>
            </div>

            <div className={home.ticket}>
                <div className={home.exam}>
                    <Skeleton className={styles.label} />
                    <div className={styles.examStatus}>
                        <Skeleton className={styles.examName} />
                        <Skeleton className={styles.status} />
                    </div>
                </div>
                <div className={home.ticketBody}>
                    <div className={home.ticketTop}>
                        <Skeleton className={styles.ticketIcon} />
                        <Skeleton className={styles.ticketTitle} />
                    </div>
                    <Skeleton className={styles.number} />
                    <div className={home.action}><Skeleton className={styles.action} /></div>
                </div>
            </div>
        </div>
    );
}
